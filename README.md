# SimLive

A live match simulator with two connected experiences:

- `/launch` — the betting firm launches a player session through the provider.
- `/?token=...` — the player sees the betslip, kicks off the simulation, follows each match, and receives the result.

## Player simulation API

The server loads `GET /simulate/session?token=...` and sends `POST /simulate` to the configured staging host, avoiding browser CORS restrictions. Kick Off also sends the launch token as the required `player-token` header. The POST body follows the supplied accumulator contract, including `user_id`, `bet_id`, stake, currency, game speed, odds-change preference, source, bet type, and every selection's event, market, odds, and tournament fields.

Without an API base URL or token, the app remains usable with local demo matches.

## Configuration

Copy `.env.example` to `.env` for local development.

```sh
VITE_API_BASE_URL=https://api.simulate.staging.betkraft.co.uk/simulate
BETKRAFT_PROVIDER_API_BASE_URL=https://api.staging.betkraft.co.uk/launch
BETKRAFT_GAME_UUID=b3bc8215-6e1c-11f1-9ffa-42010a840002
```

Add these private values in **Project Settings → Secrets**, never with a `VITE_` prefix:

- `BETKRAFT_API_KEY` — the provider-issued API key sent as `x-api-key`.
- `BETKRAFT_APP_KEY` — the provider-issued app key used to generate `x-signature-key`.
- `BETKRAFT_OPERATOR_ACCESS_KEY` — a separate betting-firm secret required to authorize live launches; demo launches do not use it.

The server adds `x-api-key`, `x-signature-key`, and the current Unix timestamp as `x-timestamp` to every launch request. Provider keys are never included in browser code. Live launch also requires the betting firm's operator access key; public demo launch remains available.

## Launch payload with game selections

`POST https://api.staging.betkraft.co.uk/launch` combines the normal launch fields with the extra simulate-session fields. The launch signature covers the normal launch fields; `bet_id`, `stake`, `bet_type`, `game_speed`, and `selections` are forwarded as the extra simulation payload.

```json
{
  "player_id": "1234",
  "player_name": "Test player",
  "player_token": "player-session-token",
  "game_uuid": "b3bc8215-6e1c-11f1-9ffa-42010a840002",
  "currency": "KES",
  "balance": 1000,
  "demo": 0,
  "country": "KE",
  "language": "en",
  "device": "web",
  "bet_id": "11",
  "stake": 150,
  "bet_type": "accumulator",
  "game_speed": "fast",
  "selections": [
    {
      "selection_id": "sel-2001",
      "event_name": "Liverpool vs Fulham",
      "event_id": "2001",
      "home_team": "Liverpool",
      "away_team": "Fulham",
      "market_id": 1,
      "market": "1X2",
      "selection": "HOME",
      "odd": 1.60,
      "tournament_id": "EPL",
      "tournament_name": "English Premier League"
    },
    {
      "selection_id": "sel-2002",
      "event_id": "2002",
      "event_name": "Barcelona vs Valencia",
      "home_team": "Barcelona",
      "away_team": "Valencia",
      "market_id": 1,
      "market": "1X2",
      "selection": "HOME",
      "odd": 1.75,
      "tournament_id": "LA_LIGA",
      "tournament_name": "La Liga"
    }
  ]
}
```

The provider launch success response used by the integration is:

```json
{
  "status_code": 200,
  "status_description": "Player authentication successful",
  "data": {
    "url": "https://www.dev.betkraft.co.uk/play?token=launch-token"
  }
}
```

The player then loads `GET /simulate/session?token=...` and kicks off with `POST /simulate`. The POST requires the launch token in the `player-token` header and uses the full simulate request shown on `/launch`, including every selection.

An **illustrative, not provider-confirmed** simulate response is:

```json
{
  "status_code": 200,
  "status_description": "Simulation completed",
  "data": {
    "bet_id": "11",
    "results": [
      {
        "selection_id": "sel-2001",
        "event_id": "2001",
        "score": { "home": 2, "away": 0 },
        "outcome": "HOME"
      },
      {
        "selection_id": "sel-2002",
        "event_id": "2002",
        "score": { "home": 1, "away": 1 },
        "outcome": "DRAW"
      }
    ]
  }
}
```

The UI requires exactly one valid result per selection. It rejects missing, duplicate, negative, or non-integer scores instead of inventing a result or payout. Share the provider's actual response sample before treating this illustrative shape as a live contract.

## Development

```sh
bun install
bun dev
bunx vitest run
```

Built with TanStack Start, React, TypeScript, and Tailwind CSS.
