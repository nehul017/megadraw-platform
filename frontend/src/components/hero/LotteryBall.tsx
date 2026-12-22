"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  CanvasTexture,
  Color,
  type Group,
  type Mesh,
  type MeshPhysicalMaterial,
  SRGBColorSpace,
} from "three";

export type LotteryBallSpec = {
  id: string;
  number: string;
  position: [number, number, number];
  radius: number;
  color: string;
  emissive: string;
  ring: string;
  /** Seconds for one full turn of the sphere. */
  turn: number;
  direction: 1 | -1;
  floatPeriod: number;
  floatAmp: number;
  depthAmp: number;
  phase: number;
};

/** Composition follows the homepage orbit artwork: one dominant ball and smaller surrounding balls. */
export const LOTTERY_BALLS: LotteryBallSpec[] = [
  {
    id: "green-7",
    number: "7",
    position: [0.06, 0.38, 0.42],
    radius: 1.02,
    color: "#10d394",
    emissive: "#046b4d",
    ring: "#d9fff2",
    turn: 15,
    direction: 1,
    floatPeriod: 4.2,
    floatAmp: 0.09,
    depthAmp: 0.06,
    phase: 0.4,
  },
  {
    id: "orange-3",
    number: "3",
    position: [-1.48, -0.52, 0.16],
    radius: 0.66,
    color: "#ff9d1a",
    emissive: "#c2410c",
    ring: "#ffe7b0",
    turn: 9.2,
    direction: -1,
    floatPeriod: 3.4,
    floatAmp: 0.11,
    depthAmp: 0.08,
    phase: 1.3,
  },
  {
    id: "purple-24",
    number: "24",
    position: [1.38, -0.12, 0.2],
    radius: 0.76,
    color: "#8b5cf6",
    emissive: "#5b21b6",
    ring: "#efe4ff",
    turn: 11.4,
    direction: 1,
    floatPeriod: 3.8,
    floatAmp: 0.1,
    depthAmp: 0.09,
    phase: 2.1,
  },
  {
    id: "blue-16",
    number: "16",
    position: [-1.68, 1.16, -0.95],
    radius: 0.4,
    color: "#1aa4ee",
    emissive: "#075985",
    ring: "#d8fbff",
    turn: 7.6,
    direction: -1,
    floatPeriod: 4.7,
    floatAmp: 0.07,
    depthAmp: 0.1,
    phase: 0.7,
  },
  {
    id: "orange-12",
    number: "12",
    position: [1.66, 1.08, -0.62],
    radius: 0.5,
    color: "#ffb01c",
    emissive: "#c2410c",
    ring: "#fff3c4",
    turn: 8.5,
    direction: 1,
    floatPeriod: 3.3,
    floatAmp: 0.08,
    depthAmp: 0.08,
    phase: 2.7,
  },
  {
    id: "blue-8",
    number: "8",
    position: [2.02, -1.2, -0.28],
    radius: 0.3,
    color: "#1490e4",
    emissive: "#1d4ed8",
    ring: "#e0f7ff",
    turn: 12.5,
    direction: -1,
    floatPeriod: 4.9,
    floatAmp: 0.06,
    depthAmp: 0.07,
    phase: 1.8,
  },
  {
    id: "gold-19",
    number: "19",
    position: [0.02, 1.28, -1.05],
    radius: 0.2,
    color: "#f0b429",
    emissive: "#a16207",
    ring: "#fff4cc",
    turn: 13.5,
    direction: 1,
    floatPeriod: 5,
    floatAmp: 0.05,
    depthAmp: 0.06,
    phase: 0.2,
  },
  {
    id: "violet-31",
    number: "31",
    position: [-2.18, 0.16, -1.15],
    radius: 0.22,
    color: "#a78bfa",
    emissive: "#6d28d9",
    ring: "#f3e8ff",
    turn: 10.2,
    direction: -1,
    floatPeriod: 3.6,
    floatAmp: 0.05,
    depthAmp: 0.08,
    phase: 2.5,
  },
  {
    id: "emerald-5",
    number: "5",
    position: [2.18, 0.08, -1.2],
    radius: 0.19,
    color: "#14d6a2",
    emissive: "#047857",
    ring: "#d1fae5",
    turn: 7.1,
    direction: 1,
    floatPeriod: 4.4,
    floatAmp: 0.045,
    depthAmp: 0.06,
    phase: 1.6,
  },
];

