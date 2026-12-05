import type { LaunchSelection } from "@/lib/launch";

const inputClass = "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary";

interface LaunchSelectionsProps {
  selections: LaunchSelection[];
  required: boolean;
  onChange: (selections: LaunchSelection[]) => void;
}

export function LaunchSelections({ selections, required, onChange }: LaunchSelectionsProps) {
  const update = (index: number, field: keyof LaunchSelection, value: string | number) => {
    onChange(selections.map((selection, i) => i === index ? { ...selection, [field]: value } : selection));
  };

  const addSelection = () => {
    onChange([...selections, {
      selection_id: `sel-${Date.now()}`,
      event_id: String(Date.now()),
      event_name: "New home team vs New away team",
      home_team: "New home team",
      away_team: "New away team",
      market_id: 1,
      market: "1X2",
      selection: "HOME",
      odd: 1.5,
      tournament_id: "EPL",
      tournament_name: "English Premier League",
    }]);
  };

  return (
    <section className="sm:col-span-2" aria-labelledby="game-selections-heading">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h2 id="game-selections-heading" className="font-semibold">Game selections{required && <span className="text-destructive"> *</span>}</h2>
          <p className="mt-1 text-xs text-muted-foreground">Add every accumulator leg to the launch payload.</p>
        </div>
        <button
          type="button"
          onClick={addSelection}
          className="shrink-0 rounded-lg border border-border bg-secondary px-3 py-2 text-xs font-semibold text-secondary-foreground hover:brightness-110"
        >
          Add selection
        </button>
      </div>
      <div className="space-y-4">
        {selections.map((selection, index) => (
          <fieldset key={index} className="rounded-xl border border-border bg-background/40 p-4">
            <legend className="flex items-center gap-3 px-1 text-sm font-semibold">
              Selection {index + 1}
              {selections.length > 1 && (
                <button
                  type="button"
                  onClick={() => onChange(selections.filter((_, i) => i !== index))}
                  className="text-xs font-normal text-destructive underline"
                  aria-label={`Remove selection ${index + 1}`}
                >
                  Remove
                </button>
              )}
            </legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectionField label="Selection ID">
                <input className={inputClass} value={selection.selection_id} onChange={(e) => update(index, "selection_id", e.target.value)} required />
              </SelectionField>
              <SelectionField label="Event ID">
                <input className={inputClass} value={selection.event_id} onChange={(e) => update(index, "event_id", e.target.value)} required />
              </SelectionField>
              <div className="sm:col-span-2">
                <SelectionField label="Event name">
                  <input className={inputClass} value={selection.event_name} onChange={(e) => update(index, "event_name", e.target.value)} required />
                </SelectionField>
              </div>
              <SelectionField label="Home team">
                <input className={inputClass} value={selection.home_team} onChange={(e) => update(index, "home_team", e.target.value)} required />
              </SelectionField>
              <SelectionField label="Away team">
                <input className={inputClass} value={selection.away_team} onChange={(e) => update(index, "away_team", e.target.value)} required />
              </SelectionField>
              <SelectionField label="Market ID">
                <input type="number" min="1" step="1" className={inputClass} value={selection.market_id} onChange={(e) => update(index, "market_id", Number(e.target.value))} required />
              </SelectionField>
              <SelectionField label="Market">
                <input className={inputClass} value={selection.market} onChange={(e) => update(index, "market", e.target.value)} required />
              </SelectionField>
              <SelectionField label="Pick">
                <select className={inputClass} value={selection.selection} onChange={(e) => update(index, "selection", e.target.value)}>
                  <option value="HOME">HOME — home win</option>
                  <option value="DRAW">DRAW — draw</option>
                  <option value="AWAY">AWAY — away win</option>
                </select>
              </SelectionField>
              <SelectionField label="Odds">
                <input type="number" min="0.01" step="0.01" className={inputClass} value={selection.odd} onChange={(e) => update(index, "odd", Number(e.target.value))} required />
              </SelectionField>
              <SelectionField label="Tournament ID">
                <input className={inputClass} value={selection.tournament_id} onChange={(e) => update(index, "tournament_id", e.target.value)} required />
              </SelectionField>
              <SelectionField label="Tournament name">
                <input className={inputClass} value={selection.tournament_name} onChange={(e) => update(index, "tournament_name", e.target.value)} required />
              </SelectionField>
            </div>
          </fieldset>
        ))}
      </div>
    </section>
  );
}

function SelectionField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-xs font-medium text-muted-foreground">
      <span className="mb-1.5 block">{label}</span>
      {children}
    </label>
  );
}
