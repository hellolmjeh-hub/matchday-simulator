const selections = [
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
];

const launchPayload = {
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
  selections,
};

const launchResponse = {
  status_code: 200,
  status_description: "Player authentication successful",
  data: { url: "https://www.dev.betkraft.co.uk/play?token=launch-token" },
};

const simulateRequest = {
  user_id: "3",
  bet_id: "11",
  stake: 150,
  currency: "KES",
  game_speed: "fast",
  accept_odds_changes: true,
  source: 1,
  bet_type: "accumulator",
  selections,
};

const simulateResponse = {
  status_code: 200,
  status_description: "Simulation completed",
  data: {
    bet_id: "11",
    results: [
      { selection_id: "sel-2001", event_id: "2001", score: { home: 2, away: 0 }, outcome: "HOME" },
      { selection_id: "sel-2002", event_id: "2002", score: { home: 1, away: 1 }, outcome: "DRAW" },
    ],
  },
};

export function IntegrationExamples() {
  return (
    <section className="mt-8" aria-labelledby="integration-examples-heading">
      <h2 id="integration-examples-heading" className="font-display text-3xl tracking-wide">Payload and response examples</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        The launch body combines the normal player fields with the bet and game selections. Secret header values are intentionally omitted.
      </p>
      <div className="mt-4 space-y-3">
        <Example title="Combined launch request body" description="POST https://api.staging.betkraft.co.uk/launch" value={launchPayload} open />
        <Example title="Launch success response" description="Provider response shape used by this integration" value={launchResponse} />
        <Example title="Simulate request body" description="POST https://api.simulate.staging.betkraft.co.uk/simulate · player-token header required" value={simulateRequest} />
        <Example title="Illustrative simulate response" description="Example only — the provider's actual response contract still needs confirmation" value={simulateResponse} />
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        Settlement uses one result for every selection. Missing, duplicate, negative, or non-integer scores are rejected rather than treated as a payout.
      </p>
    </section>
  );
}

function Example({ title, description, value, open = false }: { title: string; description: string; value: unknown; open?: boolean }) {
  return (
    <details open={open} className="overflow-hidden rounded-xl border border-border bg-card">
      <summary className="cursor-pointer list-none p-4">
        <span className="font-semibold">{title}</span>
        <span className="mt-1 block text-xs text-muted-foreground">{description}</span>
      </summary>
      <pre className="max-h-96 overflow-auto border-t border-border bg-background p-4 text-xs leading-5 text-foreground">
        <code>{JSON.stringify(value, null, 2)}</code>
      </pre>
    </details>
  );
}
