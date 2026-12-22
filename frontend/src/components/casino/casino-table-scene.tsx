"use client";

import { ContactShadows, Environment, Lightformer, Sparkles } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import {
  CanvasTexture,
  MathUtils,
  Shape,
  SRGBColorSpace,
  Vector3,
  type Group,
  type MeshStandardMaterial,
  type Texture,
} from "three";
import type { TableShape, TableTheme } from "@/types/finance";
import { CasinoPlayerSeat } from "./casino-player-seat";
import { seatPoint, tableGeometry, themeColors, type SeatView } from "./seats";
import { TableCenterPlaque, type CasinoTableInfo } from "./table-center-plaque";

const FELT_TOP = 0.06;
const DECOR_BALLS = [
  { n: "7", color: "#23a36e" },
  { n: "12", color: "#d4a955" },
  { n: "3", color: "#7a50e6" },
  { n: "24", color: "#3f7bd6" },
  { n: "9", color: "#cf3f4b" },
];

function outline(rx: number, rz: number, stadium: boolean, hole = false) {
  const s = new Shape();
  if (stadium) {
    const half = Math.max(0, rx - rz);
    s.moveTo(-half, -rz);
    s.lineTo(half, -rz);
    s.absarc(half, 0, rz, -Math.PI / 2, Math.PI / 2, false);
    s.lineTo(-half, rz);
    s.absarc(-half, 0, rz, Math.PI / 2, (3 * Math.PI) / 2, false);
  } else {
    s.absellipse(0, 0, rx, rz, 0, Math.PI * 2, hole, 0);
  }
  return s;
}

function ring(rx: number, rz: number, width: number, stadium: boolean) {
  const outer = outline(rx + width, rz + width, stadium);
  outer.holes.push(outline(rx, rz, stadium, true));
  return outer;
}

function useFeltTexture(rx: number, rz: number, theme: TableTheme) {
  return useMemo(() => {
    if (typeof document === "undefined") return null;
    const w = 1024;
    const h = Math.round((w * rz) / rx);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const colors = themeColors[theme];
    const gradient = ctx.createRadialGradient(w / 2, h * 0.45, 10, w / 2, h / 2, w * 0.62);
    gradient.addColorStop(0, colors.felt);
    gradient.addColorStop(1, colors.feltDeep);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
    // Woven-felt grain.
    const grain = ctx.getImageData(0, 0, w, h);
    let seed = 0x2f6b;
    for (let i = 0; i < grain.data.length; i += 4) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      const n = (seed / 0x7fffffff - 0.5) * 18;
      grain.data[i] += n;
      grain.data[i + 1] += n;
      grain.data[i + 2] += n;
    }
    ctx.putImageData(grain, 0, 0);
    ctx.strokeStyle = "rgba(233,191,105,.6)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(w / 2, h / 2, w * 0.4, h * 0.38, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(w / 2, h / 2, w * 0.385, h * 0.36, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "rgba(233,191,105,.62)";
    ctx.font = `400 ${Math.round(h * 0.075)}px Limelight, serif`;
    ctx.textAlign = "center";
    ctx.letterSpacing = "6px";
    ctx.fillText("MegaDraw", w / 2, h * 0.215);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    // Extrude cap UVs are in world units; map the canvas onto the table footprint.
    texture.repeat.set(1 / (2 * rx), 1 / (2 * rz));
    texture.offset.set(0.5, 0.5);
    texture.anisotropy = 4;
    return texture;
  }, [rx, rz, theme]);
}

