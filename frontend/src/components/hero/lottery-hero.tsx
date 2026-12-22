"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { Component, useEffect, useState, type ReactNode } from "react";

function StaticHeroArt({ labelled = true }: { labelled?: boolean }) {
  return (
    <Image
      src="/art/orbit.svg"
      alt={labelled ? "Numbered draw balls and casino chips floating above an emerald felt table with gold rails" : ""}
      width={740}
      height={540}
      unoptimized
      preload={labelled}
      className="h-full w-full object-contain"
    />
  );
}

class SceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

const Scene = dynamic(
  () => import("./LotteryBallScene").then((mod) => mod.LotteryBallScene),
  { ssr: false, loading: () => <StaticHeroArt /> },
);

function webglAvailable() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

export function LotteryHero() {
  const [mode, setMode] = useState<"pending" | "webgl" | "fallback">("pending");
  const [reduced, setReduced] = useState(false);
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const narrow = window.matchMedia("(max-width: 767px)");
    const update = () => {
      setReduced(reduce.matches);
      setCompact(narrow.matches);
    };
    const frame = requestAnimationFrame(() => {
      update();
      setMode(webglAvailable() ? "webgl" : "fallback");
    });
    reduce.addEventListener("change", update);
    narrow.addEventListener("change", update);
    return () => {
      cancelAnimationFrame(frame);
      reduce.removeEventListener("change", update);
      narrow.removeEventListener("change", update);
      document.body.style.cursor = "";
    };
  }, []);

  return (
    <div className="absolute inset-0">
      <div className="absolute inset-0">
        {mode === "webgl" ? (
          <SceneBoundary fallback={<StaticHeroArt labelled={false} />}>
            <Scene reduced={reduced} compact={compact} />
          </SceneBoundary>
        ) : (
          <StaticHeroArt />
        )}
      </div>
      {mode === "webgl" && (
        <p className="sr-only">Numbered draw balls and casino chips floating above an emerald felt table with gold rails</p>
      )}
    </div>
  );
}
