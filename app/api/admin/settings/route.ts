import { isAuthenticatedFromRequest } from "@/lib/auth";
import { getSettings, updateSetting } from "@/lib/settings";

// GET /api/admin/settings
export async function GET(request: Request) {
  if (!isAuthenticatedFromRequest(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const settings = await getSettings();
  return Response.json(settings);
}

// PUT /api/admin/settings
export async function PUT(request: Request) {
  if (!isAuthenticatedFromRequest(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();

  const settingKeys = [
    "business_name",
    "min_guests",
    "max_guests",
    "slot_duration_minutes",
    "slot_interval_minutes",
    "hours",
    "booking_types",
    "require_approval",
  ];

  for (const key of settingKeys) {
    if (key in body) {
      const value = typeof body[key] === "object" ? JSON.stringify(body[key]) : String(body[key]);
      await updateSetting(key, value);
    }
  }

  return Response.json({ ok: true });
}
