import { describe, expect, it } from "vitest";
import { buildAvailability, lastBookableDate } from "@/lib/booking-rules";
import { isHandedOver, LAST_BOOKING_DATE } from "@/lib/grade-one-transition";

const everyDay = [0, 1, 2, 3, 4, 5, 6].map(day_of_week => ({ day_of_week, is_closed: false, is_24h: false, time_ranges: [{ start: "10:00", end: "14:00" }] }));

describe("move to Grade One 2.0", () => {
  it("accepts bookings up to 3 January and no later", () => {
    expect(LAST_BOOKING_DATE).toBe("2027-01-03");
    expect(lastBookableDate("2026-12-29")).toBe("2027-01-03");
    const days = buildAvailability({ hours: everyDay, booked: [], now: { date: "2026-12-29", minutes: 0 }, sameDay: { enabled: false, fromHour: 0 } });
    expect(days.at(-1)?.date).toBe("2027-01-03");
    expect(days.some(d => d.date >= "2027-01-04")).toBe(false);
  });

  it("offers no day at all once the 4th has arrived", () => {
    const days = buildAvailability({ hours: everyDay, booked: [], now: { date: "2027-01-05", minutes: 0 }, sameDay: { enabled: false, fromHour: 0 } });
    expect(days).toEqual([]);
  });

  it("keeps the usual two-month window while it ends before the move", () => {
    expect(lastBookableDate("2026-10-01")).toBe("2026-12-01");
  });

  it("turns permanent on 4 January at 00:00 Spanish time", () => {
    expect(isHandedOver(Date.parse("2027-01-03T23:59:59+01:00"))).toBe(false);
    expect(isHandedOver(Date.parse("2027-01-04T00:00:00+01:00"))).toBe(true);
  });
});
