import handler from "vinext/server/app-router-entry";

export interface Env {
  ASSETS: Fetcher;
  BOOKING_DB: D1Database;
  BUSINESS_NAME: string;
  BUSINESS_EMAIL: string;
  BUSINESS_PHONE: string;
  BUSINESS_ADDRESS: string;
  BUSINESS_TIMEZONE: string;
  ADMIN_PASSWORD: string;
  SMTP_HOST: string;
  SMTP_PORT: string;
  SMTP_USER: string;
  SMTP_PASS: string;
  FROM_EMAIL: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    // Store env in a global so API routes can access D1 + config
    (globalThis as Record<string, unknown>).__env = env;
    return handler.fetch(request);
  },
};
