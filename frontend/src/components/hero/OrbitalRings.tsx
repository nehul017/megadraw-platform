"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  CatmullRomCurve3,
  EllipseCurve,
  TubeGeometry,
  Vector3,
  type Group,
  type Mesh,
  type MeshBasicMaterial,
} from "three";

type OrbitSpec = {
  rx: number;
  rz: number;
  tube: number;
  color: string;
  period: number;
  travel: number;
  phase: number;
  tilt: [number, number, number];
  opacity: number;
};

const ORBITS: OrbitSpec[] = [
  { rx: 2.72, rz: 1.12, tube: 0.012, color: "#27d8dc", period: 22, travel: 9.5, phase: 0.2, tilt: [1.02, 0.15, -0.42], opacity: 0.72 },
  { rx: 2.28, rz: 0.96, tube: 0.014, color: "#18d69a", period: 18, travel: 7.4, phase: 1.4, tilt: [0.78, -0.2, 0.48], opacity: 0.66 },
  { rx: 1.86, rz: 1.28, tube: 0.01, color: "#8555ef", period: 25, travel: 11, phase: 2.2, tilt: [1.18, 0.42, 0.18], opacity: 0.58 },
  { rx: 3.05, rz: 1.34, tube: 0.008, color: "#d9b46a", period: 20, travel: 13, phase: 0.8, tilt: [0.62, 0.55, -0.2], opacity: 0.5 },
];

function ellipseTube(rx: number, rz: number, tube: number) {
  const curve = new EllipseCurve(0, 0, rx, rz, 0, Math.PI * 2, false, 0);
  const points = curve.getPoints(180);
  points.pop();
  const path = new CatmullRomCurve3(
    points.map((point) => new Vector3(point.x, 0, point.y)),
    true,
    "catmullrom",
    0.08,
  );
  return new TubeGeometry(path, 220, tube, 8, true);
}

function Orbit({ spec, reduced }: { spec: OrbitSpec; reduced: boolean }) {
  const spin = useRef<Group>(null);
  const trail = useRef<Group>(null);
  const geometry = useMemo(
    () => ellipseTube(spec.rx, spec.rz, spec.tube),
    [spec.rx, spec.rz, spec.tube],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((state) => {
    if (reduced) return;
    const time = state.clock.elapsedTime;
    if (spin.current) spin.current.rotation.y = (time / spec.period) * Math.PI * 2;
    const sparks = trail.current;
    if (!sparks) return;
    const angle = (time / spec.travel) * Math.PI * 2 + spec.phase;
    sparks.children.forEach((child, index) => {
      const along = angle - index * 0.11;
      child.position.set(Math.cos(along) * spec.rx, 0, Math.sin(along) * spec.rz);
      const material = (child as Mesh).material as MeshBasicMaterial;
      material.opacity = Math.max(0.05, 0.95 - index * 0.15);
    });
  });

  return (
    <group rotation={spec.tilt}>
      <group ref={spin}>
        <mesh geometry={geometry}>
          <meshBasicMaterial
            color={spec.color}
            transparent
            opacity={spec.opacity}
            toneMapped={false}
            depthWrite={false}
          />
        </mesh>
        <group ref={trail}>
          {Array.from({ length: 6 }, (_, index) => (
            <mesh key={index}>
              <sphereGeometry args={[Math.max(0.012, 0.038 - index * 0.004), 10, 10]} />
              <meshBasicMaterial
                color={spec.color}
                transparent
                opacity={0.8}
                toneMapped={false}
                depthWrite={false}
              />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}

export function OrbitalRings({ reduced }: { reduced: boolean }) {
  return (
    <group>
      {ORBITS.map((spec) => (
        <Orbit key={spec.color + spec.period} spec={spec} reduced={reduced} />
      ))}
    </group>
  );
}
