import { getDB } from "./env";
import { getSettings } from "./settings";
import type { SlotGroup, CreateBookingData } from "./types";

function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

function fromMinutes(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export async function getAvailableSlots(date: string, guests: number): Promise<SlotGroup[]> {
  const settings = await getSettings();

  if (guests < settings.min_guests || guests > settings.max_guests) {
    return [];
  }

  const d = new Date(date + "T12:00:00");
  const dayOfWeek = d.getDay();
  const dayHours = settings.hours[dayOfWeek];

  if (!dayHours) return []; // Closed

  const slotDuration = settings.slot_duration_minutes;
  const interval = settings.slot_interval_minutes;

  // Build time windows (support lunch+dinner split)
  const windows: { label: string; open: number; close: number }[] = [];
  if (dayHours.dinnerOpen && dayHours.dinnerClose) {
    windows.push({ label: "morning", open: toMinutes(dayHours.open), close: toMinutes(dayHours.close) });
    windows.push({ label: "evening", open: toMinutes(dayHours.dinnerOpen), close: toMinutes(dayHours.dinnerClose) });
  } else {
    windows.push({ label: "available", open: toMinutes(dayHours.open), close: toMinutes(dayHours.close) });
  }

  // Get existing active bookings for this date
  const db = getDB();
  const existing = await db
    .prepare("SELECT start_time FROM bookings WHERE date = ? AND status != 'cancelled'")
    .bind(date)
    .all<{ start_time: string }>();

  const bookedStarts = new Set(existing.results.map((b) => toMinutes(b.start_time)));

  const groups: SlotGroup[] = [];
  for (const window of windows) {
    const slots: string[] = [];
    for (let startMin = window.open; startMin + slotDuration <= window.close; startMin += interval) {
      if (!bookedStarts.has(startMin)) {
        slots.push(fromMinutes(startMin));
      }
    }
    if (slots.length > 0) {
      groups.push({ label: window.label, slots });
    }
  }

  return groups;
}

export async function createBookingIfAvailable(data: CreateBookingData): Promise<number | null> {
  const db = getDB();

  // Check for conflict
  const conflict = await db
    .prepare("SELECT 1 FROM bookings WHERE date = ? AND start_time = ? AND status != 'cancelled'")
    .bind(data.date, data.start_time)
    .first();

  if (conflict) return null;

  const result = await db
    .prepare(
      `INSERT INTO bookings (date, start_time, duration, guests, booking_type, name, email, phone, notes, locale)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      data.date,
      data.start_time,
      data.duration,
      data.guests,
      data.booking_type,
      data.name,
      data.email,
      data.phone,
      data.notes || null,
      data.locale
    )
    .run();

  return result.meta.last_row_id ?? null;
}
