import { getDB } from "./env";
import type { BusinessSettings } from "./types";

export async function getSettings(): Promise<BusinessSettings> {
  const db = getDB();
  const rows = await db
    .prepare("SELECT key, value FROM settings")
    .all<{ key: string; value: string }>();

  const map = new Map(rows.results.map((r) => [r.key, r.value]));

  return {
    business_name: map.get("business_name") || "My Business",
    min_guests: parseInt(map.get("min_guests") || "1", 10),
    max_guests: parseInt(map.get("max_guests") || "20", 10),
    slot_duration_minutes: parseInt(map.get("slot_duration_minutes") || "60", 10),
    slot_interval_minutes: parseInt(map.get("slot_interval_minutes") || "30", 10),
    hours: JSON.parse(map.get("hours") || "{}"),
    booking_types: JSON.parse(map.get("booking_types") || '["standard"]'),
    require_approval: map.get("require_approval") !== "false",
  };
}

export async function updateSetting(key: string, value: string): Promise<void> {
  const db = getDB();
  await db
    .prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)")
    .bind(key, value)
    .run();
}
