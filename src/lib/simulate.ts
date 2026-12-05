// Simulate service client + local match engine (used for demo mode and to animate API results).
import { getSimulationSession, startSimulation } from "./simulate.functions";

export type Pick = "1" | "X" | "2";

export interface GameSelection {
  /** The operator's selection_id. */
  id: string;
  eventId: string;
  eventName: string;
  home: string;
  away: string;
  league: string;
  pick: Pick;
  odds: number;
  marketId: number;
  market: string;
  tournamentId: string;
  tournamentName: string;
}

export interface Session {
  token: string | null;
  userId: string;
  betId: string;
  stake: number;
  currency: string;
  gameSpeed: string;
  acceptOddsChanges: boolean;
  source: number;
  betType: string;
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

export interface SimulateRequest {
  user_id: string;
  bet_id: string;
  stake: number;
  currency: string;
  game_speed: string;
  accept_odds_changes: boolean;
  source: number;
  bet_type: string;
  selections: Array<{
    selection_id: string;
    event_name: string;
    event_id: string;
    home_team: string;
    away_team: string;
    market_id: number;
    market: string;
    selection: "HOME" | "DRAW" | "AWAY";
    odd: number;
    tournament_id: string;
    tournament_name: string;
  }>;
}

export const API_BASE: string = ((import.meta.env["VITE_API_BASE_URL"] as string | undefined) ?? "").replace(/\/+$/, "");

const DEMO_GAMES: GameSelection[] = [
  {
    id: "sel-g1", eventId: "g1", eventName: "Arsenal vs Chelsea", home: "Arsenal", away: "Chelsea", league: "Premier League", pick: "1", odds: 1.85,
    marketId: 1, market: "1X2", tournamentId: "EPL", tournamentName: "Premier League",
  },
  {
    id: "sel-g2", eventId: "g2", eventName: "Real Madrid vs Sevilla", home: "Real Madrid", away: "Sevilla", league: "La Liga", pick: "1", odds: 1.42,
    marketId: 1, market: "1X2", tournamentId: "LA_LIGA", tournamentName: "La Liga",
  },
  {
    id: "sel-g3", eventId: "g3", eventName: "Inter vs Juventus", home: "Inter", away: "Juventus", league: "Serie A", pick: "X", odds: 3.2,
    marketId: 1, market: "1X2", tournamentId: "SERIE_A", tournamentName: "Serie A",
  },
];

type Raw = Record<string, unknown>;
const isRaw = (v: unknown): v is Raw => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown, f = ""): string => (typeof v === "string" ? v : typeof v === "number" ? String(v) : f);
const num = (v: unknown, f = 0): number => {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  return Number.isFinite(n) ? n : f;
};
const bool = (v: unknown, f = false): boolean => {
  if (typeof v === "boolean") return v;
  if (v === 1 || v === "1" || v === "true") return true;
  if (v === 0 || v === "0" || v === "false") return false;
  return f;
};

function normPick(v: unknown): Pick {
  const s = str(v).toUpperCase();
  if (s === "X" || s === "DRAW" || s === "D") return "X";
  if (s === "2" || s === "AWAY" || s === "A") return "2";
  return "1";
}

const apiPick = (pick: Pick): "HOME" | "DRAW" | "AWAY" => pick === "1" ? "HOME" : pick === "X" ? "DRAW" : "AWAY";

function mapGame(r: Raw, i: number): GameSelection {
  const eventId = str(r["event_id"] ?? r["eventId"] ?? r["gameId"] ?? r["matchId"], `g${i + 1}`);
  const home = str(r["home_team"] ?? r["homeTeam"] ?? r["home"], "Home");
  const away = str(r["away_team"] ?? r["awayTeam"] ?? r["away"], "Away");
  const tournamentName = str(r["tournament_name"] ?? r["tournamentName"] ?? r["league"] ?? r["competition"], "Simulated League");
  return {
    id: str(r["selection_id"] ?? r["selectionId"] ?? r["id"], `sel-${eventId}`),
    eventId,
    eventName: str(r["event_name"] ?? r["eventName"], `${home} vs ${away}`),
    home,
    away,
    league: tournamentName,
    pick: normPick(r["selection"] ?? r["pick"] ?? r["outcome"]),
    odds: num(r["odd"] ?? r["odds"] ?? r["price"], 1.5),
    marketId: num(r["market_id"] ?? r["marketId"], 1),
    market: str(r["market"], "1X2"),
    tournamentId: str(r["tournament_id"] ?? r["tournamentId"], tournamentName),
    tournamentName,
  };
}

export function toSimulateRequest(session: Session): SimulateRequest {
  return {
    user_id: session.userId,
    bet_id: session.betId,
    stake: session.stake,
    currency: session.currency,
    game_speed: session.gameSpeed,
    accept_odds_changes: session.acceptOddsChanges,
    source: session.source,
    bet_type: session.betType,
    selections: session.games.map((g) => ({
      selection_id: g.id,
      event_name: g.eventName,
      event_id: g.eventId,
      home_team: g.home,
      away_team: g.away,
      market_id: g.marketId,
      market: g.market,
      selection: apiPick(g.pick),
      odd: g.odds,
      tournament_id: g.tournamentId,
      tournament_name: g.tournamentName,
    })),
  };
}

