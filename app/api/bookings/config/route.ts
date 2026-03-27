import { getSettings } from "@/lib/settings";

// GET /api/bookings/config — public config for the booking form
export async function GET() {
  const settings = await getSettings();
  return Response.json({
    minGuests: settings.min_guests,
    maxGuests: settings.max_guests,
    slotDuration: settings.slot_duration_minutes,
    hours: settings.hours,
    bookingTypes: settings.booking_types,
    requireApproval: settings.require_approval,
  });
}