function ballTexture(label: string, color: string): Texture | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.arc(128, 64, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#0b0f17";
  ctx.font = "800 38px ui-sans-serif, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 128, 66);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function TableBody({ shape, theme, hovered }: { shape: TableShape; theme: TableTheme; hovered: boolean }) {
  const { rx, rz, stadium } = tableGeometry[shape];
  const felt = useFeltTexture(rx, rz, theme);
  const shapes = useMemo(
    () => ({
      felt: outline(rx, rz, stadium),
      trim: ring(rx, rz, 0.06, stadium),
      rail: ring(rx + 0.06, rz + 0.06, 0.42, stadium),
      outerTrim: ring(rx + 0.48, rz + 0.48, 0.05, stadium),
      skirt: outline(rx + 0.5, rz + 0.5, stadium),
      glow: ring(rx - 0.02, rz - 0.02, 0.03, stadium),
    }),
    [rx, rz, stadium],
  );
  const glowMaterial = useRef<MeshStandardMaterial>(null);
  const colors = themeColors[theme];
  useFrame((state, delta) => {
    const m = glowMaterial.current;
    if (!m) return;
    const pulse = 1.4 + Math.sin(state.clock.elapsedTime * 1.6) * 0.5;
    m.emissiveIntensity = MathUtils.damp(m.emissiveIntensity, hovered ? 3.2 : pulse, 4, delta);
  });
  return (
    <group rotation={[-Math.PI / 2, 0, 0]}>
      <mesh receiveShadow>
        <extrudeGeometry args={[shapes.felt, { depth: FELT_TOP, bevelEnabled: false, curveSegments: 64 }]} />
        <meshStandardMaterial map={felt ?? undefined} color={felt ? "#ffffff" : colors.felt} roughness={0.95} metalness={0} />
      </mesh>
      <mesh position={[0, 0, FELT_TOP]}>
        <extrudeGeometry args={[shapes.glow, { depth: 0.004, bevelEnabled: false, curveSegments: 64 }]} />
        <meshStandardMaterial ref={glowMaterial} color={colors.glow} emissive={colors.glow} emissiveIntensity={1.4} toneMapped={false} />
      </mesh>
      <mesh castShadow>
        <extrudeGeometry args={[shapes.trim, { depth: 0.1, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2, curveSegments: 64 }]} />
        <meshStandardMaterial color="#f0cf86" metalness={0.85} roughness={0.26} emissive="#3a2a08" emissiveIntensity={0.35} />
      </mesh>
      <mesh castShadow>
        <extrudeGeometry args={[shapes.rail, { depth: 0.16, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 5, curveSegments: 64 }]} />
        <meshStandardMaterial color="#2c130a" roughness={0.7} metalness={0} envMapIntensity={0.22} />
      </mesh>
      <mesh position={[0, 0, 0.02]}>
        <extrudeGeometry args={[shapes.outerTrim, { depth: 0.12, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 64 }]} />
        <meshStandardMaterial color="#f0cf86" metalness={0.85} roughness={0.3} emissive="#3a2a08" emissiveIntensity={0.35} />
      </mesh>
      <mesh position={[0, 0, -0.38]}>
        <extrudeGeometry args={[shapes.skirt, { depth: 0.36, bevelEnabled: false, curveSegments: 48 }]} />
        <meshStandardMaterial color="#1a0f09" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0, -1.33]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.5, 0.95, 1.9, 32]} />
        <meshStandardMaterial color="#120a06" roughness={0.5} metalness={0.2} />
      </mesh>
    </group>
  );
}