const plateTextures = new Map<string, CanvasTexture>();

function paintPlate(canvas: HTMLCanvasElement, number: string, ring: string) {
  const size = canvas.width;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not draw lottery number");
  context.clearRect(0, 0, size, size);
  const center = size / 2;
  const plate = context.createRadialGradient(190, 165, 30, center, center, 240);
  plate.addColorStop(0, "#ffffff");
  plate.addColorStop(0.45, "#f4f7fb");
  plate.addColorStop(0.78, "#d5deea");
  plate.addColorStop(1, "#aebaca");
  context.fillStyle = plate;
  context.beginPath();
  context.arc(center, center, 236, 0, Math.PI * 2);
  context.fill();

  context.strokeStyle = ring;
  context.lineWidth = 28;
  context.beginPath();
  context.arc(center, center, 214, 0, Math.PI * 2);
  context.stroke();

  context.strokeStyle = "rgba(255,255,255,0.9)";
  context.lineWidth = 7;
  context.beginPath();
  context.arc(center, center, 190, 0, Math.PI * 2);
  context.stroke();

  context.save();
  context.beginPath();
  context.arc(center, center, 236, 0, Math.PI * 2);
  context.clip();
  const shade = context.createRadialGradient(center, center, 120, center, center, 250);
  shade.addColorStop(0, "rgba(255,255,255,0.2)");
  shade.addColorStop(0.72, "rgba(0,0,0,0)");
  shade.addColorStop(1, "rgba(15,23,42,0.28)");
  context.fillStyle = shade;
  context.fillRect(0, 0, size, size);
  context.restore();

  const fontSize = number.length > 1 ? 196 : 248;
  context.font = `800 ${fontSize}px "Geist Variable", "Arial Black", Arial, sans-serif`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  const drawDigits = (x: number, y: number, color: string) => {
    context.fillStyle = color;
    if (number.length < 2) {
      context.fillText(number, x, y);
      return;
    }
    const gap = 6;
    const first = context.measureText(number[0]).width;
    const second = context.measureText(number[1]).width;
    const total = first + second + gap;
    context.fillText(number[0], x - total / 2 + first / 2, y);
    context.fillText(number[1], x + total / 2 - second / 2, y);
  };
  drawDigits(center + 7, center + 16, "rgba(15, 23, 42, 0.28)");
  drawDigits(center - 3, center - 4, "rgba(255,255,255,0.78)");
  drawDigits(center, center + 6, "#0c1527");

}

function plateTexture(number: string, ring: string) {
  const key = `${number}:${ring}`;
  const existing = plateTextures.get(key);
  if (existing) {
    paintPlate(existing.image as HTMLCanvasElement, number, ring);
    existing.needsUpdate = true;
    return existing;
  }
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  paintPlate(canvas, number, ring);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  plateTextures.set(key, texture);
  return texture;
}

function usePlateTexture(number: string, ring: string) {
  const texture = useMemo(() => plateTexture(number, ring), [number, ring]);
  useEffect(() => {
    let active = true;
    void document.fonts.ready.then(() => {
      if (!active) return;
      paintPlate(texture.image as HTMLCanvasElement, number, ring);
      texture.needsUpdate = true;
    });
    return () => {
      active = false;
    };
  }, [number, ring, texture]);
  return texture;
}

