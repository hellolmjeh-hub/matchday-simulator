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

## Development

```sh
bun install
bun dev
bunx vitest run
```

Built with TanStack Start, React, TypeScript, and Tailwind CSS.
