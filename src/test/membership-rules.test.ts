import { describe, expect, test } from "vitest";

import { addDays, beardAllowance, eligibleParticipants, membershipPeriod, renewedPeriod, resumedEnd } from "@/lib/membership-rules";

describe("club membership periods", () => {
  test("a membership lasts 30 days from its start", () => {
    expect(membershipPeriod("2026-12-19")).toEqual({ start: "2026-12-19", end: "2027-01-18" });
  });
  test("a renewal starts on the day the current period ends", () => {
    expect(renewedPeriod("2027-01-18")).toEqual({ start: "2027-01-18", end: "2027-02-17" });
  });
  test("resuming gives back the paused days", () => {
    const pausedAt = new Date("2026-12-01T10:00:00Z");
    expect(resumedEnd("2026-12-20", pausedAt, new Date("2026-12-08T09:00:00Z"))).toEqual({ end: "2026-12-27", days: 7 });
    expect(resumedEnd("2026-12-20", null, new Date("2026-12-08T09:00:00Z"))).toEqual({ end: "2026-12-20", days: 0 });
  });
  test("unlimited beards are stored as 999", () => {
    expect(beardAllowance(-1)).toBe(999);
    expect(beardAllowance(2)).toBe(2);
  });
  test("day arithmetic crosses months and leap days", () => {
    expect(addDays("2028-02-28", 2)).toBe("2028-03-01");
  });
});

describe("giveaway winner", () => {
  test("excluded people cannot win", () => {
    const joined = [{ user_id: "a" }, { user_id: "b" }, { user_id: "c" }];
    expect(eligibleParticipants(joined, ["b"]).map((p) => p.user_id)).toEqual(["a", "c"]);
    expect(eligibleParticipants(joined, ["a", "b", "c"])).toEqual([]);
  });
});

import { normalizeContact, signInChangeFor } from "@/lib/contact-change";
import { surveyDue } from "@/lib/membership-rules";

describe("changing the phone or email keeps the sign-in working", () => {
  test("phones are stored without spaces and with Spain's prefix", () => {
    expect(normalizeContact({ method: "phone", value: "600 11 22 33" })).toEqual({ method: "phone", value: "+34600112233" });
    expect(normalizeContact({ method: "phone", value: "+44 7700 900123" }).value).toBe("+447700900123");
    expect(normalizeContact({ method: "email", value: " Ana@Mail.COM " }).value).toBe("ana@mail.com");
  });
  test("a phone account moves its sign-in phone", () => {
    expect(signInChangeFor({ phone: "34600000000", email: null, providers: ["phone"] }, { method: "phone", value: "+34611111111" })).toEqual({ phone: "+34611111111" });
  });
  test("an account on a placeholder mail moves the placeholder too", () => {
    expect(
      signInChangeFor({ phone: null, email: "34600000000@phone.diegcutz.local", providers: ["email"] }, { method: "phone", value: "+34611111111" }),
    ).toEqual({ phone: "+34611111111", email: "34611111111@phone.diegcutz.local" });
  });
  test("an email account that switches to a phone gains the phone and keeps its mail", () => {
    expect(signInChangeFor({ phone: null, email: "ana@mail.com", providers: ["email"] }, { method: "phone", value: "+34611111111" })).toEqual({ phone: "+34611111111" });
  });
  test("a new email becomes the sign-in email", () => {
    expect(signInChangeFor({ phone: "34600000000", email: null, providers: ["phone"] }, { method: "email", value: "ana@mail.com" })).toEqual({ email: "ana@mail.com" });
  });
  test("a Google account cannot swap its email here, but can set a phone", () => {
    const google = { phone: null, email: "ana@gmail.com", providers: ["google"] };
    expect(signInChangeFor(google, { method: "email", value: "otra@mail.com" })).toHaveProperty("refused");
    expect(signInChangeFor(google, { method: "phone", value: "+34611111111" })).toEqual({ phone: "+34611111111" });
  });
});

describe("plan survey", () => {
  const now = new Date("2026-12-19T12:00:00Z");
  test("first asked after 30 days as a member", () => {
    expect(surveyDue("2026-12-01", null, now)).toBe(false);
    expect(surveyDue("2026-11-10", null, now)).toBe(true);
  });
  test("asked again 90 days after the last answer", () => {
    expect(surveyDue("2026-01-01", "2026-11-01T00:00:00Z", now)).toBe(false);
    expect(surveyDue("2026-01-01", "2026-09-01T00:00:00Z", now)).toBe(true);
  });
});

import { summariseBookings } from "@/lib/shop-stats";

describe("month figures", () => {
  test("cancelled appointments add no income and are counted apart", () => {
    const summary = summariseBookings([
      { booking_date: "2026-12-14", services: ["DEGRADADO", "BARBA"], total_price: 18, is_cancelled: false },
      { booking_date: "2026-12-15", services: ["DEGRADADO"], total_price: "12", is_cancelled: false },
      { booking_date: "2026-12-15", services: ["DEGRADADO"], total_price: 12, is_cancelled: true },
    ]);
    expect(summary.figures).toEqual({ bookings: 2, cancelled: 1, revenue: 30, averageTicket: 15 });
    expect(summary.topServices[0]).toEqual({ name: "DEGRADADO", count: 2 });
    // 14 Dec 2026 is a Monday, 15 Dec a Tuesday.
    expect(summary.byWeekday).toEqual([1, 1, 0, 0, 0, 0, 0]);
  });
});
