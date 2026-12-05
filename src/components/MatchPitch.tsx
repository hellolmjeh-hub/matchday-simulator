import { useEffect, useRef, useState } from "react";
import type { MatchEvent } from "@/lib/simulate";

interface Props {
  minute: number;
  events: MatchEvent[];
  home: string;
  away: string;
  running: boolean;
}

const W = 600;
const H = 380;

// Formation slots (x as fraction of own half from own goal, y 0..1)
const SHAPE: [number, number][] = [
  [0.04, 0.5], [0.22, 0.15], [0.2, 0.38], [0.2, 0.62], [0.22, 0.85],
  [0.5, 0.3], [0.46, 0.5], [0.5, 0.7], [0.78, 0.18], [0.85, 0.5], [0.78, 0.82],
];

export function MatchPitch({ minute, events, home, away, running }: Props) {
  const [ball, setBall] = useState({ x: W / 2, y: H / 2 });
  const target = useRef({ x: W / 2, y: H / 2 });
  const [flash, setFlash] = useState<MatchEvent | null>(null);
  const seen = useRef(0);

  // React to new events: steer ball toward the relevant goal.
  useEffect(() => {
    const due = events.filter((e) => e.minute <= minute);
    if (due.length < seen.current) seen.current = 0;
    if (due.length > seen.current) {
      const e = due[due.length - 1];
      seen.current = due.length;
      if (!e) return;
      const goalX = e.team === "home" ? W - 20 : 20;
      if (e.type === "goal") target.current = { x: e.team === "home" ? W - 4 : 4, y: H / 2 + (Math.random() - 0.5) * 30 };
      else if (e.type === "corner") target.current = { x: goalX, y: Math.random() < 0.5 ? 14 : H - 14 };
      else if (e.type === "shot" || e.type === "save") target.current = { x: e.team === "home" ? W - 60 : 60, y: H / 2 + (Math.random() - 0.5) * 120 };
      else target.current = { x: W / 2 + (Math.random() - 0.5) * 300, y: 40 + Math.random() * (H - 80) };
      if (e.type === "goal" || e.type === "yellow" || e.type === "save") {
        setFlash(e);
        const t = setTimeout(() => setFlash(null), 1600);
        return () => clearTimeout(t);
      }
    }
    return undefined;
  }, [minute, events]);

  // Ball motion loop
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(50, now - last);
      last = now;
      setBall((b) => {
        const t = target.current;
        const dx = t.x - b.x;
        const dy = t.y - b.y;
        if (Math.hypot(dx, dy) < 6) {
          target.current = {
            x: Math.max(30, Math.min(W - 30, b.x + (Math.random() - 0.5) * 220)),
            y: Math.max(25, Math.min(H - 25, b.y + (Math.random() - 0.5) * 160)),
          };
        }
        const k = Math.min(1, dt * 0.004);
        return { x: b.x + dx * k, y: b.y + dy * k };
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running]);

  // Players drift towards the ball while keeping shape
  const pull = (bx: number, by: number, x: number, y: number, s: number) => ({
    x: x + (bx - x) * s,
    y: y + (by - y) * s,
  });

  const players = (side: "home" | "away") =>
    SHAPE.map(([fx, fy], i) => {
      const baseX = side === "home" ? 20 + fx * (W / 2 - 20) + (ball.x - W / 2) * 0.35 : W - 20 - fx * (W / 2 - 20) + (ball.x - W / 2) * 0.35;
      const baseY = fy * H;
      const p = i === 0 ? { x: side === "home" ? 22 : W - 22, y: H / 2 + (ball.y - H / 2) * 0.2 } : pull(ball.x, ball.y, baseX, baseY, 0.12);
      p.x = Math.max(14, Math.min(W - 14, p.x));
      return <circle key={`${side}${i}`} cx={p.x} cy={p.y} r={7} className={side === "home" ? "fill-team-home stroke-background" : "fill-team-away stroke-background"} strokeWidth={1.5} />;
    });

  const flashText = flash
    ? flash.type === "goal"
      ? `GOAL! ${flash.team === "home" ? home : away}`
      : flash.type === "save"
        ? `Great save!`
        : `Yellow card · ${flash.team === "home" ? home : away}`
    : null;

  return (
    <div className="relative overflow-hidden rounded-xl border border-border shadow-[var(--shadow-pitch)]">
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label="Live match view">
        <defs>
          <pattern id="stripes" width="60" height={H} patternUnits="userSpaceOnUse">
            <rect width="30" height={H} className="fill-pitch" />
            <rect x="30" width="30" height={H} className="fill-pitch-alt" />
          </pattern>
        </defs>
        <rect width={W} height={H} fill="url(#stripes)" />
        <g className="stroke-pitch-line" strokeWidth={2} fill="none">
          <rect x={6} y={6} width={W - 12} height={H - 12} />
          <line x1={W / 2} y1={6} x2={W / 2} y2={H - 6} />
          <circle cx={W / 2} cy={H / 2} r={46} />
          <rect x={6} y={H / 2 - 90} width={80} height={180} />
          <rect x={W - 86} y={H / 2 - 90} width={80} height={180} />
          <rect x={6} y={H / 2 - 40} width={28} height={80} />
          <rect x={W - 34} y={H / 2 - 40} width={28} height={80} />
          <rect x={0} y={H / 2 - 22} width={6} height={44} />
          <rect x={W - 6} y={H / 2 - 22} width={6} height={44} />
        </g>
        <circle cx={W / 2} cy={H / 2} r={3} className="fill-pitch-line" />
        {players("home")}
        {players("away")}
        <circle cx={ball.x} cy={ball.y + 3} r={5} className="fill-background/30" />
        <circle cx={ball.x} cy={ball.y} r={5} className="fill-foreground stroke-background" strokeWidth={1} />
      </svg>
      {flashText && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="animate-in zoom-in-50 fade-in rounded-lg bg-background/85 px-6 py-3 font-display text-3xl tracking-wide text-primary backdrop-blur-sm">
            {flashText}
          </div>
        </div>
      )}
    </div>
  );
}
