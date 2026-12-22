"use client";

import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { MathUtils, type Group } from "three";
import { FloatingChips } from "./FloatingChips";
import { FloatingParticles, StarField } from "./FloatingParticles";
import { LOTTERY_BALLS, LotteryBall } from "./LotteryBall";
import { OrbitalRings } from "./OrbitalRings";
import { RotatingPlatform } from "./RotatingPlatform";

function Parallax({ reduced, children }: { reduced: boolean; children: ReactNode }) {
  const group = useRef<Group>(null);
  useFrame((state, delta) => {
    const rig = group.current;
    if (!rig) return;
    const targetX = reduced ? 0 : state.pointer.y * 0.08;
    const targetY = reduced ? 0 : state.pointer.x * 0.14;
    rig.rotation.x = MathUtils.damp(rig.rotation.x, targetX, 2.6, delta);
    rig.rotation.y = MathUtils.damp(rig.rotation.y, targetY, 2.6, delta);
  });
  return <group ref={group}>{children}</group>;
}

const LOOK_AT = [0, -0.42, 0] as const;

/** Pulls the camera back on narrow canvases so the table, balls and chips stay in frame. */
function FitCamera({ compact }: { compact: boolean }) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);
  useLayoutEffect(() => {
    const [x, y, z] = compact ? [0, 1.1, 12.6] : [0, 1.15, 10.1];
    const k = Math.max(1, 1.08 / (size.width / Math.max(1, size.height)));
    camera.position.set(x, y * k, z * k);
    camera.lookAt(...LOOK_AT);
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, compact, invalidate, size.height, size.width]);
  return null;
}

function PublishFrame({ reduced }: { reduced: boolean }) {
  const invalidate = useThree((state) => state.invalidate);
  useLayoutEffect(() => {
    invalidate();
  }, [invalidate, reduced]);
  return null;
}

export function LotteryBallScene({
  reduced,
  compact,
}: {
  reduced: boolean;
  compact: boolean;
}) {
  const particles = compact ? 22 : 56;
  const stars = compact ? 36 : 84;

  return (
    <Canvas
      key={compact ? "compact" : "wide"}
      camera={{
        position: compact ? [0, 1.1, 12.6] : [0, 1.15, 10.1],
        fov: compact ? 36 : 32,
      }}
      dpr={compact ? [1, 1.2] : [1, 1.7]}
      shadows={!compact}
      frameloop={reduced ? "demand" : "always"}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
        stencil: false,
      }}
      style={{ width: "100%", height: "100%", touchAction: "pan-y" }}
      onCreated={({ gl, camera }) => {
        gl.setClearColor(0x000000, 0);
        gl.toneMappingExposure = 1.15;
        camera.lookAt(...LOOK_AT);
      }}
    >
      <FitCamera compact={compact} />
      <PublishFrame reduced={reduced} />
      <ambientLight intensity={0.42} />
      <hemisphereLight args={["#dbeafe", "#09111d", 0.55]} />
      <directionalLight
        position={[-4.6, 6.2, 3.2]}
        intensity={2.6}
        color="#f8fbff"
        castShadow={!compact}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0002}
      />
      <pointLight position={[-3.1, 1.2, 2.4]} color="#8555ef" intensity={22} distance={12} decay={2} />
      <pointLight position={[3.2, 0.8, 2.2]} color="#27d8dc" intensity={16} distance={11} decay={2} />
      <pointLight position={[0.2, 0.2, 3.2]} color="#18d69a" intensity={12} distance={8} decay={2} />
      <pointLight position={[0, 3.4, 1.6]} color="#ffe3a3" intensity={26} distance={9} decay={2} />
      <Environment resolution={compact ? 64 : 128} frames={1} environmentIntensity={1.2}>
        <Lightformer form="rect" intensity={3.2} color="#ffffff" position={[-3.2, 3.4, 2]} scale={[2.4, 1.2, 1]} />
        <Lightformer form="circle" intensity={2.2} color="#18d69a" position={[-1.6, 2.4, 1.4]} scale={[1.5, 1.5, 1]} />
        <Lightformer form="circle" intensity={2.4} color="#8b5cf6" position={[-3.4, 0.4, -1.5]} scale={[2.2, 2.2, 1]} />
        <Lightformer form="ring" intensity={1.8} color="#22d3ee" position={[3.1, 1.6, 0.4]} scale={[1.8, 1.8, 1]} />
        <Lightformer form="circle" intensity={1.6} color="#ffb020" position={[-2.4, -0.2, 1.2]} scale={[1.1, 1.1, 1]} />
      </Environment>
      <Parallax reduced={reduced}>
        <StarField count={stars} reduced={reduced} />
        <FloatingParticles count={particles} reduced={reduced} />
        <OrbitalRings reduced={reduced} />
        <RotatingPlatform reduced={reduced} />
        <FloatingChips reduced={reduced} compact={compact} />
        {LOTTERY_BALLS.map((spec) => (
          <LotteryBall key={spec.id} spec={spec} reduced={reduced} />
        ))}
      </Parallax>
      {!compact && (
        <ContactShadows
          position={[0, -1.96, 0]}
          opacity={0.38}
          scale={9}
          blur={2.4}
          far={3.4}
          color="#02060c"
        />
      )}
    </Canvas>
  );
}
