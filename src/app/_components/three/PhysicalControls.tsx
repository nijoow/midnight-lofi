import { useEffect, useLayoutEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  MathUtils,
  Raycaster,
  Vector2,
  Vector3,
  type Camera,
  type Object3D,
} from 'three';

import {
  CHANNEL_STEP,
  DIAL_Y,
  VOLUME_SWEEP,
  detents,
  startTurn,
  turnDelta,
  type DialKind,
} from '../../_lib/dial';

export type RoomControl = 'leftLamp' | 'rightLamp' | 'volume' | 'channel';
export interface PhysicalControlProps {
  interactive: boolean;
  volume: number;
  channel: number;
  onLamp: (control: 'leftLamp' | 'rightLamp') => void;
  onVolume: (value: number) => void;
  count: number;
  wrap: boolean;
  onChannel: (index: number) => void;
  onPicker: () => void;
  onMute: () => void;
  readout: React.RefObject<HTMLDivElement | null>;
  shown: DialKind | null;
  onDisplay: (dial: DialKind | null, held: boolean) => void;
  onHover: (control: RoomControl | null) => void;
  onTune: (offset: number) => void;
}

function projectDial(out: Vector3, camera: Camera, kind: DialKind, rim = 0) {
  return out.set(0.703, DIAL_Y[kind] + rim, -1.205).project(camera);
}

