import { LAST_BOOKING_DATE } from "./grade-one-transition";
// Booking rules shared by the phone app's operations: one-hour slots from the weekly hours, the two-month
// window, the same-day cutoff and the price of a selection. Pure, so the same rules can be tested.

export type TimeRange = { start: string; end: string };
export type DayHours = { day_of_week: number; is_closed: boolean; is_24h: boolean; time_ranges: TimeRange[] };
export type BookedSlot = { booking_date: string; booking_time: string };
export type DayState = "open" | "few" | "full" | "closed";
export type DayAvailability = { date: string; state: DayState; slots: { time: string; free: boolean }[] };

export const toMinutes = (hhmm: string): number => {
  const [h, m] = hhmm.split(":").map((n) => parseInt(n, 10));
  return (h || 0) * 60 + (m || 0);
};

export const toTime = (minutes: number): string =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/** The shop's clock: bookings are judged in Monóvar's time, wherever the server runs. */
export function shopNow(now: Date = new Date()): { date: string; minutes: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Madrid",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  return { date: `${get("year")}-${get("month")}-${get("day")}`, minutes: Number(get("hour")) * 60 + Number(get("minute")) };
}

export function isUpcomingBooking(booking: BookedSlot, now: { date: string; minutes: number }): boolean {
  return booking.booking_date > now.date ||
    (booking.booking_date === now.date && toMinutes(booking.booking_time) > now.minutes);
}

/** Hours from the shop's clock until a booking starts; negative once it has started. */
export function hoursUntilBooking(booking: BookedSlot, now: { date: string; minutes: number }): number {
  const days = Math.round((Date.parse(`${booking.booking_date}T00:00:00Z`) - Date.parse(`${now.date}T00:00:00Z`)) / 86400000);
  return (days * 1440 + toMinutes(booking.booking_time) - now.minutes) / 60;
}

/** Customers cancel or move an appointment with at least 48 hours' notice. */
export const CHANGE_NOTICE_HOURS = 48;
export const canChangeBooking = (booking: BookedSlot, now: { date: string; minutes: number }): boolean =>
  hoursUntilBooking(booking, now) >= CHANGE_NOTICE_HOURS;

const fromKey = (key: string) => new Date(`${key}T00:00:00Z`);
const toKey = (date: Date) => date.toISOString().slice(0, 10);

export function addDays(key: string, days: number): string {
  const date = fromKey(key);
  date.setUTCDate(date.getUTCDate() + days);
  return toKey(date);
}

/** Bookings are accepted up to two months ahead, and never past the last day before the move to Grade One. */
export function lastBookableDate(today: string): string {
  const date = fromKey(today);
  date.setUTCMonth(date.getUTCMonth() + 2);
  const limit = toKey(date);
  return limit > LAST_BOOKING_DATE ? LAST_BOOKING_DATE : limit;
}

/** Every one-hour slot of a day, as minutes from midnight; a slot must fit whole inside its range. */
export function daySlots(hours: DayHours | undefined): number[] {
  if (!hours || hours.is_closed) return [];
  const slots = new Set<number>();
  if (hours.is_24h) {
    for (let h = 0; h < 23; h++) slots.add(h * 60);
  } else {
    for (const range of hours.time_ranges) {
      const end = toMinutes(range.end);
      for (let s = toMinutes(range.start); s + 60 <= end; s += 60) slots.add(s);
    }
  }
  return [...slots].sort((a, b) => a - b);
}

export function buildAvailability(options: {
  hours: DayHours[];
  booked: BookedSlot[];
  now: { date: string; minutes: number };
  sameDay: { enabled: boolean; fromHour: number };
}): DayAvailability[] {
  const { hours, booked, now, sameDay } = options;
  const bookedByDate = new Map<string, number[]>();
  for (const slot of booked) {
    const list = bookedByDate.get(slot.booking_date) ?? [];
    list.push(toMinutes(slot.booking_time));
    bookedByDate.set(slot.booking_date, list);
  }
  const last = lastBookableDate(now.date);
  const days: DayAvailability[] = [];
  for (let date = now.date; date <= last; date = addDays(date, 1)) {
    const isToday = date === now.date;
    const all = daySlots(hours.find((h) => h.day_of_week === fromKey(date).getUTCDay()));
    const sameDayBlocked = isToday && sameDay.enabled && Math.floor(now.minutes / 60) >= sameDay.fromHour;
    if (all.length === 0 || sameDayBlocked) {
      days.push({ date, state: "closed", slots: [] });
      continue;
    }
    const taken = bookedByDate.get(date) ?? [];
    const slots = all.map((s) => ({
      time: toTime(s),
      // Each booking holds an hour; today needs half an hour of notice.
      free: !taken.some((b) => Math.abs(s - b) < 60) && (!isToday || s - now.minutes >= 30),
    }));
    const free = slots.filter((s) => s.free).length;
    days.push({ date, state: free === 0 ? "full" : free <= 2 ? "few" : "open", slots });
  }
  return days;
}

