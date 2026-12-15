import { useTexture } from '@react-three/drei';

import { Matrix4, type InstancedMesh } from 'three';

function placeBattens(mesh: InstancedMesh | null) {
  if (!mesh) return;
  const matrix = new Matrix4();
  for (let i = 0; i < mesh.count; i++)
    mesh.setMatrixAt(i, matrix.makeTranslation(-1.115, -0.44, (i - 10) * 0.39));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
}

const Room = () => {
  const print = useTexture('/room/record-print.svg');
  const wallColor = '#394444'; // 매우 어두운 색상
  const wallRoughness = 0.9;
  const wallMetalness = 0.05;

  return (
    <group>
      <group position={[-1.14, 1.62, 1.52]} rotation={[0, Math.PI / 2, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.97, 1.24, 0.055]} />
          <meshStandardMaterial color="#312a24" roughness={0.54} />
        </mesh>
        <mesh position={[0, 0, 0.029]}>
          <planeGeometry args={[0.91, 1.18]} />
          <meshStandardMaterial map={print} roughness={0.94} />
        </mesh>
      </group>
      <mesh position={[-1.16, -0.43, 0]} receiveShadow>
        <boxGeometry args={[0.07, 1.22, 8]} />
        <meshStandardMaterial color="#544239" roughness={0.72} />
      </mesh>
      <mesh position={[-1.115, 0.19, 0]} castShadow>
        <boxGeometry args={[0.1, 0.05, 8]} />
        <meshStandardMaterial color="#866b53" roughness={0.55} />
      </mesh>
      <instancedMesh args={[undefined, undefined, 21]} ref={placeBattens}>
        <boxGeometry args={[0.035, 1.2, 0.022]} />
        <meshStandardMaterial color="#675447" roughness={0.75} />
      </instancedMesh>
      {/* Wall behind the TV (TV faces +X, so wall is at -X) */}
      <mesh
        position={[-1.2, 1.5, 0]}
        rotation={[0, Math.PI / 2, 0]}
        receiveShadow
      >
        <planeGeometry args={[10, 7]} />
        <meshStandardMaterial
          color={wallColor}
          roughness={wallRoughness}
          metalness={wallMetalness}
        />
      </mesh>

      {/* Left wall (viewer's left when looking at TV -> -Z) */}
      <mesh position={[2.8, 1.5, -4]} rotation={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[8, 7]} />
        <meshStandardMaterial
          color={wallColor}
          roughness={wallRoughness}
          metalness={wallMetalness}
        />
      </mesh>

      {/* Right wall (viewer's right -> +Z) */}
      <mesh position={[2.8, 1.5, 4]} rotation={[0, Math.PI, 0]} receiveShadow>
        <planeGeometry args={[8, 7]} />
        <meshStandardMaterial
          color={wallColor}
          roughness={wallRoughness}
          metalness={wallMetalness}
        />
      </mesh>

      {/* Ceiling */}
      <mesh position={[0, 4.5, 0]} rotation={[Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[12, 12]} />
        <meshStandardMaterial color="#0d0804" roughness={1} metalness={0} />
      </mesh>

      {/* Baseboards */}
      {/* Behind TV */}
      <mesh position={[-1.18, -0.8, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[10, 0.4]} />
        <meshStandardMaterial color="#2a1a0c" roughness={0.7} />
      </mesh>
      {/* Left */}
      <mesh position={[2.8, -0.8, -3.98]}>
        <planeGeometry args={[8, 0.4]} />
        <meshStandardMaterial color="#2a1a0c" roughness={0.7} />
      </mesh>
      {/* Right */}
      <mesh position={[2.8, -0.8, 3.98]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[8, 0.4]} />
        <meshStandardMaterial color="#2a1a0c" roughness={0.7} />
      </mesh>
    </group>
  );
};

export default Room;
