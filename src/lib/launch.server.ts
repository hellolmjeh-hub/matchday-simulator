import { createHash, timingSafeEqual } from "node:crypto";

import type { LaunchInput, LaunchSelection } from "./launch";

export interface LaunchConfig {
  providerBaseUrl: string;
  apiKey: string;
  appKey: string;
  gameUuid: string;
}

type LaunchPayload = {
  player_id: string;
  player_name: string;
  player_token: string;
  game_uuid: string;
  currency: string;
  balance?: number;
  demo: 0 | 1;
  country?: string;
  language?: string;
  device?: "mobile" | "web";
  bet_id?: string;
  stake?: number;
  bet_type?: string;
  game_speed?: string;
  selections?: LaunchSelection[];
};

export function verifyOperatorKey(candidate: string | undefined, expected: string): boolean {
  if (!candidate) return false;
  const actualBuffer = Buffer.from(candidate);
  const expectedBuffer = Buffer.from(expected);
  return actualBuffer.length === expectedBuffer.length && timingSafeEqual(actualBuffer, expectedBuffer);
}

export function assertLaunchAuthorized(demo: boolean, candidate: string | undefined, expected: string | undefined): void {
  if (!demo && (!expected || !verifyOperatorKey(candidate, expected))) {
    throw new Error("Live launch requires valid betting-firm authorization.");
  }
}

export function createLaunchSignature(payload: Record<string, string | number>, appKey: string): string {
  const hashKey = Object.keys(payload)
    .sort()
    .map((key) => `${key}=${String(payload[key])}`)
    .join("&");
  return createHash("md5").update(hashKey + appKey).digest("hex");
}

export function toLaunchPayload(input: LaunchInput, gameUuid: string): LaunchPayload {
  const payload: LaunchPayload = {
    player_id: input.playerId,
    player_name: input.playerName,
    player_token: input.playerToken,
    game_uuid: gameUuid,
    currency: input.currency,
    demo: input.demo ? 1 : 0,
  };
  if (input.balance !== undefined) payload.balance = input.balance;
  if (input.country) payload.country = input.country;
  if (input.language) payload.language = input.language;
  if (input.device) payload.device = input.device;
  if (input.betId) payload.bet_id = input.betId;
  if (input.stake !== undefined) payload.stake = input.stake;
  if (input.betType) payload.bet_type = input.betType;
  if (input.gameSpeed) payload.game_speed = input.gameSpeed;
  if (input.selections !== undefined) payload.selections = input.selections;
  return payload;
}

function toLaunchSignaturePayload(payload: LaunchPayload): Record<string, string | number> {
  // The bet fields are extra simulate-session data, not part of the normal signed launch payload.
  const signaturePayload: Record<string, string | number> = {
    player_id: payload.player_id,
    player_name: payload.player_name,
    player_token: payload.player_token,
    game_uuid: payload.game_uuid,
    currency: payload.currency,
    demo: payload.demo,
  };
  if (payload.balance !== undefined) signaturePayload["balance"] = payload.balance;
  if (payload.country) signaturePayload["country"] = payload.country;
  if (payload.language) signaturePayload["language"] = payload.language;
  if (payload.device) signaturePayload["device"] = payload.device;
  return signaturePayload;
}

export async function requestLaunch(input: LaunchInput, config: LaunchConfig, timestamp: string): Promise<{ url: string; response: unknown }> {
  const payload = toLaunchPayload(input, config.gameUuid);
  const signaturePayload = toLaunchSignaturePayload(payload);
  const base = config.providerBaseUrl.replace(/\/+$/, "");
  const launchUrl = base.endsWith("/launch") ? base : `${base}/v1/launch`;
  const response = await fetch(launchUrl, {
    method: "POST",
    redirect: "manual",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "x-api-key": config.apiKey,
      "x-signature-key": createLaunchSignature(signaturePayload, config.appKey),
      "x-timestamp": timestamp,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) throw new Error(`The provider could not launch the game (HTTP ${response.status}).`);
  const body = await response.json() as {
    status_code?: unknown;
    data?: { url?: unknown };
  };
  const url = body.data?.url;
  if (body.status_code !== 200 || typeof url !== "string") {
    throw new Error("The provider did not return a valid launch URL.");
  }
  const parsed = new URL(url);
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("The provider returned an unsupported launch URL.");
  }
  return { url: parsed.toString(), response: body };
}
