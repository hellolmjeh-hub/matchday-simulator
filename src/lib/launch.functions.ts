import { createServerFn } from "@tanstack/react-start";

import { launchInputSchema } from "./launch";

export const launchSimulator = createServerFn({ method: "POST" })
  .inputValidator((data) => launchInputSchema.parse(data))
  .handler(async ({ data }) => {
    const { assertLaunchAuthorized, requestLaunch } = await import("./launch.server");
    assertLaunchAuthorized(data.demo, data.operatorKey, process.env["BETKRAFT_OPERATOR_ACCESS_KEY"]);

    if (data.demo && !process.env["BETKRAFT_API_KEY"]) {
      return {
        url: "/?launch=demo",
        demo: true,
        response: JSON.stringify({ status_code: 200, message: "Demo launch created", data: { url: "/?launch=demo", bet_id: data.betId ?? "demo-bet", selections: data.selections ?? [] } }, null, 2),
      };
    }

    const providerBaseUrl = process.env["BETKRAFT_PROVIDER_API_BASE_URL"];
    const apiKey = process.env["BETKRAFT_API_KEY"];
    const appKey = process.env["BETKRAFT_APP_KEY"];
    const gameUuid = process.env["BETKRAFT_GAME_UUID"];
    if (!providerBaseUrl || !apiKey || !appKey || !gameUuid) {
      throw new Error("Launch is not configured yet. The betting firm needs to add its provider settings and game ID.");
    }

    const result = await requestLaunch(data, { providerBaseUrl, apiKey, appKey, gameUuid }, String(Math.floor(Date.now() / 1000)));
    return { url: result.url, demo: false, response: JSON.stringify(result.response ?? null, null, 2) };
  });
