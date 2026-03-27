import { describe, it, expect, beforeAll, beforeEach } from "vitest";
import { initTestEnv } from "./setup";

let testCtx: ReturnType<typeof initTestEnv>;

beforeAll(() => {
  testCtx = initTestEnv();
});

beforeEach(() => {
  testCtx.sqliteDb.prepare("DELETE FROM bookings").run();
});

describe("availability", () => {
  it("returns slots for a weekday within business hours", async () => {
    const { getAvailableSlots } = await import("@/lib/availability");
    // 2026-04-01 = Wednesday (day 3), hours 09:00-17:00, 60min slots, 30min interval
    const groups = await getAvailableSlots("2026-04-01", 2);

    expect(groups).toHaveLength(1);
    expect(groups[0].label).toBe("available");
    expect(groups[0].slots).toContain("09:00");
    expect(groups[0].slots).toContain("16:00");
    expect(groups[0].slots).not.toContain("17:00");
    expect(groups[0].slots.length).toBe(15);
  });

  it("returns empty for a closed day (Sunday)", async () => {
    const { getAvailableSlots } = await import("@/lib/availability");
    // 2026-04-05 = Sunday (day 0), not in hours config
    const groups = await getAvailableSlots("2026-04-05", 2);
    expect(groups).toHaveLength(0);
  });

  it("returns empty for out-of-range guest count", async () => {
    const { getAvailableSlots } = await import("@/lib/availability");
    const groups = await getAvailableSlots("2026-04-01", 999);
    expect(groups).toHaveLength(0);
  });

  it("excludes booked slots", async () => {
    testCtx.sqliteDb
      .prepare(
        "INSERT INTO bookings (date, start_time, duration, guests, name, email, phone, locale) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
      )
      .run("2026-04-01", "10:00", 60, 4, "Alice", "alice@test.com", "+123", "en");

    const { getAvailableSlots } = await import("@/lib/availability");
    const groups = await getAvailableSlots("2026-04-01", 2);
    const slots = groups.flatMap((g) => g.slots);

    expect(slots).not.toContain("10:00");
    expect(slots).toContain("09:00");
    expect(slots).toContain("10:30");
    expect(slots.length).toBe(14);
  });

  it("does not exclude cancelled bookings from slots", async () => {
    testCtx.sqliteDb
      .prepare(
        "INSERT INTO bookings (date, start_time, duration, guests, name, email, phone, locale, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
      )
      .run("2026-04-01", "10:00", 60, 4, "Alice", "alice@test.com", "+123", "en", "cancelled");

    const { getAvailableSlots } = await import("@/lib/availability");
    const groups = await getAvailableSlots("2026-04-01", 2);
    const slots = groups.flatMap((g) => g.slots);

    expect(slots).toContain("10:00");
    expect(slots.length).toBe(15);
  });
});

describe("createBookingIfAvailable", () => {
  it("creates a booking and returns the ID", async () => {
    const { createBookingIfAvailable } = await import("@/lib/availability");
    const id = await createBookingIfAvailable({
      date: "2026-04-01",
      start_time: "10:00",
      duration: 60,
      guests: 4,
      booking_type: "standard",
      name: "Alice",
      email: "alice@test.com",
      phone: "+1234567890",
      locale: "en",
    });

    expect(id).toBeTypeOf("number");
    expect(id).toBeGreaterThan(0);

    const row = testCtx.sqliteDb.prepare("SELECT * FROM bookings WHERE id = ?").get(id) as Record<string, unknown>;
    expect(row).toBeTruthy();
    expect(row.name).toBe("Alice");
    expect(row.status).toBe("pending");
  });

  it("returns null on conflict", async () => {
    const { createBookingIfAvailable } = await import("@/lib/availability");
    const data = {
      date: "2026-04-01",
      start_time: "10:00",
      duration: 60,
      guests: 4,
      booking_type: "standard",
      name: "Alice",
      email: "alice@test.com",
      phone: "+123",
      locale: "en",
    };

    const id1 = await createBookingIfAvailable(data);
    expect(id1).toBeTypeOf("number");

    const id2 = await createBookingIfAvailable({ ...data, name: "Bob" });
    expect(id2).toBeNull();
  });
});
