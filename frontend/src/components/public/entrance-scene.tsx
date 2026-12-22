"use client";

import { Environment, Lightformer } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { CanvasTexture, MathUtils, RepeatWrapping, SRGBColorSpace, type Group } from "three";

// Decoration only: these numbers are never results.
type Piece = {
  /** Position as a share of the visible width and height, from the centre. */
  at: [number, number, number];
  size: number;
  color: string;
  phase: number;
  tilt: [number, number, number];
  number?: string;
};

const PIECES: Piece[] = [
  { number: "7", at: [0.3, 0.16, 0.4], size: 0.62, color: "#0f9a63", phase: 0, tilt: [0.12, -0.25, 0.1] },
  { number: "24", at: [-0.42, 0.3, -0.6], size: 0.46, color: "#7347e0", phase: 1.7, tilt: [0.1, 0.35, -0.16] },
  { at: [-0.12, -0.02, 0.5], size: 0.5, color: "#c8963c", phase: 2.6, tilt: [1.05, 0.2, 0.4] },
  { number: "12", at: [0.74, 0.02, -0.4], size: 0.42, color: "#d9a441", phase: 3.4, tilt: [0.05, -0.3, 0.2] },
  { at: [0.62, 0.5, -0.8], size: 0.44, color: "#6a40cf", phase: 4.1, tilt: [1.05, -0.3, -0.4] },
  { number: "3", at: [0.02, 0.56, -1.2], size: 0.3, color: "#cf3f4b", phase: 5.2, tilt: [0.1, 0.2, 0.1] },
  { at: [-0.7, -0.14, -0.4], size: 0.4, color: "#0c7a50", phase: 0.9, tilt: [1.25, 0.1, -0.35] },
];

