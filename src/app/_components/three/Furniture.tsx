import { memo, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { CylinderGeometry } from 'three';
import { RoundedBox } from '@react-three/drei';
import type { RoomControl } from './PhysicalControls';

// 레트로 카페/거실 컨셉의 세련된 가구
// ─────────────────────────────────────────────────────

/** TV 받침대 (TV 크기에 맞춘 와이드 사이드보드) */
export const TVStand = ({
  position,
}: {
  position: [number, number, number];
}) => {
  return (
    <group position={position}>
      {/* 메인 본체 (X: Depth, Y: Height, Z: Width) */}
      <mesh position={[0, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.6, 0.35, 1.8]} />
        <meshStandardMaterial
          color="#1c120a"
          roughness={0.4}
          metalness={0.15}
        />
      </mesh>
      {/* 상판 */}
      <mesh position={[0, 0.185, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.65, 0.03, 1.9]} />
        <meshStandardMaterial color="#2a1c0e" roughness={0.3} metalness={0.2} />
      </mesh>
      {/* 서랍 손잡이 x2 (앞면은 +X 방향이므로 X=0.32 위치) */}
      <mesh
        position={[0.32, 0, -0.4]}
        rotation={[0, 0, Math.PI / 2]}
        castShadow
      >
        <cylinderGeometry args={[0.015, 0.015, 0.18, 8]} />
        <meshStandardMaterial color="#b8860b" roughness={0.2} metalness={0.9} />
      </mesh>
      <mesh position={[0.32, 0, 0.4]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.015, 0.015, 0.18, 8]} />
        <meshStandardMaterial color="#b8860b" roughness={0.2} metalness={0.9} />
      </mesh>
      {/* 가느다란 다리 x4 */}
      {(
        [
          [-0.2, -0.8],
          [0.2, -0.8],
          [-0.2, 0.8],
          [0.2, 0.8],
        ] as [number, number][]
      ).map(([x, z], i) => (
        <mesh key={i} position={[x, -0.22, z]} castShadow>
          <cylinderGeometry args={[0.02, 0.018, 0.22, 8]} />
          <meshStandardMaterial
            color="#b8860b"
            roughness={0.2}
            metalness={0.9}
          />
        </mesh>
      ))}
    </group>
  );
};

/** 레트로 소파 */
const Sofa = ({
  position,
  rotation,
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
}) => {
  return (
    <group position={position} rotation={rotation ?? [0, 0, 0]}>
      {/* 소파 시트 */}
      <RoundedBox
        position={[0, 0, 0]}
        args={[1.8, 0.2, 0.7]}
        radius={0.038}
        smoothness={2}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#4a3020" roughness={0.9} metalness={0.0} />
      </RoundedBox>
      {/* 등받이 */}
      <RoundedBox
        position={[0, 0.35, -0.3]}
        args={[1.8, 0.5, 0.14]}
        radius={0.038}
        smoothness={2}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#4a3020" roughness={0.9} metalness={0.0} />
      </RoundedBox>
      {/* 좌측 팔걸이 */}
      <RoundedBox
        position={[-0.85, 0.15, 0]}
        args={[0.15, 0.3, 0.7]}
        radius={0.038}
        smoothness={2}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#3a2210" roughness={0.9} />
      </RoundedBox>
      {/* 우측 팔걸이 */}
      <RoundedBox
        position={[0.85, 0.15, 0]}
        args={[0.15, 0.3, 0.7]}
        radius={0.038}
        smoothness={2}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#3a2210" roughness={0.9} />
      </RoundedBox>
      {/* 쿠션 x2 */}
      <RoundedBox
        position={[-0.4, 0.14, 0.05]}
        args={[0.7, 0.08, 0.55]}
        radius={0.038}
        smoothness={2}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#5a3828" roughness={0.95} />
      </RoundedBox>
      <RoundedBox
        position={[0.4, 0.14, 0.05]}
        args={[0.7, 0.08, 0.55]}
        radius={0.038}
        smoothness={2}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#5a3828" roughness={0.95} />
      </RoundedBox>
      {/* 다리 x4 */}
      {(
        [
          [-0.8, -0.25],
          [0.8, -0.25],
          [-0.8, 0.25],
          [0.8, 0.25],
        ] as [number, number][]
      ).map(([x, z], i) => (
        <mesh key={i} position={[x, -0.15, z]} castShadow>
          <cylinderGeometry args={[0.03, 0.02, 0.2, 8]} />
          <meshStandardMaterial
            color="#1a0e06"
            roughness={0.6}
            metalness={0.1}
          />
        </mesh>
      ))}
    </group>
  );
};

