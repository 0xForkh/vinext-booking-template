import { isAuthenticatedFromRequest } from "@/lib/auth";
import { getDB } from "@/lib/env";
import { sendBookingStatusEmail } from "@/lib/email";
import type { Booking } from "@/lib/types";

// GET /api/admin/bookings?date=...&status=...&upcoming=true
export async function GET(request: Request) {
  if (!isAuthenticatedFromRequest(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const date = url.searchParams.get("date");
  const status = url.searchParams.get("status") || "all";
  const upcoming = url.searchParams.get("upcoming");

  let query = "SELECT * FROM bookings WHERE 1=1";
  const params: string[] = [];

  if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    query += " AND date = ?";
    params.push(date);
  } else if (upcoming === "true") {
    const today = new Date().toISOString().split("T")[0];
    query += " AND date >= ?";
    params.push(today);
  }

  if (status !== "all") {
    query += " AND status = ?";
    params.push(status);
  }

  query += " ORDER BY date ASC, start_time ASC";

  const db = getDB();
  const stmt = db.prepare(query);
  const result = await (params.length > 0 ? stmt.bind(...params) : stmt).all<Booking>();

  return Response.json({ bookings: result.results });
}

// PATCH /api/admin/bookings — update booking status
export async function PATCH(request: Request) {
  if (!isAuthenticatedFromRequest(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { id, status } = body;

  if (!id || !["confirmed", "cancelled"].includes(status)) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  const db = getDB();

  // Fetch booking before updating
  const booking = await db
    .prepare("SELECT * FROM bookings WHERE id = ?")
    .bind(id)
    .first<Booking>();

  if (!booking) {
    return Response.json({ error: "Booking not found" }, { status: 404 });
  }

  await db
    .prepare("UPDATE bookings SET status = ?, updated_at = datetime('now') WHERE id = ?")
    .bind(status, id)
    .run();

  // Fire-and-forget status email to customer
  sendBookingStatusEmail(booking, status).catch(() => {});

  return Response.json({ ok: true });
}
