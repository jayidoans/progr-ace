// OpenNext creates this module during the build.
// eslint-disable-next-line @typescript-eslint/ban-ts-comment -- generated worker is absent before the OpenNext build
// @ts-ignore The generated worker is absent during Next.js compilation.
import handler from "./.open-next/worker.js";

import { dispatchPushBatch, type PushWorkerEnv } from "./src/features/push/dispatcher";
import { runStravaMaintenance, type StravaWorkerEnv } from "./src/features/strava/maintenance";

const worker = {
  fetch: handler.fetch,
  async scheduled(_controller: unknown, env: PushWorkerEnv & StravaWorkerEnv) {
    // Independent jobs: a failing push batch must not stop Strava retention.
    const results = await Promise.allSettled([dispatchPushBatch(env), runStravaMaintenance(env)]);
    const failed = results.find((result) => result.status === "rejected");
    if (failed?.status === "rejected") throw failed.reason;
  },
};

export default worker;
