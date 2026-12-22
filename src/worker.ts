import server from "@astrojs/cloudflare/entrypoints/server";
import { runUpkeep } from "./lib/upkeep/run";

/** The Worker: the site, and one daily run that looks after its links and rule pages. */
export default {
  fetch: server.fetch,
  async scheduled(_event: unknown, env: BuildingLedgerEnv) {
    await runUpkeep(env, { liveCommit: import.meta.env.RELEASE_COMMIT ?? "" });
  },
};