export function parseSession(body: unknown, token: string): Session {
  if (!isRaw(body)) throw new Error("Could not load your bet. The service returned an invalid session.");
  const d = isRaw(body["data"]) ? body["data"] : body;
  const list = d["selections"] ?? d["games"] ?? [];
  return {
    token,
    userId: str(d["user_id"] ?? d["userId"] ?? d["player_id"]),
    betId: str(d["bet_id"] ?? d["betId"]),
    stake: num(d["stake"], 0),
    currency: str(d["currency"], "USD"),
    gameSpeed: str(d["game_speed"] ?? d["gameSpeed"], "fast"),
    acceptOddsChanges: bool(d["accept_odds_changes"] ?? d["acceptOddsChanges"], true),
    source: num(d["source"], 1),
    betType: str(d["bet_type"] ?? d["betType"], "accumulator"),
    games: Array.isArray(list) ? list.filter(isRaw).map(mapGame) : [],
    demo: false,
  };
}

export const LAUNCH_STORAGE_KEY = "simlive:launch";

export function sessionFromLaunch(raw: string | null): Session | null {
  if (!raw) return null;
  try {
    const l = JSON.parse(raw) as { playerId?: string; betId?: string; stake?: number; currency?: string; gameSpeed?: string; betType?: string; selections?: Array<Record<string, unknown>> };
    const games: GameSelection[] = (l.selections ?? []).map((x) => ({
      id: String(x["selection_id"]), eventId: String(x["event_id"]), eventName: String(x["event_name"]),
      home: String(x["home_team"]), away: String(x["away_team"]), league: String(x["tournament_name"]),
      pick: x["selection"] === "DRAW" ? "X" : x["selection"] === "AWAY" ? "2" : "1",
      odds: Number(x["odd"]), marketId: Number(x["market_id"]), market: String(x["market"]),
      tournamentId: String(x["tournament_id"]), tournamentName: String(x["tournament_name"]),
    }));
    if (!games.length) return null;
    return {
      token: null, userId: l.playerId || "demo-player", betId: l.betId || "demo-bet", stake: l.stake ?? 10,
      currency: l.currency || "USD", gameSpeed: l.gameSpeed || "fast", acceptOddsChanges: true, source: 1,
      betType: l.betType || "accumulator", games, demo: true,
    };
  } catch {
    return null;
  }
}

export async function loadSession(token: string | null, launched: Session | null = null): Promise<Session> {
  if (!token && launched) return launched;
  if (!token || !API_BASE) {
    return {
      token, userId: "demo-player", betId: "demo-bet", stake: 10, currency: "USD", gameSpeed: "fast",
      acceptOddsChanges: true, source: 1, betType: "accumulator", games: DEMO_GAMES, demo: true,
    };
  }
  const body = await getSimulationSession({ data: { token } });
  return parseSession(body, token);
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

function incompleteResults(): Error {
  return new Error("The service returned incomplete or invalid scores. No payout has been calculated.");
}

export function parseSimulationResults(body: unknown, session: Session, seed: number): GameResult[] {
  const data = isRaw(body) ? body["data"] ?? body : body;
  const list = Array.isArray(data)
    ? data
    : isRaw(data)
      ? (data["results"] ?? data["games"] ?? data["selections"] ?? [])
      : [];
  const candidates = Array.isArray(list) ? list.filter(isRaw) : [];
  const used = new Set<Raw>();
  return session.games.map((g, i) => {
    const matches = candidates.filter((x) => {
      const id = str(x["selection_id"] ?? x["selectionId"] ?? x["id"] ?? x["gameId"]);
      const eventId = str(x["event_id"] ?? x["eventId"]);
      return id === g.id || eventId === g.eventId;
    });
    const m = matches[0];
    if (matches.length !== 1 || !m || used.has(m)) throw incompleteResults();
    used.add(m);
    const score = isRaw(m["score"]) ? m["score"] : m;
    const home = num(score["home"] ?? score["homeScore"] ?? score["home_score"], NaN);
    const away = num(score["away"] ?? score["awayScore"] ?? score["away_score"], NaN);
    if (!Number.isInteger(home) || home < 0 || !Number.isInteger(away) || away < 0) throw incompleteResults();
    return buildTimeline(g.id, seed + i * 7919, { home, away });
  });
}

export async function runSimulation(session: Session): Promise<GameResult[]> {
  const seed = Date.now();
  if (session.demo || !session.token) {
    return session.games.map((g, i) => buildTimeline(g.id, seed + i * 7919));
  }
  const body: unknown = await startSimulation({ data: { token: session.token } });
  return parseSimulationResults(body, session, seed);
}

export const outcomeOf = (h: number, a: number): Pick => (h > a ? "1" : h < a ? "2" : "X");
