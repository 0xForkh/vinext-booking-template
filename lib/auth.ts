import { getEnv } from "./env";

const TOKEN_COOKIE = "admin_token";

function hashToken(password: string): string {
  let hash = 0;
  for (let i = 0; i < password.length; i++) {
    const char = password.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return "tok_" + Math.abs(hash).toString(36);
}

export function verifyPassword(password: string): boolean {
  return password === getEnv().ADMIN_PASSWORD;
}

export function makeAuthCookieHeader(): string {
  const env = getEnv();
  const token = hashToken(env.ADMIN_PASSWORD);
  return `${TOKEN_COOKIE}=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${60 * 60 * 24 * 7}`;
}

export function isAuthenticatedFromRequest(request: Request): boolean {
  const env = getEnv();
  const cookieHeader = request.headers.get("cookie") || "";
  const match = cookieHeader.match(new RegExp(`${TOKEN_COOKIE}=([^;]+)`));
  const token = match?.[1];
  return token === hashToken(env.ADMIN_PASSWORD);
}
