import { execSync } from "child_process";
import { resolve, join } from "path";
import { readFileSync } from "fs";

const ROOT = resolve(import.meta.dirname, "..");

/**
 * Start a wrangler dev instance and return the base URL.
 * Uses wrangler's unstable_dev API via the wrangler module.
 */
export async function startWorker() {
  const { unstable_dev } = await import("wrangler");
  const worker = await unstable_dev(join(ROOT, "worker/index.ts"), {
    config: join(ROOT, "wrangler.jsonc"),
    local: true,
    persist: false,
    experimental: { disableExperimentalWarning: true },
  });

  // Run schema migration on the local D1
  const schemaSQL = readFileSync(join(ROOT, "db/schema.sql"), "utf-8");
  // Execute via the worker's D1 binding
  await worker.fetch("http://localhost/__test__/migrate", {
    method: "POST",
    body: schemaSQL,
  }).catch(() => {
    // Migration endpoint doesn't exist — we'll use wrangler CLI instead
  });

  return worker;
}

/**
 * Run D1 migration using wrangler CLI (local mode).
 */
export function migrateLocal() {
  execSync(`npx wrangler d1 execute BOOKING_DB --local --file=db/schema.sql`, {
    cwd: ROOT,
    stdio: "pipe",
  });
}