export type CatalogService = {
  id: string;
  name: string;
  price: number;
  service_type: string;
  coming_soon: boolean;
  included_service_ids: string[] | null;
};
export type CatalogAddon = { id: string; name: string; price: number; coming_soon: boolean };
export type Selection = { packId: string | null; serviceIds: string[]; addonIds: string[] };
export type PricedSelection = {
  items: { label: string; price: number }[];
  /** The lines stored on the booking, in the website's wording. */
  lines: string[];
  serviceIds: string[];
  subtotal: number;
};

const round2 = (value: number) => Math.round(value * 100) / 100;

/** Prices a selection from the catalog, never from the caller; returns null when the selection is not bookable. */
export function priceSelection(
  catalog: { services: CatalogService[]; addons: CatalogAddon[] },
  selection: Selection,
  addonDiscountPercent = 0,
  freeCut = false,
): PricedSelection | null {
  const items: PricedSelection["items"] = [];
  const lines: string[] = [];
  const ids: string[] = [];
  let included: string[] = [];
  // A loyalty free cut: the cut's own services cost nothing and are always part of it; packs are not offered.
  if (freeCut && selection.packId) return null;
  const freeIds = freeCut ? freeCutServiceIds(catalog.services) : [];
  if (freeCut && freeIds.length === 0) return null;
  if (selection.packId) {
    const pack = catalog.services.find((s) => s.id === selection.packId && s.service_type === "pack");
    if (!pack || pack.coming_soon) return null;
    included = pack.included_service_ids ?? [];
    items.push({ label: pack.name, price: pack.price });
    lines.push(`${pack.name} (${pack.price}€)`);
    ids.push(pack.id);
  }
  for (const id of new Set([...freeIds, ...selection.serviceIds])) {
    const service = catalog.services.find((s) => s.id === id && s.service_type === "service");
    if (!service || service.coming_soon || included.includes(id)) return null;
    const free = freeIds.includes(id);
    items.push({ label: service.name, price: free ? 0 : service.price });
    lines.push(free ? `${service.name} (GRATIS - Corte gratis)` : `${service.name} (${service.price}€)`);
    ids.push(id);
  }
  if (items.length === 0) return null;
  for (const id of new Set(selection.addonIds)) {
    const addon = catalog.addons.find((a) => a.id === id);
    if (!addon || addon.coming_soon) return null;
    const price = addonDiscountPercent > 0 ? round2(addon.price * (1 - addonDiscountPercent / 100)) : addon.price;
    items.push({ label: addon.name, price });
    lines.push(
      addonDiscountPercent > 0
        ? `${addon.name} (${price}€ — ${addonDiscountPercent}% dto. membresía)`
        : `${addon.name} (${addon.price}€)`,
    );
    ids.push(id);
  }
  return { items, lines, serviceIds: ids, subtotal: round2(items.reduce((sum, item) => sum + item.price, 0)) };
}

/** The services a free cut covers: the fade and the thinning or texturising that go with it. */
export function freeCutServiceIds(services: CatalogService[]): string[] {
  return services
    .filter((s) => s.service_type === "service" && !s.coming_soon && /DEGRADADO|VACIAR|TEXTURIZADO/.test(s.name))
    .map((s) => s.id);
}

export function couponDiscount(subtotal: number, coupon: { type: string; value: number } | null): number {
  if (!coupon) return 0;
  return coupon.type === "percentage" ? round2((subtotal * coupon.value) / 100) : Math.min(coupon.value, subtotal);
}
