'use client';
import {
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Sparkles, useTexture } from '@react-three/drei';
import { Vector3, Spherical, MathUtils } from 'three';
import {
  PhysicalControls,
  type PhysicalControlProps,
  type RoomControl,
} from './PhysicalControls';
import { Icon } from '../ui/Icon';
import type { DialKind } from '../../_lib/dial';
import { VintageTelevision } from './VintageTelevision';
import Room from './Room';
import { Furniture } from './Furniture';
import { projectTVScreen } from '../../_lib/screen-projection';
import type { Mood } from '../../_lib/room';

export interface VintageRoomProps
  extends Pick<
    PhysicalControlProps,
    | 'volume'
    | 'channel'
    | 'onVolume'
    | 'onChannel'
    | 'onLamp'
    | 'count'
    | 'wrap'
    | 'onMute'
    | 'onPicker'
  > {
  channelLabel: string;
  muted: boolean;
  mood: Mood;
  interactive: boolean;
  onViewChanged: (changed: boolean) => void;
  onReset: () => void;
  cameraRevision: number;
  lampOn: boolean;
  playing: boolean;
  reducedMotion: boolean;
  lowQuality: boolean;
  active: boolean;
  screenRef: RefObject<HTMLDivElement | null>;
  rightLampOn: boolean;
  onFailure: () => void;
}

function ScreenProjection({ screenRef }: Pick<VintageRoomProps, 'screenRef'>) {
  const { invalidate } = useThree();
  const lastTransform = useRef('');
  useFrame(({ camera, size }) => {
    const screen = screenRef.current;
    if (!screen) return;
    camera.updateMatrixWorld();
    const transform = projectTVScreen(camera, size.width, size.height);
    if (lastTransform.current !== transform || !screen.style.transform) {
      screen.style.transform = transform;
      lastTransform.current = transform;
    }
    screen.dataset.projected = 'true';
  });
  useEffect(() => {
    const screen = screenRef.current;
    invalidate();
    return () => {
      if (screen) {
        screen.style.removeProperty('transform');
        delete screen.dataset.projected;
      }
    };
  }, [screenRef, invalidate]);
  return null;
}

const lookAt = new Vector3(0, -0.12, 0);

function CameraRig({
  interactive,
  cameraRevision,
  onViewChanged,
  onReset,
}: Pick<
  VintageRoomProps,
  'interactive' | 'cameraRevision' | 'onViewChanged' | 'onReset'
>) {
  const { camera, gl, size, invalidate } = useThree();
  const home = useRef(new Spherical());
  const current = useRef(new Spherical());
  const goal = useRef(new Spherical());
  const changed = useRef(false);

  useLayoutEffect(() => {
    const radius = Math.max(5.4, (3.8 * size.height) / size.width);
    home.current.set(radius, 1.38, 1.36);
    // Keep even a narrow portrait camera between the two side walls.
    home.current.theta = Math.max(1.36, Math.acos(Math.min(1, 2 / radius)));
    current.current.copy(home.current);
    goal.current.copy(home.current);
    camera.position.setFromSpherical(current.current).add(lookAt);
    camera.lookAt(lookAt);
    changed.current = false;
    onViewChanged(false);
    invalidate();
  }, [camera, size.width, size.height, invalidate, onViewChanged]);

  useEffect(() => {
    goal.current.copy(home.current);
    invalidate();
  }, [cameraRevision, invalidate]);

  useEffect(() => {
    if (!interactive) return;
    const canvas = gl.domElement;
    const pointers = new Map<number, { x: number; y: number }>();
    const separation = () => {
      const [a, b] = [...pointers.values()];
      return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
    };
    const zoom = (ratio: number) => {
      const next = goal.current;
      next.radius = MathUtils.clamp(
        next.radius * ratio,
        home.current.radius * 0.53,
        home.current.radius,
      );
      invalidate();
    };
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      const unit =
        event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? size.height : 1;
      zoom(Math.exp(MathUtils.clamp(event.deltaY * unit * 0.0016, -1, 1)));
    };
    const down = (event: PointerEvent) => {
      if (event.button !== 0) return;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      canvas.setPointerCapture(event.pointerId);
    };
    const move = (event: PointerEvent) => {
      const prev = pointers.get(event.pointerId);
      if (!prev) return;
      const before = separation();
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size === 2) {
        const after = separation();
        if (before && after) zoom(before / after);
      } else if (pointers.size === 1) {
        const next = goal.current;
        const angle = Math.asin(Math.min(0.54, 3.45 / home.current.radius));
        next.theta = MathUtils.clamp(
          next.theta - (event.clientX - prev.x) * 0.005,
          Math.PI / 2 - angle,
          Math.PI / 2 + angle,
        );
        next.phi = MathUtils.clamp(
          next.phi - (event.clientY - prev.y) * 0.005,
          1.19,
          1.62,
        );
        invalidate();
      }
    };
    const up = (event: PointerEvent) => {
      pointers.delete(event.pointerId);
    };
    canvas.addEventListener('wheel', wheel, { passive: false });
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('lostpointercapture', up);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('dblclick', onReset);
    return () => {
      canvas.removeEventListener('wheel', wheel);
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('lostpointercapture', up);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
      canvas.removeEventListener('dblclick', onReset);
    };
  }, [gl, interactive, invalidate, onReset, size.height]);

  useFrame((_, dt) => {
    const pose = current.current;
    let moving = false;
    for (const key of ['radius', 'theta', 'phi'] as const) {
      const dest = goal.current[key];
      if (Math.abs(pose[key] - dest) > 0.0001) {
        pose[key] = MathUtils.damp(pose[key], dest, 12, Math.min(dt, 0.1));
        moving = true;
      } else pose[key] = dest;
    }
    camera.position.setFromSpherical(pose).add(lookAt);
    camera.lookAt(lookAt);
    const away =
      Math.abs(pose.radius / home.current.radius - 1) > 0.018 ||
      Math.abs(pose.theta - home.current.theta) > 0.02 ||
      Math.abs(pose.phi - home.current.phi) > 0.02;
    if (away !== changed.current) {
      changed.current = away;
      onViewChanged(away);
    }
    if (moving) invalidate();
  }, -1);
  return null;
}

