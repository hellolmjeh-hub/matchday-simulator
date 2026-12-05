import { z } from "zod";

export const launchSelectionSchema = z.object({
  selection_id: z.string().trim().min(1),
  event_name: z.string().trim().min(1),
  event_id: z.string().trim().min(1),
  home_team: z.string().trim().min(1),
  away_team: z.string().trim().min(1),
  market_id: z.number().int().positive(),
  market: z.string().trim().min(1),
  selection: z.enum(["HOME", "DRAW", "AWAY"]),
  odd: z.number().positive(),
  tournament_id: z.string().trim().min(1),
  tournament_name: z.string().trim().min(1),
});

export const launchInputSchema = z.object({
  playerId: z.string().trim(),
  playerName: z.string().trim(),
  playerToken: z.string().trim(),
  currency: z.string().trim().length(3).transform((v) => v.toUpperCase()),
  balance: z.number().nonnegative().optional(),
  demo: z.boolean(),
  operatorKey: z.string().optional(),
  country: z.string().trim().length(2).transform((v) => v.toUpperCase()).optional(),
  language: z.string().trim().length(2).transform((v) => v.toLowerCase()).optional(),
  device: z.enum(["mobile", "web"]).optional(),
  betId: z.string().trim().optional(),
  stake: z.number().positive().optional(),
  betType: z.string().trim().optional(),
  gameSpeed: z.string().trim().optional(),
  selections: z.array(launchSelectionSchema).optional(),
}).superRefine((value, ctx) => {
  if (value.demo) return;
  for (const [key, label] of [
    ["playerId", "Player ID"],
    ["playerName", "Player name"],
    ["playerToken", "Player token"],
    ["operatorKey", "Operator access key"],
    ["betId", "Bet ID"],
    ["betType", "Bet type"],
    ["gameSpeed", "Game speed"],
  ] as const) {
    if (!value[key]) ctx.addIssue({ code: "custom", path: [key], message: `${label} is required for live launch.` });
  }
  if (value.balance === undefined) {
    ctx.addIssue({ code: "custom", path: ["balance"], message: "Balance is required for live launch." });
  }
  if (value.stake === undefined) {
    ctx.addIssue({ code: "custom", path: ["stake"], message: "Stake is required for live launch." });
  }
  if (!value.selections?.length) {
    ctx.addIssue({ code: "custom", path: ["selections"], message: "At least one game selection is required for live launch." });
  }
});

export type LaunchSelection = z.infer<typeof launchSelectionSchema>;
export type LaunchInput = z.input<typeof launchInputSchema>;
