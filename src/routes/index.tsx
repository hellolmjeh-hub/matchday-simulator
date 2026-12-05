import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { MatchPitch } from "@/components/MatchPitch";
import { LAUNCH_STORAGE_KEY, sessionFromLaunch, loadSession, runSimulation, outcomeOf, type GameResult, type MatchEvent } from "@/lib/simulate";

export const Route = createFileRoute("/")({
  validateSearch: (s: Record<string, unknown>): { token?: string; launch?: string } => ({
    ...(typeof s["token"] === "string" ? { token: s["token"] } : {}),
    ...(typeof s["launch"] === "string" ? { launch: s["launch"] } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Live Match Simulator — Kick off your bet" },
      { name: "description", content: "Watch your betslip play out live in a simulated match and see your payout instantly." },
      { property: "og:title", content: "Live Match Simulator" },
      { property: "og:description", content: "Watch your betslip play out live in a simulated match." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const TICK_MS = 300; // one match minute
const PICK_LABEL = { "1": "Home win", X: "Draw", "2": "Away win" } as const;
const EVENT_LABEL: Record<MatchEvent["type"], string> = {
  goal: "⚽ Goal", shot: "Shot", save: "🧤 Save", corner: "Corner", yellow: "🟨 Yellow card", foul: "Foul",
};

function Index() {
  const { token, launch } = Route.useSearch();
  const session = useQuery({
    queryKey: ["session", token ?? null, launch ?? null],
    queryFn: () => loadSession(token ?? null, launch ? sessionFromLaunch(window.sessionStorage.getItem(LAUNCH_STORAGE_KEY)) : null),
  });
  const [results, setResults] = useState<GameResult[] | null>(null);
  const [minute, setMinute] = useState(0);
  const [active, setActive] = useState(0);
  const sim = useMutation({ mutationFn: runSimulation, onSuccess: (r) => { setMinute(0); setResults(r); } });

  const running = !!results && minute < 90;
  const done = !!results && minute >= 90;

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setMinute((m) => Math.min(90, m + 1)), TICK_MS);
    return () => clearInterval(t);
  }, [running]);

  const s = session.data;
  const totalOdds = useMemo(() => (s ? s.games.reduce((a, g) => a * g.odds, 1) : 1), [s]);

  if (session.isPending) return <Shell><p className="text-muted-foreground">Loading your betslip…</p></Shell>;
  if (session.isError || !s) return <Shell><p className="text-destructive">{session.error?.message ?? "Could not load your bet."}</p></Shell>;

  const live = (r: GameResult | undefined) => {
    const ev = r ? r.events.filter((e) => e.minute <= minute) : [];
    return {
      ev,
      h: ev.filter((e) => e.type === "goal" && e.team === "home").length,
      a: ev.filter((e) => e.type === "goal" && e.team === "away").length,
    };
  };
  const wins = results ? s.games.map((g, i) => { const r = results[i]; return !!r && outcomeOf(r.homeScore, r.awayScore) === g.pick; }) : [];
  const won = done && wins.every(Boolean);
  const activeGame = s.games[active];
  const activeResult = results?.[active];
  const activeLive = live(activeResult);

  return (
    <Shell>
      {s.demo && (
        <p className="mb-4 rounded-md border border-border bg-muted px-3 py-2 text-xs text-muted-foreground">
          Demo mode — sample matches shown. Open this page from your sportsbook to play your real bet.{" "}
          <Link to="/launch" className="font-semibold text-primary underline">Test the operator launch</Link>.
        </p>
      )}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="min-w-0 space-y-4">
          {activeGame && (
            <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 rounded-xl border border-border bg-card px-4 py-3">
              <div className="flex min-w-0 items-center gap-2"><span className="size-3 shrink-0 rounded-full bg-team-home" /><span className="truncate font-semibold">{activeGame.home}</span></div>
              <div className="text-center">
                <div className="font-display text-4xl tabular-nums">{activeLive.h} – {activeLive.a}</div>
                <div className="text-xs font-semibold tracking-widest text-primary">
                  {results ? (done ? "FULL TIME" : `${minute}'`) : "PRE-MATCH"}
                </div>
              </div>
              <div className="flex min-w-0 items-center justify-end gap-2"><span className="truncate font-semibold">{activeGame.away}</span><span className="size-3 shrink-0 rounded-full bg-team-away" /></div>
            </div>
          )}
          {activeGame && (
            <MatchPitch minute={minute} events={activeResult?.events ?? []} home={activeGame.home} away={activeGame.away} running={running} />
          )}
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full bg-primary transition-all" style={{ width: `${(minute / 90) * 100}%` }} />
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <h3 className="mb-2 text-sm font-semibold text-muted-foreground">Match commentary</h3>
            <ul className="max-h-48 space-y-1 overflow-y-auto text-sm">
              {activeLive.ev.length === 0 && <li className="text-muted-foreground">Waiting for kick off…</li>}
              {[...activeLive.ev].reverse().map((e, i) => (
                <li key={i} className={e.type === "goal" ? "font-semibold text-primary" : ""}>
                  <span className="inline-block w-10 tabular-nums text-muted-foreground">{e.minute}'</span>
                  {EVENT_LABEL[e.type]} — {e.team === "home" ? activeGame?.home : activeGame?.away}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <aside className="space-y-4">
          <div className="rounded-xl border border-border bg-card p-4">
            <h2 className="mb-3 font-display text-2xl tracking-wide">Your betslip</h2>
            <ul className="space-y-2">
              {s.games.map((g, i) => {
                const l = live(results?.[i]);
                return (
                  <li key={g.id}>
                    <button
                      onClick={() => setActive(i)}
                      className={`w-full rounded-lg border p-3 text-left transition-colors ${i === active ? "border-primary bg-accent" : "border-border hover:bg-accent/60"}`}
                    >
                      <div className="text-xs text-muted-foreground">{g.league}</div>
                      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                        <span className="truncate text-sm font-medium">{g.home} vs {g.away}</span>
                        {results && <span className="font-display text-lg tabular-nums">{l.h}-{l.a}</span>}
                      </div>
                      <div className="mt-1 flex items-center justify-between text-xs">
                        <span>{PICK_LABEL[g.pick]} ({g.pick}) @ <b>{g.odds.toFixed(2)}</b></span>
                        {done && <span className={wins[i] ? "font-bold text-success" : "font-bold text-destructive"}>{wins[i] ? "WON" : "LOST"}</span>}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
            <dl className="mt-4 space-y-1 border-t border-border pt-3 text-sm">
              <div className="flex justify-between"><dt className="text-muted-foreground">Stake</dt><dd>{s.stake.toFixed(2)} {s.currency}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Total odds</dt><dd>{totalOdds.toFixed(2)}</dd></div>
              <div className="flex justify-between font-semibold"><dt>Potential win</dt><dd className="text-primary">{(s.stake * totalOdds).toFixed(2)} {s.currency}</dd></div>
            </dl>
            {!results && (
              <button
                onClick={() => sim.mutate(s)}
                disabled={sim.isPending || s.games.length === 0}
                className="mt-4 w-full rounded-lg bg-primary py-3 font-display text-2xl tracking-widest text-primary-foreground shadow-[var(--shadow-glow)] transition hover:brightness-110 disabled:opacity-50"
              >
                {sim.isPending ? "Starting…" : "Kick Off"}
              </button>
            )}
            {sim.isError && <p className="mt-2 text-sm text-destructive">{sim.error.message}</p>}
            {running && <button onClick={() => setMinute(90)} className="mt-4 w-full rounded-lg border border-border py-2 text-sm hover:bg-accent">Skip to result</button>}
          </div>

          {done && (
            <div className={`rounded-xl border p-5 text-center ${won ? "border-success bg-success/10" : "border-destructive bg-destructive/10"}`}>
              <div className="font-display text-4xl tracking-wide">{won ? "BET WON!" : "BET LOST"}</div>
              <p className="mt-1 text-sm text-muted-foreground">
                {won ? `You win ${(s.stake * totalOdds).toFixed(2)} ${s.currency}` : `${wins.filter(Boolean).length} of ${s.games.length} picks correct`}
              </p>
              {s.demo && (
                <button onClick={() => { setResults(null); setMinute(0); }} className="mt-3 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
                  Play again
                </button>
              )}
            </div>
          )}
        </aside>
      </div>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-3">
          <span className="size-2.5 animate-pulse rounded-full bg-primary" />
          <h1 className="font-display text-2xl tracking-widest">SIM<span className="text-primary">LIVE</span></h1>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
