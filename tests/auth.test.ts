import { describe, it, expect, beforeAll } from "vitest";
import { initTestEnv } from "./setup";

beforeAll(() => {
  initTestEnv();
});

describe("auth", () => {
  it("verifies correct password", async () => {
    const { verifyPassword } = await import("@/lib/auth");
    expect(verifyPassword("testpass")).toBe(true);
  });

  it("rejects wrong password", async () => {
    const { verifyPassword } = await import("@/lib/auth");
    expect(verifyPassword("wrong")).toBe(false);
    expect(verifyPassword("")).toBe(false);
  });

  it("generates a Set-Cookie header", async () => {
    const { makeAuthCookieHeader } = await import("@/lib/auth");
    const header = makeAuthCookieHeader();

    expect(header).toContain("admin_token=");
    expect(header).toContain("HttpOnly");
    expect(header).toContain("Secure");
    expect(header).toContain("SameSite=Lax");
    expect(header).toContain("Max-Age=604800");
  });

  it("authenticates from request with valid cookie", async () => {
    const { makeAuthCookieHeader, isAuthenticatedFromRequest } = await import("@/lib/auth");
    const cookie = makeAuthCookieHeader();
    const tokenPart = cookie.split(";")[0];

    const request = new Request("http://localhost/test", {
      headers: { cookie: tokenPart },
    });

    expect(isAuthenticatedFromRequest(request)).toBe(true);
  });

  it("rejects request without cookie", async () => {
    const { isAuthenticatedFromRequest } = await import("@/lib/auth");
    const request = new Request("http://localhost/test");
    expect(isAuthenticatedFromRequest(request)).toBe(false);
  });

  it("rejects request with wrong cookie", async () => {
    const { isAuthenticatedFromRequest } = await import("@/lib/auth");
    const request = new Request("http://localhost/test", {
      headers: { cookie: "admin_token=bad_value" },
    });
    expect(isAuthenticatedFromRequest(request)).toBe(false);
  });
});