function ContextGuard({ onFailure }: { onFailure: () => void }) {
  const { gl } = useThree();
  useEffect(() => {
    const canvas = gl.domElement;
    const handle = (event: Event) => {
      event.preventDefault();
      onFailure();
    };
    canvas.addEventListener('webglcontextlost', handle);
    return () => canvas.removeEventListener('webglcontextlost', handle);
  }, [gl, onFailure]);
  return null;
}

function WindowLight({ mood }: { mood: Mood }) {
  const [skyline, rain] = useTexture([
    '/room/night-window.svg',
    '/room/rain.svg',
  ]);
  const color =
    mood === 'sunset' ? '#ffceb3' : mood === 'rain' ? '#c7d8e3' : '#8899bd';
  return (
    <group position={[-1.17, 1.55, -2.15]} rotation={[0, Math.PI / 2, 0]}>
      <mesh>
        <planeGeometry args={[1.3, 1.65]} />
        <meshBasicMaterial color={color} map={skyline} toneMapped={false} />
      </mesh>
      <mesh position={[0, -0.87, 0.055]} receiveShadow>
        <boxGeometry args={[1.48, 0.067, 0.19]} />
        <meshStandardMaterial color="#826548" roughness={0.57} />
      </mesh>
      {[-0.68, 0, 0.68].map(x => (
        <mesh key={x} position={[x, 0, 0.015]}>
          <boxGeometry args={[0.045, 1.75, 0.045]} />
          <meshStandardMaterial color="#201710" />
        </mesh>
      ))}
      {[-0.85, 0, 0.85].map(y => (
        <mesh key={y} position={[0, y, 0.015]}>
          <boxGeometry args={[1.4, 0.045, 0.045]} />
          <meshStandardMaterial color="#201710" />
        </mesh>
      ))}
      {mood === 'rain' && (
        <mesh position={[0, 0, 0.007]}>
          <planeGeometry args={[1.3, 1.65]} />
          <meshBasicMaterial map={rain} transparent depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}

function Rug() {
  const map = useTexture('/room/loom.svg');
  const contact = useTexture('/room/contact.svg');
  return (
    <group>
      <mesh position={[0.04, -1.028, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.17, 3.85]} />
        <meshBasicMaterial map={contact} transparent depthWrite={false} />
      </mesh>
      <mesh
        position={[0.9, -1.033, 0]}
        rotation={[-Math.PI / 2, 0, Math.PI / 2]}
        receiveShadow
      >
        <planeGeometry args={[4.6, 2.95]} />
        <meshStandardMaterial map={map} roughness={1} />
      </mesh>
    </group>
  );
}
export default function VintageRoom(props: VintageRoomProps) {
  const { mood, lampOn, playing, active, reducedMotion, lowQuality } = props;
  const [hover, onHover] = useState<RoomControl | null>(null);
  const [tuning, onTune] = useState(0);
  const readout = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState<DialKind | null>(null);
  const [held, setHeld] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  function onDisplay(dial: DialKind | null, pressed: boolean) {
    clearTimeout(timer.current);
    setShown(dial);
    setHeld(pressed);
    if (dial && !pressed)
      timer.current = setTimeout(() => setShown(null), 1200);
  }
  useEffect(() => () => clearTimeout(timer.current), []);
  const animated = active && !reducedMotion && !lowQuality;
  return (
    <>
      <Canvas
        shadows={!lowQuality}
        dpr={lowQuality ? 1 : [1, 1.5]}
        camera={{ position: [4.3, 0.65, 1.55], fov: 48, near: 0.1, far: 40 }}
        frameloop={animated ? 'always' : 'demand'}
        gl={{ antialias: !lowQuality, toneMappingExposure: 1.1 }}
        fallback={
          <span className="canvas-unavailable">
            3D를 불러올 수 없어요. 2D 보기를 선택해 주세요.
          </span>
        }
      >
        <color attach="background" args={['#0d0804']} />
        <fog attach="fog" args={['#0d0804', 8, 18]} />
        <ambientLight intensity={0.46} color="#ccd4dc" />
        <hemisphereLight args={['#b5c8e4', '#504040', 0.86]} />
        <directionalLight
          position={[3, 5, 2]}
          intensity={1.65}
          color={mood === 'sunset' ? '#ffbc7d' : '#e2d1bd'}
          castShadow={!lowQuality}
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-5}
          shadow-camera-right={5}
          shadow-camera-top={5}
          shadow-camera-bottom={-5}
          shadow-normalBias={0.03}
        />
        <pointLight
          position={[1.1, 0.2, 0.3]}
          color={mood === 'sunset' ? '#b4bce6' : '#719edb'}
          intensity={playing ? 4 : 1.8}
          distance={6}
          decay={2}
        />
        <Suspense fallback={null}>
          <Room />
          <Furniture
            lampOn={lampOn}
            rightLampOn={props.rightLampOn}
            hover={hover}
          />
          <VintageTelevision
            lowQuality={lowQuality}
            volume={props.volume}
            channel={Math.max(0, props.channel)}
            tuning={tuning}
            holdingChannel={held && shown === 'channel'}
            hover={hover}
          />
          <PhysicalControls
            {...props}
            onHover={onHover}
            onTune={onTune}
            readout={readout}
            shown={shown}
            onDisplay={onDisplay}
          />
          <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, -1.04, 0]}
            receiveShadow
          >
            <planeGeometry args={[24, 24]} />
            <meshStandardMaterial
              color="#5c4636"
              roughness={0.43}
              metalness={0.12}
            />
          </mesh>
          <Rug />
          <WindowLight mood={mood} />
          {animated && (
            <Sparkles
              count={35}
              size={1.4}
              speed={0.13}
              opacity={0.25}
              color="#d8b089"
              scale={[6, 3, 7]}
              position={[1, 0.5, 0]}
            />
          )}
          <ScreenProjection screenRef={props.screenRef} />
        </Suspense>
        <CameraRig {...props} />
        <ContextGuard onFailure={props.onFailure} />
      </Canvas>
      {shown && props.interactive && (
        <div
          key={shown}
          ref={readout}
          className="dial-readout"
          data-dial={shown}
          data-held={held}
          role="status"
        >
          {shown === 'volume' ? (
            <>
              <Icon
                name={props.muted || !props.volume ? 'mute' : 'volume'}
                size={15}
              />
              <span>{props.muted ? '음소거' : props.volume + '%'}</span>
            </>
          ) : (
            <>
              <span>
                CH {props.channelLabel} / {String(props.count).padStart(2, '0')}
              </span>
              {props.count <= 1 && <small>탭해서 곡 추가</small>}
            </>
          )}
        </div>
      )}
    </>
  );
}