// Arbitrate physical controls before the canvas camera receives the gesture.
export function PhysicalControls(props: PhysicalControlProps) {
  const { gl, camera, scene, invalidate } = useThree();
  const latest = useRef(props);
  useLayoutEffect(() => {
    latest.current = props;
  });
  const bias = useRef(0);
  useLayoutEffect(() => {
    invalidate();
  }, [invalidate, props.shown, props.channel, props.volume, props.count]);
  const projection = useRef(new Vector3());
  useFrame(({ size }) => {
    const el = props.readout.current;
    if (!el || !props.shown) return;
    const p = projectDial(projection.current, camera, props.shown);
    const x = ((1 + p.x) * size.width) / 2,
      y = ((1 - p.y) * size.height) / 2;
    const rim =
      ((1 - projectDial(projection.current, camera, props.shown, 0.18).y) *
        size.height) /
      2;
    const gap = Math.max(32, y - rim + 14);
    const w = el.offsetWidth,
      h = el.offsetHeight;
    const left = x + gap + w + 8 < size.width ? x + gap : x - gap - w;
    el.style.transform =
      'translate(' +
      Math.round(MathUtils.clamp(left, 8, size.width - w - 8)) +
      'px,' +
      Math.round(MathUtils.clamp(y - h / 2 - 12, 8, size.height - h - 8)) +
      'px)';
    el.dataset.placed = 'true';
  });
  useEffect(() => {
    if (!props.interactive) return;
    const canvas = gl.domElement;
    const ray = new Raycaster();
    const point = new Vector2();
    let gesture: {
      id: number;
      control: RoomControl;
      x: number;
      y: number;
      volume: number;
      moved: boolean;
      centerX: number;
      centerY: number;
      turn: ReturnType<typeof startTurn> | null;
      residual: number;
      phase: number;
      index: number;
    } | null = null;
    const pointers = new Set<number>();
    function hit(event: MouseEvent) {
      const rect = canvas.getBoundingClientRect();
      point.set(
        (2 * (event.clientX - rect.left)) / rect.width - 1,
        1 - (2 * (event.clientY - rect.top)) / rect.height,
      );
      ray.setFromCamera(point, camera);
      let obj: Object3D | null =
        ray
          .intersectObjects(scene.children, true)
          .find(({ object }) => object.type === 'Mesh' && object.visible)
          ?.object ?? null;
      while (obj) {
        if (obj.userData.control) return obj.userData.control as RoomControl;
        obj = obj.parent;
      }
      return null;
    }
    function hover(control: RoomControl | null) {
      latest.current.onHover(control);
      canvas.style.cursor = control ? 'pointer' : '';
    }
    function down(e: PointerEvent) {
      if (e.button !== 0) return;
      pointers.add(e.pointerId);
      if (gesture) {
        e.stopImmediatePropagation();
        return;
      }
      const control = pointers.size === 1 && hit(e);
      if (!control) return;
      e.stopImmediatePropagation();
      canvas.setPointerCapture(e.pointerId);
      const isDial = control === 'volume' || control === 'channel';
      const rect = canvas.getBoundingClientRect();
      let centerX = e.clientX,
        centerY = e.clientY;
      let turn: ReturnType<typeof startTurn> | null = null;
      if (isDial) {
        const p = projectDial(projection.current, camera, control);
        centerX = rect.left + ((1 + p.x) * rect.width) / 2;
        centerY = rect.top + ((1 - p.y) * rect.height) / 2;
        const rim = projectDial(projection.current, camera, control, 0.147);
        const radius = centerY - (rect.top + ((1 - rim.y) * rect.height) / 2);
        turn = startTurn(e.clientX - centerX, e.clientY - centerY, radius);
        latest.current.onDisplay(control, true);
      }
      gesture = {
        id: e.pointerId,
        control,
        x: e.clientX,
        y: e.clientY,
        volume: latest.current.volume,
        moved: false,
        centerX,
        centerY,
        turn,
        residual: 0,
        phase:
          Math.max(0, latest.current.channel) * CHANNEL_STEP + bias.current,
        index: latest.current.channel,
      };
    }
    function move(e: PointerEvent) {
      if (!gesture) {
        if (!e.buttons && e.pointerType === 'mouse') hover(hit(e));
        return;
      }
      e.stopImmediatePropagation();
      if (gesture.id !== e.pointerId) return;
      const dx = e.clientX - gesture.x,
        dy = gesture.y - e.clientY;
      if (Math.hypot(dx, dy) >= 4) gesture.moved = true;
      if (!gesture.moved || !gesture.turn) return;
      const delta = turnDelta(
        gesture.turn,
        e.clientX - gesture.centerX,
        e.clientY - gesture.centerY,
      );
      if (gesture.control === 'volume') {
        gesture.volume = MathUtils.clamp(
          gesture.volume + (100 * delta) / VOLUME_SWEEP,
          0,
          100,
        );
        latest.current.onVolume(Math.round(gesture.volume));
        return;
      }
      const { count, wrap, onChannel, onTune } = latest.current;
      gesture.residual += delta;
      if (!wrap && count > 1) {
        if (gesture.index === 0)
          gesture.residual = Math.max(-0.2, gesture.residual);
        if (gesture.index === count - 1)
          gesture.residual = Math.min(0.2, gesture.residual);
      }
      const steps = detents(gesture.residual);
      if (count > 1 && steps) {
        const candidate =
          gesture.index < 0
            ? steps > 0
              ? steps - 1
              : count + steps
            : gesture.index + steps;
        const index = wrap
          ? ((candidate % count) + count) % count
          : MathUtils.clamp(candidate, 0, count - 1);
        if (index !== gesture.index) {
          gesture.phase +=
            (wrap ? steps : index - gesture.index) * CHANNEL_STEP;
          gesture.index = index;
          onChannel(index);
        }
        gesture.residual -= steps * CHANNEL_STEP;
      }
      if (count <= 1)
        gesture.residual = MathUtils.clamp(gesture.residual, -0.2, 0.2);
      bias.current = gesture.phase - Math.max(0, gesture.index) * CHANNEL_STEP;
      // Let the pointer seat slightly into each mechanical detent.
      onTune(bias.current + gesture.residual * (count > 1 ? 0.82 : 1));
    }
    function end(e: PointerEvent) {
      pointers.delete(e.pointerId);
      if (!gesture) return;
      e.stopImmediatePropagation();
      if (e.pointerId !== gesture.id) return;
      const { control, moved } = gesture;
      gesture = null;
      if (control === 'channel') latest.current.onTune(bias.current);
      if (canvas.hasPointerCapture(e.pointerId))
        canvas.releasePointerCapture(e.pointerId);
      if (control === 'channel' || control === 'volume')
        latest.current.onDisplay(control, false);
      if (e.type !== 'pointerup') return;
      if (!moved && control === 'channel') latest.current.onPicker();
      if (!moved && control === 'volume') latest.current.onMute();
      if (
        !moved &&
        (control === 'leftLamp' || control === 'rightLamp') &&
        hit(e) === control
      )
        latest.current.onLamp(control);
    }
    const leave = () => hover(null);
    const blockCamera = (e: MouseEvent) => {
      if (gesture || (e.type === 'dblclick' && hit(e))) {
        e.stopImmediatePropagation();
        e.preventDefault();
      }
    };
    const releaseOutside = (e: PointerEvent) => pointers.delete(e.pointerId);
    window.addEventListener('pointerup', releaseOutside);
    window.addEventListener('pointercancel', releaseOutside);
    canvas.addEventListener('pointerdown', down, true);
    canvas.addEventListener('pointermove', move, true);
    canvas.addEventListener('pointerleave', leave);
    for (const type of [
      'pointerup',
      'pointercancel',
      'lostpointercapture',
    ] as const)
      canvas.addEventListener(type, end, true);
    canvas.addEventListener('dblclick', blockCamera, true);
    canvas.addEventListener('wheel', blockCamera, {
      capture: true,
      passive: false,
    });
    return () => {
      window.removeEventListener('pointerup', releaseOutside);
      window.removeEventListener('pointercancel', releaseOutside);
      canvas.removeEventListener('pointerdown', down, true);
      canvas.removeEventListener('pointermove', move, true);
      canvas.removeEventListener('pointerleave', leave);
      for (const type of [
        'pointerup',
        'pointercancel',
        'lostpointercapture',
      ] as const)
        canvas.removeEventListener(type, end, true);
      canvas.removeEventListener('dblclick', blockCamera, true);
      canvas.removeEventListener('wheel', blockCamera, true);
      if (gesture && canvas.hasPointerCapture(gesture.id))
        canvas.releasePointerCapture(gesture.id);
      latest.current.onTune(bias.current);
      latest.current.onDisplay(null, false);
      leave();
    };
  }, [gl, camera, scene, props.interactive]);
  return null;
}