function DrawDais({ shape, drawState, reduced }: { shape: TableShape; drawState: CasinoTableInfo["drawState"]; reduced: boolean }) {
  const { rz } = tableGeometry[shape];
  const group = useRef<Group>(null);
  const textures = useMemo(() => DECOR_BALLS.map((b) => ballTexture(b.n, b.color)), []);
  useFrame((state, delta) => {
    const g = group.current;
    if (!g || reduced) return;
    const speed = drawState === "drawing" ? 4.2 : drawState === "revealed" ? 0.25 : 0.55;
    g.rotation.y += delta * speed;
    g.children.forEach((child, i) => {
      const lift = drawState === "revealed" ? 0.32 : 0;
      const bob = Math.sin(state.clock.elapsedTime * (drawState === "drawing" ? 9 : 1.6) + i) * (drawState === "drawing" ? 0.12 : 0.04);
      child.position.y = MathUtils.damp(child.position.y, 0.26 + lift + bob, 6, delta);
      child.rotation.x += delta * (drawState === "drawing" ? 6 : 0.8);
    });
  });
  return (
    <group position={[0, FELT_TOP, rz * 0.02]} scale={1.4}>
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <cylinderGeometry args={[0.62, 0.7, 0.06, 48]} />
        <meshStandardMaterial color="#f0cf86" metalness={0.85} roughness={0.28} emissive="#3a2a08" emissiveIntensity={0.35} />
      </mesh>
      <mesh position={[0, 0.07, 0]}>
        <cylinderGeometry args={[0.55, 0.55, 0.02, 48]} />
        <meshStandardMaterial color="#05140e" roughness={0.4} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.34, 0]}>
        <sphereGeometry args={[0.6, 48, 32]} />
        <meshPhysicalMaterial color="#fff6e0" transparent opacity={0.13} roughness={0.04} metalness={0} clearcoat={1} depthWrite={false} />
      </mesh>
      <group ref={group}>
        {DECOR_BALLS.map((ball, i) => {
          const a = (i / DECOR_BALLS.length) * Math.PI * 2;
          return (
            <mesh key={ball.n} position={[Math.cos(a) * 0.38, 0.26, Math.sin(a) * 0.38]} castShadow>
              <sphereGeometry args={[0.13, 32, 32]} />
              <meshPhysicalMaterial
                map={textures[i] ?? undefined}
                color={textures[i] ? "#ffffff" : ball.color}
                roughness={0.18}
                clearcoat={1}
                clearcoatRoughness={0.08}
              />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

// Clay chips: coloured edge, eight pale edge spots and a pale inlay.
function ChipStack({ position, count, color }: { position: [number, number, number]; count: number; color: string }) {
  return (
    <group position={position}>
      {Array.from({ length: count }, (_, i) => (
        <group key={i} position={[(i % 2) * 0.014, 0.024 + i * 0.044, (i % 3) * 0.008]} rotation={[0, i * 0.6, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.15, 0.15, 0.038, 32]} />
            <meshStandardMaterial color={color} roughness={0.42} metalness={0.05} />
          </mesh>
          {Array.from({ length: 6 }, (_, spot) => {
            const angle = (spot / 6) * Math.PI * 2;
            return (
              <mesh key={spot} position={[Math.cos(angle) * 0.139, 0, Math.sin(angle) * 0.139]} rotation={[0, -angle, 0]}>
                <boxGeometry args={[0.028, 0.0395, 0.05]} />
                <meshStandardMaterial color="#f7f0e0" roughness={0.5} />
              </mesh>
            );
          })}
          <mesh position={[0, 0.0196, 0]}>
            <cylinderGeometry args={[0.092, 0.092, 0.002, 32]} />
            <meshStandardMaterial color="#f7f0e0" roughness={0.45} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// A padded club chair facing the table.
function Chair({ x, z, color, lit }: { x: number; z: number; color: string; lit: boolean }) {
  return (
    <group position={[x, -0.5, z]} rotation={[0, Math.atan2(x, z), 0]}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[0.38, 0.4, 0.2, 32]} />
        <meshStandardMaterial color={color} roughness={0.85} envMapIntensity={0.35} />
      </mesh>
      <mesh position={[0, 0.3, 0]} rotation={[Math.PI / 2, 0, Math.PI * 0.08]} castShadow>
        <torusGeometry args={[0.45, 0.13, 14, 36, Math.PI * 0.84]} />
        <meshStandardMaterial color={color} roughness={0.6} envMapIntensity={0.9} />
      </mesh>
      <mesh position={[0, 0.42, 0]} rotation={[Math.PI / 2, 0, Math.PI * 0.08]}>
        <torusGeometry args={[0.47, 0.018, 8, 36, Math.PI * 0.84]} />
        <meshStandardMaterial color="#e9c06c" metalness={0.9} roughness={0.25} emissive={lit ? "#f5d998" : "#3a2a08"} emissiveIntensity={lit ? 1.6 : 0.3} />
      </mesh>
    </group>
  );
}

function CameraRig({ shape, drawState, reduced, compact }: { shape: TableShape; drawState: CasinoTableInfo["drawState"]; reduced: boolean; compact: boolean }) {
  const { rx, rz } = tableGeometry[shape];
  const size = useThree((s) => s.size);
  const target = useMemo(() => {
    const fov = MathUtils.degToRad(34);
    const aspect = size.width / Math.max(1, size.height);
    const elevation = MathUtils.degToRad(compact ? 62 : 54);
    const hfov = 2 * Math.atan(Math.tan(fov / 2) * aspect);
    const byWidth = (rx + 1.35) / Math.tan(hfov / 2);
    const byHeight = ((rz + 1.3) * Math.sin(elevation) + 0.25) / Math.tan(fov / 2);
    const zoom = drawState === "drawing" ? 0.86 : 1;
    const distance = Math.max(byWidth, byHeight) * 1.02 * zoom;
    return { y: distance * Math.sin(elevation), z: distance * Math.cos(elevation) };
  }, [rx, rz, size.width, size.height, compact, drawState]);
  const first = useRef(true);
  useFrame((state, delta) => {
    const { camera } = state;
    const parallax = reduced || compact ? 0 : 0.35;
    const tx = state.pointer.x * parallax;
    if (first.current || reduced) {
      camera.position.set(0, target.y, target.z);
      first.current = false;
    } else {
      camera.position.x = MathUtils.damp(camera.position.x, tx, 2.2, delta);
      camera.position.y = MathUtils.damp(camera.position.y, target.y, 2.2, delta);
      camera.position.z = MathUtils.damp(camera.position.z, target.z, 2.2, delta);
    }
    camera.lookAt(0, 0, 0.45);
  });
  return null;
}

function Invalidate({ deps }: { deps: unknown[] }) {
  const invalidate = useThree((s) => s.invalidate);
  useLayoutEffect(() => {
    invalidate();
    // Re-render on demand when inputs change in reduced-motion mode.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invalidate, ...deps]);
  return null;
}

type Anchor = [number, number, number];

// Keeps the DOM seat markers glued to their places on the 3D rail.
function Projector({ anchors, layer }: { anchors: Anchor[]; layer: RefObject<HTMLDivElement | null> }) {
  const point = useMemo(() => new Vector3(), []);
  useFrame(({ camera, size }) => {
    const nodes = layer.current?.children;
    if (!nodes) return;
    camera.updateMatrixWorld();
    anchors.forEach((anchor, i) => {
      const node = nodes[i] as HTMLElement | undefined;
      if (!node) return;
      point.set(...anchor).project(camera);
      const x = ((point.x + 1) / 2) * size.width;
      const y = ((1 - point.y) / 2) * size.height;
      node.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
      node.style.visibility = "visible";
    });
  });
  return null;
}

export interface CasinoTableSceneProps {
  shape: TableShape;
  theme: TableTheme;
  seats: SeatView[];
  info: CasinoTableInfo;
  reduced: boolean;
  compact: boolean;
  showPlaque: boolean;
}

export function CasinoTableScene({ shape, theme, seats, info, reduced, compact, showPlaque }: CasinoTableSceneProps) {
  const { rx, rz } = tableGeometry[shape];
  const [hovered, setHovered] = useState(false);
  const colors = themeColors[theme];
  const drawState = info.drawState ?? "idle";
  const winners = seats.filter((s) => s.winnerRank);
  const layer = useRef<HTMLDivElement>(null);
  const anchors = seats.map((_, index): Anchor => {
    const p = seatPoint(index, seats.length, shape);
    return [p.x * (rx + 0.62), 0.32, p.y * (rz + 0.62)];
  });
  if (showPlaque) anchors.push([0, FELT_TOP + 0.02, rz * 0.6]);
  useEffect(() => () => { document.body.style.cursor = ""; }, []);

  return (
    <div className="absolute inset-0">
    <Canvas
      dpr={compact ? [1, 1.25] : [1, 1.75]}
      shadows={!compact}
      frameloop={reduced ? "demand" : "always"}
      camera={{ fov: 34, near: 0.1, far: 60, position: [0, 7, 6] }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance", stencil: false }}
      style={{ width: "100%", height: "100%", touchAction: "pan-y" }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0);
        gl.toneMappingExposure = 1.1;
      }}
      aria-hidden
    >
      <Invalidate deps={[seats, info, drawState, hovered]} />
      <CameraRig shape={shape} drawState={drawState} reduced={reduced} compact={compact} />
      <ambientLight intensity={0.35} />
      <hemisphereLight args={["#fff4dc", "#05070c", 0.5]} />
      <spotLight
        position={[0, 7.5, 1.5]}
        angle={0.62}
        penumbra={0.7}
        intensity={70}
        decay={1.6}
        color="#fff1d6"
        castShadow={!compact}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0004}
      />
      <pointLight position={[-rx - 1, 1.2, 0]} color="#8a63f2" intensity={14} distance={8} />
      <pointLight position={[rx + 1, 1.2, 0]} color="#f0b75a" intensity={11} distance={8} />
      <Environment resolution={compact ? 64 : 128} frames={1} environmentIntensity={1.35}>
        <Lightformer form="rect" intensity={3} color="#fff7e6" position={[0, 5, 0]} rotation-x={Math.PI / 2} scale={[6, 3, 1]} />
        <Lightformer form="ring" intensity={2.6} color="#ffe2a0" position={[-4, 2, 3]} scale={[3, 3, 1]} />
        <Lightformer form="rect" intensity={2.2} color="#fff1d0" position={[0, 1.5, 6]} scale={[10, 1.2, 1]} />
        <Lightformer form="circle" intensity={1.4} color="#8a63f2" position={[4, 2, -2]} scale={[2, 2, 1]} />
      </Environment>

      <group
        onPointerOver={() => { setHovered(true); document.body.style.cursor = "default"; }}
        onPointerOut={() => setHovered(false)}
      >
        <TableBody shape={shape} theme={theme} hovered={hovered} />
      </group>
      <DrawDais shape={shape} drawState={drawState} reduced={reduced} />

      {seats.map((seat, index) => {
        const p = seatPoint(index, seats.length, shape);
        const chip: [number, number, number] = [p.x * (rx - 0.55), FELT_TOP, p.y * (rz - 0.5)];
        return (
          <group key={seat.seatNumber}>
            <Chair x={p.x * (rx + 1.02)} z={p.y * (rz + 1.02)} color={colors.leather} lit={Boolean(seat.isYou || seat.winnerRank)} />
            {seat.occupied && (
              <ChipStack position={chip} count={seat.hasBid ? 4 : 1} color={seat.hasBid ? "#c3923c" : colors.chip} />
            )}
            {seat.winnerRank && !reduced ? (
              <Sparkles
                position={[p.x * (rx + 0.4), 0.5, p.y * (rz + 0.4)]}
                count={compact ? 14 : 28}
                scale={[0.9, 0.9, 0.9]}
                size={4}
                speed={0.6}
                color="#f0d48f"
              />
            ) : null}
          </group>
        );
      })}

      <Projector anchors={anchors} layer={layer} />

      {!reduced && (
        <Sparkles
          count={drawState === "revealed" ? (compact ? 60 : 140) : compact ? 18 : 46}
          scale={[rx * 2.4, 2.2, rz * 2.4]}
          position={[0, 1.1, 0]}
          size={drawState === "revealed" ? 5 : 2.4}
          speed={drawState === "drawing" ? 1.4 : 0.3}
          opacity={0.7}
          color={drawState === "revealed" || winners.length ? "#f0d48f" : colors.glow}
        />
      )}
      {!compact && (
        <ContactShadows position={[0, -2.25, 0]} opacity={0.55} scale={rx * 3.2} blur={2.6} far={3} color="#000000" />
      )}
    </Canvas>
    <div ref={layer} role="list" aria-label="Seats" className="pointer-events-none absolute inset-0 overflow-hidden">
      {seats.map((seat) => (
        <div key={seat.seatNumber} className="pointer-events-auto invisible absolute top-0 left-0">
          <CasinoPlayerSeat seat={seat} compact={compact} />
        </div>
      ))}
      {showPlaque && (
        <div role="presentation" className="invisible absolute top-0 left-0"><TableCenterPlaque info={info} compact={compact} /></div>
      )}
    </div>
    </div>
  );
}
