import { afterEach, describe, expect, it, vi } from "vitest";

import { launchInputSchema, type LaunchInput } from "@/lib/launch";
import { assertLaunchAuthorized, createLaunchSignature, requestLaunch, verifyOperatorKey } from "@/lib/launch.server";

const input: LaunchInput = {
  playerId: "1234",
  playerName: "Test player",
  playerToken: "player-session-token",
  currency: "KES",
  balance: 1000,
  demo: false,
  operatorKey: "operator-access-key",
  country: "KE",
  language: "en",
  device: "web",
  betId: "11",
  stake: 150,
  betType: "accumulator",
  gameSpeed: "fast",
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
      event_id: "2002",
      event_name: "Barcelona vs Valencia",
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
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("provider launch contract", () => {
  it("sorts the payload and appends the app key before MD5 hashing", () => {
    expect(createLaunchSignature({ currency: "USD", demo: 1, game_uuid: "game-123" }, "app-key"))
      .toBe("43587b2a5818059052450ba16e316153");
  });

  it("attaches all three signed launch headers and the documented body", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      status_code: 200,
      status_description: "Player authentication successful",
      data: { url: "https://www.dev.betkraft.co.uk/play?token=launch-token" },
    }), { status: 200, headers: { "Content-Type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);

    const url = await requestLaunch(input, {
      providerBaseUrl: "https://api.staging.betkraft.co.uk/launch",
      apiKey: "api-key",
      appKey: "app-key",
      gameUuid: "b3bc8215-6e1c-11f1-9ffa-42010a840002",
    }, "175118141");

    const [calledUrl, options] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(calledUrl).toBe("https://api.staging.betkraft.co.uk/launch");
    expect(options).toMatchObject({
      method: "POST",
      redirect: "manual",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "x-api-key": "api-key",
        "x-signature-key": "34ad3f90be9f6180dcc86616ce2796c3",
        "x-timestamp": "175118141",
      },
    });
    expect(JSON.parse(String(options.body))).toEqual({
      player_id: "1234",
      player_name: "Test player",
      player_token: "player-session-token",
      game_uuid: "b3bc8215-6e1c-11f1-9ffa-42010a840002",
      currency: "KES",
      balance: 1000,
      demo: 0,
      country: "KE",
      language: "en",
      device: "web",
      bet_id: "11",
      stake: 150,
      bet_type: "accumulator",
      game_speed: "fast",
      selections: input.selections,
    });
    expect(url.url).toBe("https://www.dev.betkraft.co.uk/play?token=launch-token");
  });

  it("uses the supplied staging base URL with the launch endpoint", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      status_code: 200,
      data: { url: "https://www.dev.betkraft.co.uk/play?token=test-launch" },
    }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await requestLaunch(input, {
      providerBaseUrl: "https://api.staging.betkraft.co.uk/",
      apiKey: "test-api-key",
      appKey: "test-app-key",
      gameUuid: "b3bc8215-6e1c-11f1-9ffa-42010a840002",
    }, "1796464020");

    expect(fetchMock).toHaveBeenCalledWith("https://api.staging.betkraft.co.uk/launch", expect.any(Object));
  });

  it("compares operator keys without length or content mismatches passing", () => {
    expect(verifyOperatorKey("expected-key", "expected-key")).toBe(true);
    expect(verifyOperatorKey("wrong-key", "expected-key")).toBe(false);
    expect(verifyOperatorKey(undefined, "expected-key")).toBe(false);
  });

  it("rejects unauthorized live launches but permits public demo launches", () => {
    expect(() => assertLaunchAuthorized(false, "wrong-key", "expected-key"))
      .toThrow("Live launch requires valid betting-firm authorization");
    expect(() => assertLaunchAuthorized(false, "expected-key", "expected-key")).not.toThrow();
    expect(() => assertLaunchAuthorized(true, undefined, undefined)).not.toThrow();
  });

  it("allows demo launches without player details", () => {
    expect(launchInputSchema.safeParse({
      playerId: "", playerName: "", playerToken: "", currency: "KES", demo: true,
    }).success).toBe(true);
  });

  it("requires player details and balance for live launches", () => {
    const result = launchInputSchema.safeParse({
      playerId: "", playerName: "", playerToken: "", currency: "KES", demo: false,
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.path[0])).toEqual(
      expect.arrayContaining(["playerId", "playerName", "playerToken", "balance", "operatorKey", "betId", "stake", "betType", "gameSpeed", "selections"]),
    );
  });

  it("accepts a live launch with the complete bet and game selections", () => {
    expect(launchInputSchema.safeParse(input).success).toBe(true);
  });
});
