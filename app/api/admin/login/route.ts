import { verifyPassword, makeAuthCookieHeader, isAuthenticatedFromRequest } from "@/lib/auth";

// POST /api/admin/login
export async function POST(request: Request) {
  const body = await request.json();
  const { password } = body;

  if (!password || !verifyPassword(password)) {
    return new Response(JSON.stringify({ ok: false, error: "Invalid password" }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Set-Cookie": makeAuthCookieHeader(),
    },
  });
}

// GET /api/admin/login — check auth status
export async function GET(request: Request) {
  const authed = isAuthenticatedFromRequest(request);
  return Response.json({ authenticated: authed });
}
