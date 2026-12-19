import { describe, expect, test } from "bun:test";
import { buildAvailability, couponDiscount, daySlots, isUpcomingBooking, lastBookableDate, priceSelection, shopNow } from "../src/lib/booking-rules";

const week = [0, 1, 2, 3, 4, 5, 6].map((d) => ({
  day_of_week: d,
  is_closed: d === 0,
  is_24h: false,
  time_ranges: [{ start: "10:00", end: "14:00" }, { start: "16:40", end: "19:00" }],
}));

describe("booking rules for the phone app", () => {
  test("one-hour slots must fit whole inside each range, so the last partial hour is excluded", () => {
    expect(daySlots(week[1])).toEqual([600, 660, 720, 780, 1000, 1060]);
  });

  test("the shop's clock is Monóvar time", () => {
    expect(shopNow(new Date("2026-12-18T23:30:00Z"))).toEqual({ date: "2026-12-19", minutes: 30 });
  });

  test("the next appointment excludes past and already-started slots, including today's", () => {
    const now = { date: "2026-12-19", minutes: 15 * 60 };
    const dates = [
      { booking_date: "2026-12-18", booking_time: "16:00:00" },
      { booking_date: "2026-12-19", booking_time: "10:00:00" },
      { booking_date: "2026-12-19", booking_time: "15:00:00" },
      { booking_date: "2026-12-19", booking_time: "15:01:00" },
      { booking_date: "2026-12-26", booking_time: "10:00:00" },
    ];
    expect(dates.filter((booking) => isUpcomingBooking(booking, now))).toEqual(dates.slice(3));
  });

  test("bookings are accepted up to two months ahead", () => {
    expect(lastBookableDate("2026-12-19")).toBe("2027-02-19");
    const days = buildAvailability({ hours: week, booked: [], now: { date: "2026-12-19", minutes: 0 }, sameDay: { enabled: false, fromHour: 13 } });
    expect(days.at(-1)?.date).toBe("2027-02-19");
  });

  test("a booking holds its hour, today needs 30 minutes of notice, and closed days offer nothing", () => {
    const days = buildAvailability({
      hours: week,
      booked: [{ booking_date: "2026-12-21", booking_time: "11:00:00" }],
      now: { date: "2026-12-19", minutes: 10 * 60 + 45 }, // Saturday 10:45
      sameDay: { enabled: false, fromHour: 13 },
    });
    const free = (date: string) => days.find((d) => d.date === date)?.slots.filter((s) => s.free).map((s) => s.time);
    expect(free("2026-12-19")).toEqual(["12:00", "13:00", "16:40", "17:40"]);
    expect(days.find((d) => d.date === "2026-12-20")?.state).toBe("closed"); // Sunday
    expect(free("2026-12-21")).toEqual(["10:00", "12:00", "13:00", "16:40", "17:40"]);
  });

  test("same-day booking closes from the configured hour", () => {
    const at = (minutes: number) =>
      buildAvailability({ hours: week, booked: [], now: { date: "2026-12-19", minutes }, sameDay: { enabled: true, fromHour: 13 } })[0]?.state;
    expect(at(12 * 60 + 59)).not.toBe("closed");
    expect(at(13 * 60)).toBe("closed");
  });

  const catalog = {
    services: [
      { id: "s1", name: "DEGRADADO", price: 12, service_type: "service", coming_soon: false, included_service_ids: null },
      { id: "s2", name: "BARBA", price: 5, service_type: "service", coming_soon: false, included_service_ids: null },
      { id: "s3", name: "TINTE", price: 20, service_type: "service", coming_soon: true, included_service_ids: null },
      { id: "p1", name: "PACK FRESH", price: 15, service_type: "pack", coming_soon: false, included_service_ids: ["s1"] },
    ],
    addons: [{ id: "a1", name: "CERA", price: 10, coming_soon: false }],
  };

  test("prices come from the catalog, with the membership discount on extras only", () => {
    const priced = priceSelection(catalog, { packId: "p1", serviceIds: ["s2"], addonIds: ["a1"] }, 20);
    expect(priced?.subtotal).toBe(28);
    expect(priced?.lines).toEqual(["PACK FRESH (15€)", "BARBA (5€)", "CERA (8€ — 20% dto. membresía)"]);
  });

  test("an empty selection, a coming-soon service or a service already in the pack cannot be booked", () => {
    expect(priceSelection(catalog, { packId: null, serviceIds: [], addonIds: ["a1"] })).toBeNull();
    expect(priceSelection(catalog, { packId: null, serviceIds: ["s3"], addonIds: [] })).toBeNull();
    expect(priceSelection(catalog, { packId: "p1", serviceIds: ["s1"], addonIds: [] })).toBeNull();
  });

  test("a coupon never discounts more than the subtotal", () => {
    expect(couponDiscount(30, { type: "percentage", value: 10 })).toBe(3);
    expect(couponDiscount(8, { type: "fixed", value: 10 })).toBe(8);
    expect(couponDiscount(8, null)).toBe(0);
  });
});

import { canChangeBooking, freeCutServiceIds, priceSelection as priceFor } from "../src/lib/booking-rules";

describe("changing an appointment", () => {
  const now = { date: "2026-12-19", minutes: 10 * 60 };
  test("allows a change with 48 hours' notice and refuses it one minute later", () => {
    expect(canChangeBooking({ booking_date: "2026-12-21", booking_time: "10:00:00" }, now)).toBe(true);
    expect(canChangeBooking({ booking_date: "2026-12-21", booking_time: "09:59:00" }, now)).toBe(false);
  });
});

describe("a loyalty free cut", () => {
  const service = (id: string, name: string, price: number) => ({ id, name, price, description: null, service_type: "service", coming_soon: false, included_service_ids: null, extras: [] });
  const catalog = {
    services: [service("a", "DEGRADADO", 8), service("b", "VACIAR O TEXTURIZADO", 2), service("c", "CEJAS", 3), { ...service("p", "PACK", 12), service_type: "pack" }],
    addons: [],
  };
  test("covers the fade and the texturising at 0€, always included, and charges the rest", () => {
    expect(freeCutServiceIds(catalog.services)).toEqual(["a", "b"]);
    const priced = priceFor(catalog, { packId: null, serviceIds: ["c"], addonIds: [] }, 0, true);
    expect(priced?.subtotal).toBe(3);
    expect(priced?.lines).toEqual(["DEGRADADO (GRATIS - Corte gratis)", "VACIAR O TEXTURIZADO (GRATIS - Corte gratis)", "CEJAS (3€)"]);
  });
  test("does not combine with a pack", () => {
    expect(priceFor(catalog, { packId: "p", serviceIds: [], addonIds: [] }, 0, true)).toBeNull();
  });
});
