import { afterEach, describe, expect, it, vi } from "vitest";

import {
  API_BASE,
  parseSession,
  parseSimulationResults,
  toSimulateRequest,
  type Session,
} from "@/lib/simulate";
import { fetchSessionPayload, postSimulationPayload } from "@/lib/simulate.server";

const sampleSession: Session = {
  token: "launch-token",
  userId: "3",
  betId: "11",
  stake: 150,
  currency: "KES",
  gameSpeed: "fast",
  acceptOddsChanges: true,
  source: 1,
  betType: "accumulator",
  demo: false,
  games: [
    {
      id: "sel-2001", eventId: "2001", eventName: "Liverpool vs Fulham", home: "Liverpool", away: "Fulham", league: "English Premier League",
      pick: "1", odds: 1.6, marketId: 1, market: "1X2", tournamentId: "EPL", tournamentName: "English Premier League",
    },
    {
      id: "sel-2002", eventId: "2002", eventName: "Barcelona vs Valencia", home: "Barcelona", away: "Valencia", league: "La Liga",
      pick: "1", odds: 1.75, marketId: 1, market: "1X2", tournamentId: "LA_LIGA", tournamentName: "La Liga",
    },
  ],
};

const apiResults = {
  data: { results: [
    { selection_id: "sel-2001", score: { home: 2, away: 0 } },
    { selection_id: "sel-2002", score: { home: 1, away: 1 } },
  ] },
};

afterEach(() => vi.unstubAllGlobals());

describe("simulate API contract", () => {
  it("builds the supplied accumulator request with every selection field", () => {
    expect(toSimulateRequest(sampleSession)).toEqual({
      user_id: "3",
      bet_id: "11",
      stake: 150,
      currency: "KES",
      game_speed: "fast",
      accept_odds_changes: true,
      source: 1,
      bet_type: "accumulator",
      selections: [
        {
          selection_id: "sel-2001",
          event_name: "Liverpool vs Fulham",
          event_id: "2001",
          home_team: "Liverpool",
          away_team: "Fulham",
          market_id: 1,
          market: "1X2",
          selection: "HOME",
          odd: 1.6,
          tournament_id: "EPL",
          tournament_name: "English Premier League",
        },
        {
          selection_id: "sel-2002",
          event_name: "Barcelona vs Valencia",
          event_id: "2002",
          home_team: "Barcelona",
          away_team: "Valencia",
          market_id: 1,
          market: "1X2",
          selection: "HOME",
          odd: 1.75,
          tournament_id: "LA_LIGA",
          tournament_name: "La Liga",
        },
      ],
    });
  });

  it("preserves a supplied event name instead of rebuilding it", () => {
    const body = { data: toSimulateRequest(sampleSession) };
    body.data.selections[0]!.event_name = "Merseyside exhibition";
    const parsed = parseSession(body, "launch-token");
    expect(toSimulateRequest(parsed).selections[0]?.event_name).toBe("Merseyside exhibition");
  });

  it("posts the full request to the configured simulate endpoint with JSON headers", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(apiResults), {
      status: 200, headers: { "Content-Type": "application/json" },
    }));
    vi.stubGlobal("fetch", fetchMock);

    const body = await postSimulationPayload(API_BASE, toSimulateRequest(sampleSession), "launch-token");
    const results = parseSimulationResults(body, sampleSession, 123);

    expect(API_BASE).toBe("https://api.simulate.staging.betkraft.co.uk/simulate");
    expect(fetchMock).toHaveBeenCalledWith("https://api.simulate.staging.betkraft.co.uk/simulate", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json", "player-token": "launch-token" },
      body: JSON.stringify(toSimulateRequest(sampleSession)),
      redirect: "manual",
    });
    expect(results.map((r) => [r.homeScore, r.awayScore])).toEqual([[2, 0], [1, 1]]);
  });

  it("rejects a provider authorization error returned with HTTP 200", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
      result: { status_code: 401, status_description: "Missing player-token" }, error: 1, context: {},
    }), { status: 200 })));

    await expect(postSimulationPayload(API_BASE, toSimulateRequest(sampleSession), "launch-token"))
      .rejects.toThrow("Your player token was not authorized");
  });

  it("rejects missing results instead of inventing a draw and payout", () => {
    expect(() => parseSimulationResults({ data: { results: [
      { selection_id: "sel-2001", score: { home: 2, away: 0 } },
    ] } }, sampleSession, 123)).toThrow("No payout has been calculated");
  });

  it("rejects non-integer or negative scores", () => {
    expect(() => parseSimulationResults({ data: { results: [
      { selection_id: "sel-2001", score: { home: 1.5, away: 0 } },
      { selection_id: "sel-2002", score: { home: 1, away: -1 } },
    ] } }, sampleSession, 123)).toThrow("No payout has been calculated");
  });

  it("loads the supplied snake_case session fields from the launch token", async () => {
    const request = toSimulateRequest(sampleSession);
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: request }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    }));
    vi.stubGlobal("fetch", fetchMock);

    const body = await fetchSessionPayload(API_BASE, "token with spaces");
    const session = parseSession(body, "token with spaces");

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.simulate.staging.betkraft.co.uk/simulate/session?token=token%20with%20spaces",
      { headers: { Accept: "application/json" }, redirect: "manual" },
    );
    expect(session.userId).toBe("3");
    expect(session.betId).toBe("11");
    expect(session.stake).toBe(150);
    expect(session.currency).toBe("KES");
    expect(session.gameSpeed).toBe("fast");
    expect(session.acceptOddsChanges).toBe(true);
    expect(session.source).toBe(1);
    expect(session.betType).toBe("accumulator");
    expect(session.games[0]).toMatchObject({
      id: "sel-2001", eventId: "2001", eventName: "Liverpool vs Fulham", home: "Liverpool", away: "Fulham", pick: "1", odds: 1.6,
      marketId: 1, market: "1X2", tournamentId: "EPL", tournamentName: "English Premier League",
    });
  });
});
