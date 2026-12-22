"use client";

export function AmbientBackground() {
  return (
    <div aria-hidden className="casino-floor pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <style>{`
        @keyframes ambient-drift-a { 0%,100% { transform: translate3d(0,0,0) scale(1); } 50% { transform: translate3d(6%, 8%, 0) scale(1.12); } }
        @keyframes ambient-drift-b { 0%,100% { transform: translate3d(0,0,0) scale(1); } 50% { transform: translate3d(-8%, -5%, 0) scale(1.08); } }
        @keyframes ambient-drift-c { 0%,100% { transform: translate3d(0,0,0); } 50% { transform: translate3d(4%, -7%, 0); } }
        @keyframes ambient-twinkle { 0%,100% { opacity: .2; } 50% { opacity: .85; } }
        .ambient-orb { position: absolute; border-radius: 999px; filter: blur(80px); }
        .ambient-orb-a { top: -8rem; right: -4rem; width: 30rem; height: 30rem; background: rgb(74 168 255 / 14%); animation: ambient-drift-a 18s ease-in-out infinite; }
        .ambient-orb-b { bottom: -10rem; left: -6rem; width: 30rem; height: 30rem; background: rgb(133 85 239 / 18%); animation: ambient-drift-b 22s ease-in-out infinite; }
        .ambient-orb-c { top: 38%; left: 40%; width: 22rem; height: 22rem; background: rgb(8 124 84 / 20%); animation: ambient-drift-c 16s ease-in-out infinite; }
        .ambient-star { position: absolute; width: 4px; height: 4px; border-radius: 999px; background: #ffe7a3; box-shadow: 0 0 8px #f0d48f; animation: ambient-twinkle 3.6s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .ambient-orb, .ambient-star { animation: none; }
        }
      `}</style>
      <div className="diamond-pattern absolute inset-0 opacity-70 [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_80%)]" />
      <div className="ambient-orb ambient-orb-a" />
      <div className="ambient-orb ambient-orb-b" />
      <div className="ambient-orb ambient-orb-c" />
      {[
        ["8%", "18%", "0s"],
        ["22%", "72%", "0.6s"],
        ["46%", "12%", "1.1s"],
        ["68%", "84%", "1.7s"],
        ["81%", "28%", "0.3s"],
        ["14%", "48%", "2.1s"],
        ["58%", "62%", "1.4s"],
        ["90%", "54%", "0.9s"],
      ].map(([top, left, delay]) => (
        <span key={`${top}-${left}`} className="ambient-star" style={{ top, left, animationDelay: delay }} />
      ))}
    </div>
  );
}
