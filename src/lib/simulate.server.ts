import type { SimulateRequest } from "./simulate";

export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };
export type JsonObject = { [key: string]: JsonValue };

function simulateUrl(apiBase: string): string {
  const base = apiBase.replace(/\/+$/, "");
  return base.endsWith("/simulate") ? base : `${base}/simulate`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function assertSuccessful(body: unknown, sessionError = false): void {
  if (!isRecord(body)) return;
  const result = isRecord(body["result"]) ? body["result"] : body;
  const status = result["status_code"];
  if (typeof status !== "number" || status === 200) return;
  if (status === 401) {
    throw new Error(sessionError
      ? "Your launch session was not authorized. Please open the game from your sportsbook again."
      : "Your player token was not authorized. Please launch the game again.");
  }
  throw new Error(sessionError ? "Could not load your bet. Please try again." : "The simulation could not start. Please try again.");
}

export async function fetchSessionPayload(apiBase: string, token: string): Promise<JsonObject> {
  const response = await fetch(`${simulateUrl(apiBase)}/session?token=${encodeURIComponent(token)}`, {
    headers: { Accept: "application/json" },
    redirect: "manual",
  });
  if (!response.ok) throw new Error("Could not load your bet. The link may have expired.");
  const body = await response.json() as JsonObject;
  assertSuccessful(body, true);
  return body;
}

export async function postSimulationPayload(apiBase: string, request: SimulateRequest, playerToken: string): Promise<JsonObject> {
  const response = await fetch(simulateUrl(apiBase), {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json", "player-token": playerToken },
    body: JSON.stringify(request),
    redirect: "manual",
  });
  if (!response.ok) throw new Error("The simulation could not start. Please try again.");
  const body = await response.json() as JsonObject;
  assertSuccessful(body);
  return body;
}
