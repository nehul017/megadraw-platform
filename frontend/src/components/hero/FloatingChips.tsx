"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { CanvasTexture, RepeatWrapping, SRGBColorSpace, type Group } from "three";

type ChipSpec = {
  id: string;
  color: string;
  edge: string;
  position: [number, number, number];
  tilt: [number, number, number];
  scale: number;
  spin: number;
  floatPeriod: number;
  floatAmp: number;
  phase: number;
};

const FLOATING: ChipSpec[] = [
  { id: "gold", color: "#b8892f", edge: "#fff6dc", position: [-2.1, 1.55, -0.5], tilt: [1.05, 0.2, 0.35], scale: 1, spin: 0.7, floatPeriod: 5.2, floatAmp: 0.12, phase: 0.2 },
  { id: "purple", color: "#5b34c9", edge: "#f1eaff", position: [2.08, 1.7, -0.7], tilt: [0.85, -0.3, -0.45], scale: 0.9, spin: -0.55, floatPeriod: 4.6, floatAmp: 0.1, phase: 1.1 },
  { id: "emerald", color: "#08734f", edge: "#e9fff6", position: [2.05, -0.72, 0.85], tilt: [1.2, 0.1, -0.25], scale: 1.08, spin: 0.62, floatPeriod: 5.8, floatAmp: 0.14, phase: 2.4 },
  { id: "cyan", color: "#127f86", edge: "#e8feff", position: [-2.12, -0.5, 0.85], tilt: [0.95, -0.2, 0.5], scale: 0.86, spin: -0.75, floatPeriod: 4.9, floatAmp: 0.11, phase: 3.2 },
  { id: "crimson", color: "#8f1d32", edge: "#fff1f3", position: [-0.98, 2.12, -1.3], tilt: [1.3, 0.4, 0.1], scale: 0.66, spin: 0.9, floatPeriod: 4.2, floatAmp: 0.08, phase: 4.1 },
];

const STACKS: Array<{ id: string; position: [number, number, number]; colors: string[] }> = [
  { id: "left", position: [-1.32, -1.535, 1.05], colors: ["#08734f", "#b8892f", "#08734f", "#5b34c9"] },
  { id: "right", position: [1.42, -1.535, 1.0], colors: ["#5b34c9", "#b8892f", "#8f1d32"] },
];

const CHIP_RADIUS = 0.27;
const CHIP_HEIGHT = 0.062;

function sideTexture(color: string, edge: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 32;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 512, 32);
  ctx.fillStyle = edge;
  for (let i = 0; i < 8; i += 1) ctx.fillRect(i * 64 + 20, 0, 24, 32);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  return texture;
}

function faceTexture(color: string, edge: string) {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const c = size / 2;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(c, c, c, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = edge;
  for (let i = 0; i < 8; i += 1) {
    const start = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(c, c);
    ctx.arc(c, c, c, start, start + 0.26);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(c, c, c * 0.78, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#e9cc85";
  ctx.lineWidth = 7;
  ctx.setLineDash([14, 8]);
  ctx.beginPath();
  ctx.arc(c, c, c * 0.66, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  ctx.beginPath();
  ctx.arc(c, c, c * 0.52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f6e2a8";
  ctx.font = "800 54px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("MD", c, c + 3);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function useChipTextures(color: string, edge: string) {
  const textures = useMemo(() => ({ side: sideTexture(color, edge), face: faceTexture(color, edge) }), [color, edge]);
  useEffect(() => () => {
    textures.side.dispose();
    textures.face.dispose();
  }, [textures]);
  return textures;
}

function Chip({ color, edge }: { color: string; edge: string }) {
  const { side, face } = useChipTextures(color, edge);
  return (
    <mesh castShadow>
      <cylinderGeometry args={[CHIP_RADIUS, CHIP_RADIUS, CHIP_HEIGHT, 64, 1]} />
      <meshPhysicalMaterial attach="material-0" map={side} roughness={0.42} clearcoat={0.7} clearcoatRoughness={0.25} />
      <meshPhysicalMaterial attach="material-1" map={face} roughness={0.38} clearcoat={0.8} clearcoatRoughness={0.2} />
      <meshPhysicalMaterial attach="material-2" map={face} roughness={0.38} clearcoat={0.8} clearcoatRoughness={0.2} />
    </mesh>
  );
}

function FloatingChip({ spec, reduced }: { spec: ChipSpec; reduced: boolean }) {
  const bob = useRef<Group>(null);
  const spinner = useRef<Group>(null);

  useFrame((state, delta) => {
    if (reduced) return;
    const t = state.clock.elapsedTime;
    if (bob.current) {
      bob.current.position.y = spec.position[1] + Math.sin((t / spec.floatPeriod) * Math.PI * 2 + spec.phase) * spec.floatAmp;
      bob.current.rotation.z = spec.tilt[2] + Math.sin(t * 0.4 + spec.phase) * 0.08;
    }
    if (spinner.current) spinner.current.rotation.y += delta * spec.spin;
  });

  return (
    <group ref={bob} position={spec.position} rotation={spec.tilt} scale={spec.scale}>
      <group ref={spinner}>
        <Chip color={spec.color} edge={spec.edge} />
      </group>
    </group>
  );
}

export function FloatingChips({ reduced, compact }: { reduced: boolean; compact: boolean }) {
  const chips = compact ? FLOATING.slice(0, 3) : FLOATING;
  return (
    <group>
      {chips.map((spec) => (
        <FloatingChip key={spec.id} spec={spec} reduced={reduced} />
      ))}
      {STACKS.map((stack) => (
        <group key={stack.id} position={stack.position}>
          {stack.colors.map((color, index) => (
            <group key={index} position={[Math.sin(index * 2.1) * 0.012, index * (CHIP_HEIGHT + 0.004), 0]} rotation={[0, index * 0.7, 0]}>
              <Chip color={color} edge="#fff6dc" />
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}
