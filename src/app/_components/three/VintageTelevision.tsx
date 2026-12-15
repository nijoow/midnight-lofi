'use client';
import { useMemo, useEffect, useLayoutEffect, useRef } from 'react';
import { useGLTF, useTexture, RoundedBox } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { CHANNEL_STEP, DIAL_Y, VOLUME_SWEEP } from '../../_lib/dial';
import { Group, LatheGeometry, Mesh, Vector2 } from 'three';
import type { RoomControl } from './PhysicalControls';

// A single mipmapped cap retains the rotating index at power-saving resolution.
function EconomyCap() {
  const map = useTexture('/room/dial-cap.svg');
  return (
    <mesh position={[0, 0.101, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[0.128, 32]} />
      <meshStandardMaterial map={map} roughness={0.49} />
    </mesh>
  );
}

// Turned Bakelite drum with 32 flutes. One draw call for the whole grip.
function Dial({
  control,
  angle,
  settling = false,
  hover,
  lowQuality,
}: {
  control: 'volume' | 'channel';
  angle: number;
  settling?: boolean;
  hover: boolean;
  lowQuality: boolean;
}) {
  const invalidate = useThree(state => state.invalidate);
  useLayoutEffect(() => {
    invalidate();
  }, [angle, settling, invalidate]);
  const rotor = useRef<Group>(null);
  useFrame(({ invalidate }, dt) => {
    if (!rotor.current) return;
    const rotation = rotor.current.rotation;
    const delta = Math.atan2(
      Math.sin(-angle - rotation.x),
      Math.cos(-angle - rotation.x),
    );
    if (settling && Math.abs(delta) > 0.001) {
      rotation.x += delta * (1 - Math.exp(-22 * Math.min(dt, 0.1)));
      invalidate();
    } else rotation.x = -angle;
  });
  const scaleMap = useTexture('/room/tuner.svg');
  const grip = useMemo(() => {
    const geometry = new LatheGeometry(
      [
        [0, 0],
        [0.134, 0],
        [0.147, 0.012],
        [0.147, 0.075],
        [0.136, 0.09],
        [0, 0.09],
      ].map(([r, h]) => new Vector2(r, h)),
      96,
    );
    const pos = geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const scale = i % 18 < 6 ? 0.975 : 1;
      pos.setXYZ(i, pos.getX(i) * scale, pos.getY(i), pos.getZ(i) * scale);
    }
    geometry.computeVertexNormals();
    return geometry;
  }, []);
  useEffect(() => () => grip.dispose(), [grip]);
  return (
    <group position={[0.596, DIAL_Y[control], -1.205]} userData={{ control }}>
      <group rotation={[0, 0, -Math.PI / 2]}>
        <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.425, 0.425]} />
          <meshStandardMaterial
            map={scaleMap}
            transparent
            alphaTest={0.2}
            roughness={0.64}
          />
        </mesh>
      </group>
      <group ref={rotor} rotation-z={-Math.PI / 2}>
        <mesh geometry={grip} castShadow>
          <meshStandardMaterial
            color={hover ? '#514943' : '#312f30'}
            roughness={0.38}
          />
        </mesh>
        {lowQuality ? (
          <EconomyCap />
        ) : (
          <>
            <mesh position={[0, 0.093, 0]}>
              <cylinderGeometry args={[0.119, 0.129, 0.011, 48]} />
              <meshStandardMaterial
                color="#8f7455"
                roughness={0.39}
                metalness={0.55}
              />
            </mesh>
            <mesh position={[0, 0.1, 0]}>
              <cylinderGeometry args={[0.108, 0.114, 0.009, 48]} />
              <meshStandardMaterial color="#413e3a" roughness={0.38} />
            </mesh>
            <mesh position={[-0.064, 0.107, 0]}>
              <boxGeometry args={[0.079, 0.006, 0.014]} />
              <meshStandardMaterial
                color="#ffdfa8"
                emissive="#735331"
                emissiveIntensity={0.3}
              />
            </mesh>
          </>
        )}
      </group>
    </group>
  );
}
export function VintageTelevision({
  volume,
  channel,
  tuning,
  holdingChannel,
  hover,
  lowQuality,
}: {
  volume: number;
  channel: number;
  tuning: number;
  holdingChannel: boolean;
  hover: RoomControl | null;
  lowQuality: boolean;
}) {
  const grille = useTexture('/room/grille.svg');
  const { scene } = useGLTF('/3D/vintage-television.glb');
  const television = useMemo(() => {
    const copy = scene.clone(true);
    for (const name of ['Cube011', 'Cube012'])
      copy.getObjectByName(name)?.removeFromParent();
    copy.traverse(o => {
      if (o instanceof Mesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    return copy;
  }, [scene]);
  return (
    <group>
      <primitive object={television} position={[0, -0.3, 0]} dispose={null} />
      {[-1, 1].map(sign => (
        <RoundedBox
          key={sign}
          position={[0.622, sign * 0.918 - 0.014, 0]}
          args={[0.045, 0.043, 3.045]}
          radius={0.012}
          smoothness={2}
          castShadow
        >
          <meshStandardMaterial color="#795a42" roughness={0.54} />
        </RoundedBox>
      ))}
      {/* Cover the complete aperture, including the original subpixel metallic slats. */}
      <mesh position={[0.608, -0.503, -1.187]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[0.709, 0.64]} />
        <meshStandardMaterial map={grille} roughness={0.91} />
      </mesh>
      <Dial
        lowQuality={lowQuality}
        control="channel"
        angle={channel * CHANNEL_STEP + tuning}
        settling={!holdingChannel}
        hover={hover === 'channel'}
      />
      <Dial
        lowQuality={lowQuality}
        control="volume"
        angle={(volume / 100 - 0.5) * VOLUME_SWEEP}
        hover={hover === 'volume'}
      />
    </group>
  );
}
