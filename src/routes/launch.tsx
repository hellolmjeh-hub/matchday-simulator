import { useMutation } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";

import { launchSimulator } from "@/lib/launch.functions";
import type { LaunchInput } from "@/lib/launch";

export const Route = createFileRoute("/launch")({
  head: () => ({
    meta: [
      { title: "Operator Launch — SimLive" },
      { name: "description", content: "Securely launch the SimLive match simulator for a betting player." },
      { property: "og:title", content: "Operator Launch — SimLive" },
      { property: "og:description", content: "Launch a signed SimLive player session through the betting provider integration." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LaunchPage,
});

function LaunchPage() {
  const [form, setForm] = useState<LaunchInput>({
    playerId: "1234",
    playerName: "Test player",
    playerToken: "demo-session-token",
    currency: "KES",
    balance: 1000,
    demo: true,
    operatorKey: "",
    country: "KE",
    language: "en",
    device: "web",
  });
  const launch = useMutation({
    mutationFn: (input: LaunchInput) => launchSimulator({ data: input }),
    onSuccess: ({ url }) => window.location.assign(url),
  });

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <span className="font-display text-2xl tracking-widest">SIM<span className="text-primary">LIVE</span></span>
          <Link to="/" className="text-sm text-muted-foreground hover:text-foreground">Player simulator</Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8">
        <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-primary">Betting firm integration</p>
        <h1 className="font-display text-5xl tracking-wide">Launch a player session</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          The server signs the provider request and returns the launch URL. The player is then taken to their simulated betslip.
        </p>

        <div className="mt-6 rounded-xl border border-border bg-card p-5">
          <h2 className="font-semibold">Required launch headers</h2>
          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            <code className="rounded bg-muted px-2 py-1">x-api-key</code>
            <code className="rounded bg-muted px-2 py-1">x-signature-key</code>
            <code className="rounded bg-muted px-2 py-1">x-timestamp</code>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Provider keys remain on the server and are never sent to the player's browser.</p>
        </div>

        <form
          className="mt-6 grid gap-5 rounded-xl border border-border bg-card p-5 sm:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            launch.mutate(form);
          }}
        >
          <Field label="Player ID" required={!form.demo}>
            <input
              className="w-full rounded-lg border border-input bg-background px-3 py-2 outline-none focus:border-primary"
              value={form.playerId}
              onChange={(e) => setForm({ ...form, playerId: e.target.value })}
              required={!form.demo}
            />
          </Field>
          <Field label="Player name" required={!form.demo}>
            <input
              className="w-full rounded-lg border border-input bg-background px-3 py-2 outline-none focus:border-primary"
              value={form.playerName}
              onChange={(e) => setForm({ ...form, playerName: e.target.value })}
              required={!form.demo}
            />
          </Field>
          <Field label="Player session token" required={!form.demo}>
            <input
              className="w-full rounded-lg border border-input bg-background px-3 py-2 outline-none focus:border-primary"
              value={form.playerToken}
              onChange={(e) => setForm({ ...form, playerToken: e.target.value })}
              required={!form.demo}
            />
          </Field>
          <Field label="Operator access key" required={!form.demo}>
            <input
              type="password"
              autoComplete="off"
              className="w-full rounded-lg border border-input bg-background px-3 py-2 outline-none focus:border-primary"
              value={form.operatorKey ?? ""}
              onChange={(e) => setForm({ ...form, operatorKey: e.target.value })}
              required={!form.demo}
            />
          </Field>
          <Field label="Currency" required>
            <input
              className="w-full rounded-lg border border-input bg-background px-3 py-2 uppercase outline-none focus:border-primary"
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
              minLength={3}
              maxLength={3}
              required
            />
          </Field>
          <Field label="Current balance" required={!form.demo}>
            <input
              type="number"
              min="0"
              step="0.01"
              className="w-full rounded-lg border border-input bg-background px-3 py-2 outline-none focus:border-primary"
              value={form.balance ?? ""}
              onChange={(e) => setForm({ ...form, balance: e.target.value === "" ? undefined : Number(e.target.value) })}
              required={!form.demo}
            />
          </Field>
          <Field label="Country">
            <input
              className="w-full rounded-lg border border-input bg-background px-3 py-2 uppercase outline-none focus:border-primary"
              value={form.country ?? ""}
              onChange={(e) => setForm({ ...form, country: e.target.value || undefined })}
              minLength={2}
              maxLength={2}
            />
          </Field>
          <label className="flex items-center gap-3 rounded-lg border border-border p-3 sm:col-span-2">
            <input
              type="checkbox"
              className="size-4 accent-[var(--primary)]"
              checked={form.demo}
              onChange={(e) => setForm({ ...form, demo: e.target.checked })}
            />
            <span>
              <span className="block text-sm font-medium">Demo launch</span>
              <span className="block text-xs text-muted-foreground">Use the provider's demo mode without a real player debit.</span>
            </span>
          </label>
          {launch.isError && <p className="text-sm text-destructive sm:col-span-2">{launch.error.message}</p>}
          <button
            type="submit"
            disabled={launch.isPending}
            className="rounded-lg bg-primary py-3 font-display text-2xl tracking-widest text-primary-foreground transition hover:brightness-110 disabled:opacity-50 sm:col-span-2"
          >
            {launch.isPending ? "Launching…" : "Launch simulator"}
          </button>
        </form>
      </main>
    </div>
  );
}

function Field({ label, required = false, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label className="block text-sm font-medium">
      <span className="mb-2 block">{label}{required && <span className="text-destructive"> *</span>}</span>
      {children}
    </label>
  );
}