/** 사이드 협탁 */
const SideTable = ({ position }: { position: [number, number, number] }) => {
  return (
    <group position={position}>
      <mesh position={[0, 0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.25, 0.25, 0.04, 24]} />
        <meshStandardMaterial color="#2a1c0e" roughness={0.4} metalness={0.1} />
      </mesh>
      {[0, 1, 2].map(i => {
        const angle = (i / 3) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.sin(angle) * 0.16, -0.22, Math.cos(angle) * 0.16]}
            rotation={[Math.sin(angle) * 0.18, 0, -Math.cos(angle) * 0.18]}
            castShadow
          >
            <cylinderGeometry args={[0.015, 0.01, 0.44, 8]} />
            <meshStandardMaterial
              color="#b8860b"
              roughness={0.2}
              metalness={0.9}
            />
          </mesh>
        );
      })}
    </group>
  );
};

/** 스탠드 램프 */
function FloorLamp({
  position,
  lampOn,
  control,
  hover,
  portrait,
}: {
  position: [number, number, number];
  lampOn: boolean;
  control: RoomControl;
  hover: boolean;
  portrait: boolean;
}) {
  const silk = useMemo(() => {
    const geo = new CylinderGeometry(0.175, 0.35, 0.38, 96, 1, true);
    const a = geo.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const scale = (i % 97) % 2 ? 0.943 : 1;
      a.setXYZ(i, a.getX(i) * scale, a.getY(i), a.getZ(i) * scale);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);
  const height = portrait ? 2.55 : 2;
  return (
    <group position={position} userData={{ control }}>
      <mesh position={[0, 0.034, 0]} castShadow>
        <cylinderGeometry args={[0.19, 0.22, 0.068, 40]} />
        <meshStandardMaterial color="#363437" roughness={0.46} />
      </mesh>
      <mesh position={[0, 0.085, 0]}>
        <cylinderGeometry args={[0.07, 0.13, 0.055, 32]} />
        <meshStandardMaterial
          color="#a38759"
          metalness={0.6}
          roughness={0.39}
        />
      </mesh>
      <mesh position={[0, height / 2, 0]}>
        <cylinderGeometry args={[0.023, 0.03, height, 18]} />
        <meshStandardMaterial
          color="#ae8a60"
          roughness={0.33}
          metalness={0.52}
        />
      </mesh>
      <mesh geometry={silk} position={[0, height, 0]}>
        <meshStandardMaterial
          color={hover ? '#e4c69a' : '#c4a88c'}
          emissive="#ffc383"
          emissiveIntensity={lampOn ? (hover ? 0.78 : 0.59) : 0.025}
          side={2}
          roughness={0.93}
        />
      </mesh>
      {[-1, 1].map(sign => (
        <mesh
          key={sign}
          position={[0, height + sign * 0.19, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <torusGeometry args={[sign < 0 ? 0.343 : 0.17, 0.008, 6, 64]} />
          <meshStandardMaterial color="#91744f" roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[0, height - 0.18, 0]}>
        <cylinderGeometry args={[0.33, 0.33, 0.006, 48]} />
        <meshStandardMaterial
          color="#cbb89b"
          emissive="#ffe1ad"
          emissiveIntensity={lampOn ? 0.82 : 0}
        />
      </mesh>
      <pointLight
        position={[0.08, height - 0.28, 0]}
        intensity={lampOn ? 8 : 0}
        color="#ffc78c"
        distance={4.8}
      />
    </group>
  );
}

/** 빈티지 화분 */
const VintagePlant = ({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) => {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.175, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.16, 0.12, 0.35, 16]} />
        <meshStandardMaterial
          color="#7a3b1e"
          roughness={0.8}
          metalness={0.05}
        />
      </mesh>
      <mesh position={[0, 0.35, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.165, 0.018, 8, 20]} />
        <meshStandardMaterial color="#6a2e14" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.325, 0]}>
        <cylinderGeometry args={[0.14, 0.14, 0.02, 16]} />
        <meshStandardMaterial color="#2a1a0a" roughness={1} />
      </mesh>
      <mesh position={[0, 0.625, 0]}>
        <cylinderGeometry args={[0.02, 0.025, 0.6, 8]} />
        <meshStandardMaterial color="#535d43" roughness={0.9} />
      </mesh>
      {[0, 1, 2, 3, 4, 5, 6].map(i => {
        const angle = (i / 7) * Math.PI * 2;
        const h = 0.46 + i * 0.062;
        return (
          <mesh
            key={i}
            position={[Math.sin(angle) * 0.105, h, Math.cos(angle) * 0.105]}
            rotation={[1.02, angle, 0, 'YXZ']}
            scale={[0.065, 0.18, 0.018]}
            castShadow
          >
            <sphereGeometry args={[1, 10, 8]} />
            <meshStandardMaterial
              color={i % 2 === 0 ? '#40594a' : '#768069'}
              roughness={0.8}
              side={2}
            />
          </mesh>
        );
      })}
    </group>
  );
};

/** 책꽂이 */
const Bookshelf = ({
  position,
  rotation,
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
}) => {
  const bookColors = [
    '#b5a78c',
    '#59604d',
    '#693f42',
    '#465565',
    '#785a46',
    '#c1b49c',
    '#635848',
    '#4c5243',
    '#505b65',
    '#805e54',
    '#a89b82',
    '#67474b',
  ];

  return (
    <group position={position} rotation={rotation ?? [0, 0, 0]}>
      {/* 프레임 */}
      <mesh position={[0, 0, -0.13]} castShadow receiveShadow>
        <boxGeometry args={[0.8, 1.8, 0.04]} />
        <meshStandardMaterial
          color="#1c120a"
          roughness={0.6}
          metalness={0.05}
        />
      </mesh>
      {[-0.39, 0.39].map(x => (
        <mesh key={x} position={[x, 0, 0]}>
          <boxGeometry args={[0.035, 1.8, 0.33]} />
          <meshStandardMaterial color="#563f31" roughness={0.65} />
        </mesh>
      ))}
      {/* 선반판 4개 */}
      {[0.25, 0.75, -0.25, -0.75].map((y, i) => (
        <mesh key={i} position={[0, y, 0.01]} castShadow>
          <boxGeometry args={[0.78, 0.025, 0.28]} />
          <meshStandardMaterial color="#2a1c0e" roughness={0.5} />
        </mesh>
      ))}
      {/* 책들 */}
      {bookColors.map((color, i) => {
        const row = Math.floor(i / 4);
        const col = i % 4;
        const x = -0.3 + col * 0.15;
        const y = -0.75 + row * 0.5 + 0.133;
        const tilt = Math.sin(i * 3.7) * 0.1;
        return (
          <mesh
            key={i}
            position={[x, y, 0.08]}
            rotation={[0, 0, tilt]}
            castShadow
          >
            <boxGeometry args={[0.06, 0.24, 0.2]} />
            <meshStandardMaterial color={color} roughness={0.7} />
          </mesh>
        );
      })}
    </group>
  );
};

/** 커피 머그컵 */
const Mug = ({ position }: { position: [number, number, number] }) => {
  return (
    <group position={position} scale={0.7}>
      <mesh castShadow>
        <cylinderGeometry args={[0.06, 0.052, 0.12, 16]} />
        <meshStandardMaterial color="#e8d5b0" roughness={0.5} />
      </mesh>
      <mesh position={[0.08, 0, 0]}>
        <torusGeometry args={[0.04, 0.012, 8, 12, Math.PI]} />
        <meshStandardMaterial color="#e8d5b0" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.052, 0]}>
        <cylinderGeometry args={[0.056, 0.056, 0.01, 16]} />
        <meshStandardMaterial color="#3a1a08" roughness={0.3} metalness={0.2} />
      </mesh>
    </group>
  );
};