function paint(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (ctx) draw(ctx);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function Ball({ number, color }: { number: string; color: string }) {
  const map = useMemo(() => paint(1024, 512, (ctx) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1024, 512);
    // One plate on each side, so a number always faces the room.
    for (const x of [256, 768]) {
      ctx.fillStyle = "#fffaf0";
      ctx.beginPath();
      ctx.arc(x, 256, 92, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(125,90,31,.55)";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(x, 256, 80, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#14100a";
      ctx.font = `800 ${number.length > 1 ? 88 : 108}px "Hanken Grotesk Variable", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(number, x, 262);
    }
  }), [number, color]);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh>
      <sphereGeometry args={[1, 64, 48]} />
      <meshPhysicalMaterial map={map} roughness={0.2} clearcoat={1} clearcoatRoughness={0.06} />
    </mesh>
  );
}

function Chip({ color }: { color: string }) {
  const { face, side } = useMemo(() => ({
    face: paint(512, 512, (ctx) => {
      ctx.translate(256, 256);
      ctx.fillStyle = color;
      ctx.fillRect(-256, -256, 512, 512);
      ctx.fillStyle = "#f7f0e0";
      for (let i = 0; i < 8; i += 1) {
        ctx.save();
        ctx.rotate((i / 8) * Math.PI * 2);
        ctx.fillRect(-28, -256, 56, 66);
        ctx.restore();
      }
      ctx.strokeStyle = "#f7f0e0";
      ctx.lineWidth = 6;
      ctx.setLineDash([22, 14]);
      ctx.beginPath();
      ctx.arc(0, 0, 164, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(0,0,0,.28)";
      ctx.beginPath();
      ctx.arc(0, 0, 136, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fbe6ae";
      ctx.font = "400 150px Limelight, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("M", 0, 8);
    }),
    side: (() => {
      const texture = paint(512, 32, (ctx) => {
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 512, 32);
        ctx.fillStyle = "#f7f0e0";
        for (let i = 0; i < 8; i += 1) ctx.fillRect(i * 64 - 11, 0, 22, 32);
        ctx.fillRect(501, 0, 11, 32);
      });
      texture.wrapS = RepeatWrapping;
      return texture;
    })(),
  }), [color]);
  useEffect(() => () => { face.dispose(); side.dispose(); }, [face, side]);
  return (
    <mesh>
      <cylinderGeometry args={[1, 1, 0.2, 72]} />
      <meshPhysicalMaterial attach="material-0" map={side} roughness={0.45} clearcoat={0.5} />
      <meshPhysicalMaterial attach="material-1" map={face} roughness={0.4} clearcoat={0.6} clearcoatRoughness={0.25} />
      <meshPhysicalMaterial attach="material-2" map={face} roughness={0.4} clearcoat={0.6} clearcoatRoughness={0.25} />
    </mesh>
  );
}

function Floating({ piece, reduced }: { piece: Piece; reduced: boolean }) {
  const root = useRef<Group>(null);
  const body = useRef<Group>(null);
  const kick = useRef(0);
  const age = useRef(0);
  const viewport = useThree((state) => state.viewport);
  const x = piece.at[0] * viewport.width * 0.5;
  const y = piece.at[1] * viewport.height * 0.5;
  const size = piece.size * Math.min(1, viewport.width / 6.5);

  useFrame((state, delta) => {
    if (reduced || !root.current || !body.current) return;
    age.current += delta;
    kick.current = MathUtils.damp(kick.current, 0, 1.4, delta);
    const t = state.clock.elapsedTime * 0.9 + piece.phase;
    // Everything rises off the table once, then hangs in the air.
    const entrance = 1 - MathUtils.smootherstep(age.current - piece.phase * 0.12, 0, 1.7);
    const depth = 1 + piece.at[2] * 0.4;
    root.current.position.x = x + state.pointer.x * 0.22 * depth;
    root.current.position.y = y - entrance * viewport.height * 0.6 + Math.sin(t) * 0.09 + state.pointer.y * 0.14 * depth;
    root.current.scale.setScalar(size * (1 - entrance * 0.6));
    if (piece.number) {
      body.current.rotation.y = piece.tilt[1] + Math.sin(t * 0.55) * 0.35;
      body.current.rotation.z = piece.tilt[2] + Math.sin(t * 0.4) * 0.12;
    } else {
      body.current.rotation.y += delta * 0.45;
    }
    body.current.rotation.x = piece.tilt[0] + Math.sin(t * 0.5) * 0.12;
    body.current.rotation.y += kick.current * delta * 9;
    if (piece.number && kick.current > 0.02) body.current.rotation.x += kick.current * Math.PI * 2;
  });

  return (
    <group ref={root} position={[x, y, piece.at[2]]} scale={size} onPointerOver={() => { kick.current = 1; }}>
      {/* Chips turn around their own middle, so they never show edge on. */}
      <group ref={body} rotation={[...piece.tilt, piece.number ? "XYZ" : "XZY"]}>
        {piece.number ? <Ball number={piece.number} color={piece.color} /> : <Chip color={piece.color} />}
      </group>
    </group>
  );
}

export function EntranceScene({ reduced, compact }: { reduced: boolean; compact: boolean }) {
  return (
    <Canvas
      aria-hidden
      dpr={compact ? [1, 1.5] : [1, 1.75]}
      frameloop={reduced ? "demand" : "always"}
      camera={{ fov: 32, position: [0, 0, 9] }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance", stencil: false }}
      style={{ touchAction: "pan-y" }}
    >
      <ambientLight intensity={0.25} />
      {/* Chandelier from above, violet arches behind, felt bounce from below. */}
      <spotLight position={[2.5, 5, 4]} intensity={90} angle={0.7} penumbra={1} color="#ffdf9e" />
      <pointLight position={[-4, 1, -1]} intensity={26} color="#8a63f2" />
      <pointLight position={[2, -4, 2]} intensity={12} color="#2f9d6c" />
      <Environment resolution={compact ? 64 : 128} frames={1} environmentIntensity={0.9}>
        <Lightformer form="ring" intensity={4} color="#ffe2a0" position={[2, 4, 2]} rotation-x={Math.PI / 2} scale={3} />
        <Lightformer form="rect" intensity={1.6} color="#fff3d8" position={[0, 1, 6]} scale={[7, 1, 1]} />
        <Lightformer form="rect" intensity={2} color="#8a63f2" position={[-5, 1, -1]} rotation-y={Math.PI / 2} scale={[4, 4, 1]} />
      </Environment>
      {(compact ? PIECES.slice(0, 5) : PIECES).map((piece) => <Floating key={piece.phase} piece={piece} reduced={reduced} />)}
    </Canvas>
  );
}
