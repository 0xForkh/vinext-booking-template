import type { Env } from "../worker/index";

export function getEnv(): Env {
  return (globalThis as Record<string, unknown>).__env as Env;
}

export function getDB(): D1Database {
  return getEnv().BOOKING_DB;
}
