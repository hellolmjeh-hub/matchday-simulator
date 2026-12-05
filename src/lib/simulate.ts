// Simulate service client + local match engine (used for demo mode and to animate API results).
export type Pick = "1" | "X" | "2";

export interface GameSelection {
  id: string;
  home: string;
  away: string;
  league: string;
  pick: Pick;
  odds: number;
}

export interface Session {
  token: string | null;
  stake: number;
  currency: string;
  games: GameSelection[];
  demo: boolean;
}

export type EventType = "goal" | "shot" | "save" | "corner" | "yellow" | "foul";

export interface MatchEvent {
  minute: number;
  type: EventType;
  team: "home" | "away";
}

export interface GameResult {
  id: string;
  homeScore: number;
  awayScore: number;
  events: MatchEvent[];
}

export const API_BASE: string = (import.meta.env["VITE_API_BASE_URL"] as string | undefined) ?? "";

const DEMO_GAMES: GameSelection[] = [
  { id: "g1", home: "Arsenal", away: "Chelsea", league: "Premier League", pick: "1", odds: 1.85 },
  { id: "g2", home: "Real Madrid", away: "Sevilla", league: "La Liga", pick: "1", odds: 1.42 },
  { id: "g3", home: "Inter", away: "Juventus", league: "Serie A", pick: "X", odds: 3.2 },
];

type Raw = Record<string, unknown>;
const str = (v: unknown, f = ""): string => (typeof v === "string" ? v : typeof v === "number" ? String(v) : f);
const num = (v: unknown, f = 0): number => {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  return Number.isFinite(n) ? n : f;
};

function normPick(v: unknown): Pick {
  const s = str(v).toUpperCase();
  if (s === "X" || s === "DRAW" || s === "D") return "X";
  if (s === "2" || s === "AWAY" || s === "A") return "2";
  return "1";
}

function mapGame(r: Raw, i: number): GameSelection {
  return {
    id: str(r["id"] ?? r["gameId"] ?? r["matchId"], `g${i + 1}`),
    home: str(r["home"] ?? r["homeTeam"] ?? r["home_team"], "Home"),
    away: str(r["away"] ?? r["awayTeam"] ?? r["away_team"], "Away"),
    league: str(r["league"] ?? r["competition"], "Simulated League"),
    pick: normPick(r["pick"] ?? r["selection"] ?? r["outcome"]),
    odds: num(r["odds"] ?? r["price"], 1.5),
  };
}

export async function loadSession(token: string | null): Promise<Session> {
  if (!token || !API_BASE) {
    return { token, stake: 10, currency: "USD", games: DEMO_GAMES, demo: true };
  }
  const res = await fetch(`${API_BASE}/simulate/session?token=${encodeURIComponent(token)}`);
  if (!res.ok) throw new Error("Could not load your bet. The link may have expired.");
  const body = (await res.json()) as Raw;
  const d = ((body["data"] as Raw | undefined) ?? body) as Raw;
  const list = (d["selections"] ?? d["games"] ?? []) as Raw[];
  return {
    token,
    stake: num(d["stake"], 0),
    currency: str(d["currency"], "USD"),
    games: Array.isArray(list) ? list.map(mapGame) : [],
    demo: false,
  };
}

function rand(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Builds a plausible 90-minute event timeline. Forced scores are respected when given. */
export function buildTimeline(id: string, seed: number, forced?: { home: number; away: number }): GameResult {
  const r = rand(seed);
  const goals = forced ?? { home: Math.floor(r() * r() * 5), away: Math.floor(r() * r() * 4) };
  const events: MatchEvent[] = [];
  const add = (type: EventType, team: "home" | "away") =>
    events.push({ minute: 1 + Math.floor(r() * 90), type, team });
  for (let i = 0; i < goals.home; i++) add("goal", "home");
  for (let i = 0; i < goals.away; i++) add("goal", "away");
  const filler: EventType[] = ["shot", "save", "corner", "foul", "shot", "yellow", "corner", "shot"];
  const n = 10 + Math.floor(r() * 8);
  for (let i = 0; i < n; i++) add(filler[Math.floor(r() * filler.length)] ?? "shot", r() < 0.5 ? "home" : "away");
  events.sort((a, b) => a.minute - b.minute);
  return { id, homeScore: goals.home, awayScore: goals.away, events };
}

export async function runSimulation(session: Session): Promise<GameResult[]> {
  const seed = Date.now();
  if (session.demo || !session.token) {
    return session.games.map((g, i) => buildTimeline(g.id, seed + i * 7919));
  }
  const res = await fetch(`${API_BASE}/simulate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token: session.token }),
  });
  if (!res.ok) throw new Error("The simulation could not start. Please try again.");
  const body = (await res.json()) as Raw;
  const d = ((body["data"] as Raw | undefined) ?? body) as Raw;
  const list = (d["results"] ?? d["games"] ?? d["selections"] ?? []) as Raw[];
  return session.games.map((g, i) => {
    const m = (Array.isArray(list) ? list.find((x) => str(x["id"] ?? x["gameId"]) === g.id) ?? list[i] : undefined) as Raw | undefined;
    const score = (m?.["score"] as Raw | undefined) ?? m ?? {};
    const home = num(score["home"] ?? score["homeScore"] ?? m?.["homeScore"], 0);
    const away = num(score["away"] ?? score["awayScore"] ?? m?.["awayScore"], 0);
    return buildTimeline(g.id, seed + i * 7919, { home, away });
  });
}

export const outcomeOf = (h: number, a: number): Pick => (h > a ? "1" : h < a ? "2" : "X");
