import { z } from "zod";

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
}).superRefine((value, ctx) => {
  if (value.demo) return;
  for (const [key, label] of [["playerId", "Player ID"], ["playerName", "Player name"], ["playerToken", "Player token"], ["operatorKey", "Operator access key"]] as const) {
    if (!value[key]) ctx.addIssue({ code: "custom", path: [key], message: `${label} is required for live launch.` });
  }
  if (value.balance === undefined) {
    ctx.addIssue({ code: "custom", path: ["balance"], message: "Balance is required for live launch." });
  }
});

export type LaunchInput = z.input<typeof launchInputSchema>;