export const Furniture = memo(function Furniture({
  lampOn,
  rightLampOn,
  hover,
}: {
  lampOn: boolean;
  rightLampOn: boolean;
  hover: RoomControl | null;
}) {
  const portrait = useThree(s => s.size.width / s.size.height < 0.85);
  return (
    <group>
      {/* 원래 소파를 유지하되 낮은 시점에서 TV를 가리지 않도록 옆으로 배치 */}
      <Sofa position={[2.2, -0.82, -2.4]} rotation={[0, -Math.PI / 2, 0]} />

      {/* 소파 사이드 테이블 (소파 우측) */}
      <SideTable position={[2.2, -0.58, -1.4]} />
      <Mug position={[2.2, -0.52, -1.4]} />

      {/* 스탠드 램프 - 방 양쪽 모서리 부근 */}
      <FloorLamp
        portrait={portrait}
        control="rightLamp"
        hover={hover === 'rightLamp'}
        lampOn={rightLampOn}
        position={[-0.78, -1.04, portrait ? -1.36 : -3.05]}
      />
      <FloorLamp
        portrait={portrait}
        control="leftLamp"
        hover={hover === 'leftLamp'}
        lampOn={lampOn}
        position={[-0.78, -1.04, portrait ? 1.39 : 2.5]}
      />

      {/* 화분들 - 모서리나 여백 채우기 */}
      <VintagePlant position={[2.0, -1.02, 2.5]} scale={1.3} />
      <VintagePlant position={[0.5, -1.02, -2.8]} scale={0.9} />

      {/* 책꽂이 - 왼쪽 벽 (Z=-4 근처)에 붙여서 배치 */}
      <Bookshelf position={[0.8, -0.12, -3.2]} rotation={[0, 0, 0]} />
    </group>
  );
});
