import { getAvailableSlots, createBookingIfAvailable } from "@/lib/availability";
import { getSettings } from "@/lib/settings";
import { getDB } from "@/lib/env";
import { notifyAdminNewBooking, sendCustomerConfirmation } from "@/lib/email";
import type { Booking } from "@/lib/types";

// GET /api/bookings?date=YYYY-MM-DD&guests=N — public availability check
export async function GET(request: Request) {
  const url = new URL(request.url);
  const date = url.searchParams.get("date");
  const guests = parseInt(url.searchParams.get("guests") || "1", 10);

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return Response.json({ error: "Invalid date parameter" }, { status: 400 });
  }

  // Don't allow past dates
  const today = new Date().toISOString().split("T")[0];
  if (date < today) {
    return Response.json({ slots: [] });
  }

  const groups = await getAvailableSlots(date, guests);
  return Response.json({ groups, slots: groups.flatMap((g) => g.slots) });
}

// POST /api/bookings — create a new booking
export async function POST(request: Request) {
  const body = await request.json();
  const { date, start_time, guests, booking_type, name, email, phone, notes, locale } = body;

  // Basic validation
  if (!date || !start_time || !guests || !name || !email || !phone) {
    return Response.json({ error: "Missing required fields" }, { status: 400 });
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return Response.json({ error: "Invalid date format" }, { status: 400 });
  }
  if (!/^\d{2}:\d{2}$/.test(start_time)) {
    return Response.json({ error: "Invalid time format" }, { status: 400 });
  }

  const settings = await getSettings();
  const guestCount = parseInt(guests, 10);
  if (guestCount < settings.min_guests || guestCount > settings.max_guests) {
    return Response.json({ error: `Guests must be between ${settings.min_guests} and ${settings.max_guests}` }, { status: 400 });
  }

  // Don't allow past dates
  const today = new Date().toISOString().split("T")[0];
  if (date < today) {
    return Response.json({ error: "Cannot book in the past" }, { status: 400 });
  }

  const duration = settings.slot_duration_minutes;
  const bookingId = await createBookingIfAvailable({
    date,
    start_time,
    duration,
    guests: guestCount,
    booking_type: booking_type || "standard",
    name,
    email,
    phone,
    notes,
    locale: locale || "en",
  });

  if (bookingId === null) {
    return Response.json({ error: "Time slot no longer available" }, { status: 409 });
  }

  // Fetch the created booking for email
  const db = getDB();
  const booking = await db
    .prepare("SELECT * FROM bookings WHERE id = ?")
    .bind(bookingId)
    .first<Booking>();

  if (booking) {
    // Fire-and-forget email notifications
    notifyAdminNewBooking(booking).catch(() => {});
    sendCustomerConfirmation(booking).catch(() => {});
  }

  return Response.json({ id: bookingId, message: "Booking created successfully" }, { status: 201 });
}
