// Made-up people and records for the store screenshots. A link with `lovable-sample-data=1` turns the mode on and
// `lovable-sample-data=0` turns it off; it lives in memory only, so restarting the app turns it off. While on,
// reads show these records in place of the database and the signed-in account. Writes are never touched.
import type { GetLoyaltyOutput, GetMeOutput, GetProfileOutput, ListMyBookingsOutput, ListNotificationsOutput } from "@/lib/api.gen";

let on = false;
const listeners = new Set<() => void>();

export const sampleDataOn = () => on;
export function subscribeSampleData(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const day = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

export const sampleMe: GetMeOutput = { fullName: "Álex Romero", username: "alex.romero", restrictedUntil: null, membership: { name: "Premium", extrasDiscountPercent: 10 }, mustChangePassword: false, isAdmin: false };

const visit = (n: number, offset: number, time: string, services: string[], total: number, rating: number | null = null) => ({
  id: id(n),
  date: day(offset),
  time,
  services,
  total,
  canChange: offset > 2,
  serviceIds: [],
  rating,
  ratingComment: null,
});

const records = (): Record<string, unknown> => ({
  me: sampleMe,
  bookings: {
    upcoming: [visit(1, 6, "17:00", ["DEGRADADO", "BARBA"], 13)],
    past: [visit(2, -12, "11:00", ["DEGRADADO"], 8, 5), visit(3, -40, "18:00", ["PACK COMPLETO"], 12, 5), visit(4, -71, "10:00", ["DEGRADADO"], 8)],
  } satisfies ListMyBookingsOutput,
  profile: {
    fullName: sampleMe.fullName,
    username: sampleMe.username,
    contactMethod: "phone",
    contactValue: "+34 555 010 203",
    avatarUrl: null,
    membership: { name: "Premium", endDate: day(18), paused: false, freeServicesRemaining: 1, beardsRemaining: 2, benefits: ["2 cortes al mes", "Arreglo de barba incluido", "10% en extras"], surveyDue: false },
    achievements: [
      { id: id(11), name: "Primera visita", description: "Tu primer corte en DIEGCUTZ", icon: "scissors", awardedAt: new Date(Date.now() - 71 * 86400000).toISOString() },
      { id: id(12), name: "Cliente fiel", description: "Cinco visitas", icon: "crown", awardedAt: new Date(Date.now() - 12 * 86400000).toISOString() },
      { id: id(13), name: "Diez de diez", description: "Diez visitas", icon: "trophy", awardedAt: null },
    ],
  } satisfies GetProfileOutput,
  loyalty: { enabled: true, stamps: 7, totalVisits: 17, freeCuts: 1, qrToken: "muestra-diegcutz-0000-0000", freeCutServices: ["DEGRADADO"] } satisfies GetLoyaltyOutput,
  chat: { messages: [], unread: 0 },
  notifications: {
    items: [{ id: id(21), kind: "admin_broadcast", title: "Horario de Navidad", body: "El 24 y el 31 abrimos solo por la mañana.", createdAt: new Date(Date.now() - 86400000).toISOString() }],
    preferences: { bookingReminders: true, bookingConfirmations: true, chatMessages: true, giveaways: true, promotions: true },
  } satisfies ListNotificationsOutput,
});

const reviewers = ["marc.v", "dani_gp", "hugo.r", "ivan.s", "leo.m", "pau.c", "nico.b", "adri.t"];
const praise = ["El mejor degradado que me han hecho.", "Puntual, limpio y con buen ambiente.", "Salgo siempre como quiero.", null, "Muy recomendable.", null, "Trato de diez.", "Repetiré seguro."];

let wrapped = false;
/** Answers the app's reads with the sample records while the mode is on; everything else goes to the network. */
function wrapFetch() {
  if (wrapped) return;
  wrapped = true;
  // Bound, because a browser refuses its fetch when it is called off the window.
  const real = globalThis.fetch.bind(globalThis);
  globalThis.fetch = (async (...args: Parameters<typeof fetch>) => {
    const [input, init] = args;
    const url = typeof input === "string" ? input : "url" in input ? input.url : String(input);
    const method = (init?.method ?? "GET").toUpperCase();
    const path = on && method === "GET" ? /\/api\/public\/([^?]+)/.exec(url)?.[1] : undefined;
    if (!path) return real(...args);
    const sample = records()[path];
    if (sample) return new Response(JSON.stringify(sample), { status: 200, headers: { "Content-Type": "application/json" } });
    const response = await real(...args);
    // The home screen's reviews carry real customers' usernames, so they are replaced; the rest of it is public.
    if (path !== "home" || !response.ok) return response;
    const home = (await response.json()) as { reviews?: { items?: { username: string | null; comment: string | null }[] } };
    home.reviews?.items?.forEach((review, i) => {
      review.username = reviewers[i % reviewers.length] ?? "cliente";
      review.comment = praise[i % praise.length] ?? null;
    });
    return new Response(JSON.stringify(home), { status: 200, headers: { "Content-Type": "application/json" } });
  }) as typeof fetch;
}

export function setSampleData(next: boolean) {
  if (next) wrapFetch();
  if (on === next) return;
  on = next;
  listeners.forEach((listener) => listener());
}
