import { describe, it, expect, beforeAll } from "vitest";
import { initTestEnv } from "./setup";

beforeAll(() => {
  initTestEnv();
});

describe("settings", () => {
  it("returns default settings from DB", async () => {
    const { getSettings } = await import("@/lib/settings");
    const settings = await getSettings();

    expect(settings.business_name).toBe("My Business");
    expect(settings.min_guests).toBe(1);
    expect(settings.max_guests).toBe(20);
    expect(settings.slot_duration_minutes).toBe(60);
    expect(settings.slot_interval_minutes).toBe(30);
    expect(settings.require_approval).toBe(true);
    expect(settings.booking_types).toEqual(["standard"]);
    expect(settings.hours[1]).toEqual({ open: "09:00", close: "17:00" });
  });

  it("updates a setting", async () => {
    const { getSettings, updateSetting } = await import("@/lib/settings");

    await updateSetting("business_name", "Updated Biz");
    const settings = await getSettings();
    expect(settings.business_name).toBe("Updated Biz");

    await updateSetting("business_name", "My Business");
  });

  it("updates JSON settings (hours)", async () => {
    const { getSettings, updateSetting } = await import("@/lib/settings");

    const newHours = { "1": { open: "08:00", close: "20:00" } };
    await updateSetting("hours", JSON.stringify(newHours));

    const settings = await getSettings();
    expect(settings.hours[1]).toEqual({ open: "08:00", close: "20:00" });

    // Restore default hours
    await updateSetting(
      "hours",
      JSON.stringify({
        1: { open: "09:00", close: "17:00" },
        2: { open: "09:00", close: "17:00" },
        3: { open: "09:00", close: "17:00" },
        4: { open: "09:00", close: "17:00" },
        5: { open: "09:00", close: "17:00" },
      })
    );
  });
});