function NumberPlate({
  number,
  ring,
  radius,
}: {
  number: string;
  ring: string;
  radius: number;
}) {
  const texture = usePlateTexture(number, ring);
  const plateRadius = radius * 0.46;
  const ringColor = useMemo(() => new Color(ring), [ring]);
  return (
    <group position={[0, 0, radius + 0.02]}>
      <mesh position={[0, 0, -0.03]}>
        <circleGeometry args={[plateRadius * 1.12, 48]} />
        <meshStandardMaterial
          color={ringColor}
          emissive={ringColor}
          emissiveIntensity={0.28}
          metalness={0.45}
          roughness={0.35}
        />
      </mesh>
      <mesh>
        <torusGeometry args={[plateRadius * 1.02, radius * 0.035, 14, 64]} />
        <meshPhysicalMaterial
          color={ringColor}
          emissive={ringColor}
          emissiveIntensity={0.45}
          metalness={0.62}
          roughness={0.22}
          clearcoat={1}
        />
      </mesh>
      <mesh position={[0, 0, 0.012]}>
        <circleGeometry args={[plateRadius, 64]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
    </group>
  );
}

export function LotteryBall({
  spec,
  reduced,
}: {
  spec: LotteryBallSpec;
  reduced: boolean;
}) {
  const group = useRef<Group>(null);
  const sphere = useRef<Mesh>(null);
  const material = useRef<MeshPhysicalMaterial>(null);
  const flashRing = useRef<Mesh>(null);
  const flashMaterial = useRef<MeshPhysicalMaterial>(null);
  const hovered = useRef(false);
  const glow = useRef(0);
  const flash = useRef(0);
  const { position, radius, turn, direction, floatPeriod, floatAmp, depthAmp, phase } = spec;
  const segments = radius > 0.45 ? 64 : 36;

  useFrame((state, delta) => {
    const root = group.current;
    const ball = sphere.current;
    const surface = material.current;
    if (!root || !ball || !surface) return;
    const time = state.clock.elapsedTime;
    if (!reduced) {
      ball.rotation.y += direction * ((Math.PI * 2) / turn) * delta;
      const floatWave = Math.sin((time / floatPeriod) * Math.PI * 2 + phase);
      const depthWave = Math.sin((time / (floatPeriod * 1.7)) * Math.PI * 2 + phase * 1.4);
      root.position.set(
        position[0],
        position[1] + floatWave * floatAmp,
        position[2] + depthWave * depthAmp,
      );
    } else {
      root.position.set(position[0], position[1], position[2]);
    }
    glow.current = glow.current + ((hovered.current ? 1 : 0) - glow.current) * Math.min(1, delta * 5);
    flash.current = Math.max(0, flash.current - delta * 0.9);
    const pulse = reduced ? 0 : Math.sin(time * 1.45 + phase) * (radius > 0.9 ? 0.07 : 0.04);
    surface.emissiveIntensity = 0.2 + pulse + glow.current * 0.55 + flash.current * 0.85;
    root.scale.setScalar(1 + flash.current * 0.045 + (reduced ? 0 : pulse * 0.15));
    const ring = flashRing.current;
    const ringMaterial = flashMaterial.current;
    if (ring && ringMaterial) {
      const spread = 1 + (1 - flash.current) * 0.28;
      ring.scale.setScalar(spread);
      ringMaterial.opacity = flash.current * 0.75;
    }
  });

  return (
    <group
      ref={group}
      position={position}
      onPointerOver={(event) => {
        event.stopPropagation();
        hovered.current = true;
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        hovered.current = false;
        document.body.style.cursor = "";
      }}
      onClick={(event) => {
        event.stopPropagation();
        flash.current = 1;
      }}
    >
      <mesh ref={sphere} castShadow receiveShadow>
        <sphereGeometry args={[radius, segments, segments]} />
        <meshPhysicalMaterial
          ref={material}
          color={spec.color}
          emissive={spec.emissive}
          emissiveIntensity={0.2}
          roughness={0.14}
          metalness={0.46}
          clearcoat={1}
          clearcoatRoughness={0.06}
          reflectivity={1}
          ior={1.45}
          envMapIntensity={1.45}
        />
        <mesh position={[radius * 0.42, radius * 0.74, 0]} scale={[0.55, 0.22, 0.16]}>
          <sphereGeometry args={[radius * 0.28, 16, 12]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.55} depthWrite={false} />
        </mesh>
      </mesh>
      <NumberPlate number={spec.number} ring={spec.ring} radius={radius} />
      <mesh ref={flashRing} position={[0, 0, radius * 0.2]}>
        <torusGeometry args={[radius * 1.08, radius * 0.03, 10, 48]} />
        <meshPhysicalMaterial
          ref={flashMaterial}
          color="#f8fffd"
          emissive="#ffffff"
          emissiveIntensity={1}
          transparent
          opacity={0}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
