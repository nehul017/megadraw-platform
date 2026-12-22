"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  InstancedMesh,
  Object3D,
  Points,
  PointsMaterial,
} from "three";

type Seed = {
  x: number;
  y: number;
  z: number;
  scale: number;
  phase: number;
  speed: number;
  sparkle: boolean;
};

function unit(index: number, salt: number) {
  const value = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function createSeeds(count: number): Seed[] {
  return Array.from({ length: count }, (_, index) => ({
    x: (unit(index, 1) - 0.5) * 7.4,
    y: (unit(index, 2) - 0.5) * 4.6,
    z: -0.6 - unit(index, 3) * 3.4,
    scale: index % 9 === 0 ? 0.028 + unit(index, 4) * 0.02 : 0.008 + unit(index, 4) * 0.016,
    phase: unit(index, 5) * Math.PI * 2,
    speed: 0.28 + unit(index, 6) * 0.7,
    sparkle: index % 9 === 0,
  }));
}

function createStarField(count: number) {
  const positions = new Float32Array(count * 3);
  for (let index = 0; index < count; index += 1) {
    positions[index * 3] = (unit(index, 7) - 0.5) * 9;
    positions[index * 3 + 1] = (unit(index, 8) - 0.5) * 5.6;
    positions[index * 3 + 2] = -1.4 - unit(index, 9) * 4.2;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  const material = new PointsMaterial({
    color: "#e7eefc",
    size: 0.016,
    transparent: true,
    opacity: 0.8,
    sizeAttenuation: true,
    depthWrite: false,
  });
  return new Points(geometry, material);
}

export function FloatingParticles({
  count,
  reduced,
}: {
  count: number;
  reduced: boolean;
}) {
  const mesh = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  const seeds = useMemo(() => createSeeds(count), [count]);
  const colors = useMemo(
    () => ["#f8fafc", "#bbfff0", "#c4b5fd", "#67e8f9", "#fde68a"].map((hex) => new Color(hex)),
    [],
  );

  useLayoutEffect(() => {
    const instanced = mesh.current;
    if (!instanced) return;
    seeds.forEach((seed, index) => {
      dummy.position.set(seed.x, seed.y, seed.z);
      dummy.scale.setScalar(seed.scale);
      dummy.updateMatrix();
      instanced.setMatrixAt(index, dummy.matrix);
      instanced.setColorAt(index, colors[index % colors.length]);
    });
    instanced.instanceMatrix.needsUpdate = true;
    if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;
  }, [colors, dummy, seeds]);

  useFrame(({ clock }) => {
    const instanced = mesh.current;
    if (!instanced || reduced) return;
    const time = clock.elapsedTime;
    seeds.forEach((seed, index) => {
      const drift = Math.sin(time * seed.speed + seed.phase);
      dummy.position.set(
        seed.x + Math.cos(time * seed.speed * 0.55 + seed.phase) * 0.08,
        seed.y + drift * 0.16,
        seed.z,
      );
      const twinkle = seed.sparkle ? 0.65 + Math.sin(time * 2.4 + seed.phase) * 0.45 : 1;
      dummy.scale.setScalar(seed.scale * twinkle);
      dummy.updateMatrix();
      instanced.setMatrixAt(index, dummy.matrix);
    });
    instanced.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false}>
      <sphereGeometry args={[1, 6, 6]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
}

export function StarField({ count, reduced }: { count: number; reduced: boolean }) {
  const points = useMemo(() => createStarField(count), [count]);
  const drift = useRef<Group>(null);

  useEffect(
    () => () => {
      points.geometry.dispose();
      (points.material as PointsMaterial).dispose();
    },
    [points],
  );

  useFrame((state) => {
    if (reduced || !drift.current) return;
    drift.current.rotation.y = state.clock.elapsedTime * 0.012;
  });

  return (
    <group ref={drift}>
      <primitive object={points} />
    </group>
  );
}
