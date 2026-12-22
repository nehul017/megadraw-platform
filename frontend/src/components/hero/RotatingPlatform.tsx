"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { AdditiveBlending, type Group } from "three";

const GOLD = "#d9b46a";
const FELT = "#087c54";

function GoldRail({ radius, tube, y }: { radius: number; tube: number; y: number }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} castShadow>
      <torusGeometry args={[radius, tube, 24, 120]} />
      <meshPhysicalMaterial
        color={GOLD}
        metalness={1}
        roughness={0.26}
        clearcoat={0.6}
        clearcoatRoughness={0.2}
        emissive="#5a3f12"
        emissiveIntensity={0.25}
      />
    </mesh>
  );
}

function FeltLine({ radius, y, opacity = 0.7 }: { radius: number; y: number; opacity?: number }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]}>
      <torusGeometry args={[radius, 0.008, 8, 120]} />
      <meshBasicMaterial color="#f0d48f" transparent opacity={opacity} toneMapped={false} />
    </mesh>
  );
}

/** Betting spots printed on the felt; the ring turns slowly like a wheel track. */
function BettingSpots({ count, radius, y }: { count: number; radius: number; y: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, index) => {
        const angle = (index / count) * Math.PI * 2;
        return (
          <mesh
            key={index}
            position={[Math.cos(angle) * radius, y, Math.sin(angle) * radius]}
            rotation={[-Math.PI / 2, 0, -angle]}
          >
            <planeGeometry args={[0.16, 0.05]} />
            <meshBasicMaterial
              color={index % 3 === 0 ? "#f0d48f" : "#18d69a"}
              transparent
              opacity={index % 3 === 0 ? 0.85 : 0.45}
              toneMapped={false}
            />
          </mesh>
        );
      })}
    </>
  );
}

/** Emerald velvet casino table with gold rails, under the draw balls. */
export function RotatingPlatform({ reduced }: { reduced: boolean }) {
  const track = useRef<Group>(null);
  const inner = useRef<Group>(null);
  const traveler = useRef<Group>(null);

  useFrame((state, delta) => {
    if (reduced) return;
    if (track.current) track.current.rotation.y += delta * ((Math.PI * 2) / 40);
    if (inner.current) inner.current.rotation.y -= delta * ((Math.PI * 2) / 26);
    if (traveler.current) {
      const angle = state.clock.elapsedTime * ((Math.PI * 2) / 10);
      traveler.current.position.set(Math.cos(angle) * 2.18, 0.32, Math.sin(angle) * 2.18);
    }
  });

  return (
    <group position={[0.04, -1.78, 0.05]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.04, 0]}>
        <circleGeometry args={[3.1, 64]} />
        <meshBasicMaterial
          color="#18d69a"
          transparent
          opacity={0.1}
          depthWrite={false}
          blending={AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0, 0.02, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[2.34, 2.2, 0.2, 96, 1]} />
        <meshPhysicalMaterial color="#0b0f17" metalness={0.7} roughness={0.32} clearcoat={0.8} clearcoatRoughness={0.15} />
      </mesh>
      <mesh position={[0, 0.16, 0]} receiveShadow>
        <cylinderGeometry args={[2.16, 2.16, 0.1, 96, 1]} />
        <meshPhysicalMaterial
          color={FELT}
          roughness={0.95}
          metalness={0}
          sheen={1}
          sheenColor="#18d69a"
          sheenRoughness={0.55}
          emissive="#03301f"
          emissiveIntensity={0.4}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.215, 0]}>
        <circleGeometry args={[1.05, 64]} />
        <meshStandardMaterial color="#0a9365" roughness={0.9} transparent opacity={0.55} />
      </mesh>
      <GoldRail radius={2.24} tube={0.085} y={0.2} />
      <GoldRail radius={2.36} tube={0.03} y={0.06} />
      <FeltLine radius={1.82} y={0.22} />
      <FeltLine radius={1.08} y={0.22} opacity={0.55} />
      <group ref={track}>
        <BettingSpots count={30} radius={1.46} y={0.222} />
      </group>
      <group ref={inner}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.226, 0]}>
          <ringGeometry args={[0.6, 0.64, 64, 1, 0, Math.PI * 1.4]} />
          <meshBasicMaterial color="#27d8dc" transparent opacity={0.55} toneMapped={false} />
        </mesh>
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.23, 0]}>
        <circleGeometry args={[0.42, 40]} />
        <meshBasicMaterial
          color="#e7fff4"
          transparent
          opacity={0.42}
          depthWrite={false}
          blending={AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      <group ref={traveler} position={[2.18, 0.32, 0]}>
        <mesh>
          <sphereGeometry args={[0.04, 16, 16]} />
          <meshBasicMaterial color="#fff6dc" toneMapped={false} />
        </mesh>
        <pointLight color="#ffd98a" intensity={16} distance={2.6} decay={2} />
      </group>
    </group>
  );
}
