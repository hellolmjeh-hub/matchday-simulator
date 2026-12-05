import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { fetchSessionPayload, postSimulationPayload } from "./simulate.server";

const inputSchema = z.object({ token: z.string().min(1) });

export const getSimulationSession = createServerFn({ method: "GET" })
  .inputValidator((data) => inputSchema.parse(data))
  .handler(async ({ data }) => {
    const apiBase = process.env["VITE_API_BASE_URL"];
    if (!apiBase) throw new Error("The simulation service is not configured yet.");
    return fetchSessionPayload(apiBase, data.token);
  });

export const startSimulation = createServerFn({ method: "POST" })
  .inputValidator((data) => inputSchema.parse(data))
  .handler(async ({ data }) => {
    const apiBase = process.env["VITE_API_BASE_URL"];
    if (!apiBase) throw new Error("The simulation service is not configured yet.");
    const rawSession = await fetchSessionPayload(apiBase, data.token);
    // Build the debit request from the token's server-fetched session, not from
    // browser-supplied stake, odds, player, or selection fields.
    const { parseSession, toSimulateRequest } = await import("./simulate");
    const session = parseSession(rawSession, data.token);
    return postSimulationPayload(apiBase, toSimulateRequest(session), data.token);
  });
