import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

const mocks = vi.hoisted(() => ({
  operations: new Map<string, { handler: (ctx: any) => Promise<any> }>(),
  closure: vi.fn(), availability: vi.fn(),
}));
vi.mock("@tanstack/react-router", () => ({ createFileRoute: () => (options: unknown) => options }));
vi.mock("@/lib/api-route", () => ({
  apiHandlers: (...ops: any[]) => { ops.forEach(op => mocks.operations.set(op.name, op)); return {}; },
  apiPatch: (op: unknown) => op, apiDelete: (op: unknown) => op,
  apiError: (status: number, message: string) => Object.assign(new Error(message), { status }),
}));
vi.mock("@/lib/phone-booking.server", () => ({ loadClosure: mocks.closure, loadAvailability: mocks.availability }));
import "@/routes/api/public/bookings.$id";
import { loadReviewAuthors } from "@/lib/review-authors.server";

function appointmentDb() {
  const row = { id: "booking", booking_date: "2099-01-01", booking_time: "10:00:00", services: [], total_price: 15, is_cancelled: false };
  const q: any = { select: vi.fn(() => q), eq: vi.fn(() => q), maybeSingle: vi.fn(async () => ({ data: row })), single: vi.fn(async () => ({ data: row })), update: vi.fn(() => q), then: (resolve: any) => resolve({ error: null }) };
  return { from: vi.fn(() => q), q };
}
function operation(name: string) {
  const op = mocks.operations.get(name);
  if (!op) throw new Error(`Missing operation ${name}`);
  return op;
}
beforeEach(() => { vi.clearAllMocks(); });
describe("customer changes during a closure", () => {
  it("refuses a move before checking slots or writing", async () => {
    const db = appointmentDb();
    mocks.closure.mockResolvedValue({ active: true, reason: "Cerrado por vacaciones" });
    await expect(operation("rescheduleBooking").handler({ supabase: db, userId: "customer", input: { id: "booking", date: "2099-01-02", time: "11:00" } })).rejects.toMatchObject({ status: 423, message: "Cerrado por vacaciones" });
    expect(db.q.update).not.toHaveBeenCalled();
    expect(mocks.availability).not.toHaveBeenCalled();
  });
  it("still allows a move to a free slot when open", async () => {
    const db = appointmentDb();
    mocks.closure.mockResolvedValue({ active: false, reason: "" });
    mocks.availability.mockResolvedValue([{ date: "2099-01-02", slots: [{ time: "11:00", free: true }] }]);
    await operation("rescheduleBooking").handler({ supabase: db, userId: "customer", input: { id: "booking", date: "2099-01-02", time: "11:00" } });
    expect(db.q.update).toHaveBeenCalledWith({ booking_date: "2099-01-02", booking_time: "11:00:00" });
  });
  it("does not block cancellation during closure", async () => {
    const db = appointmentDb();
    await expect(operation("cancelBooking").handler({ supabase: db, userId: "customer", input: { id: "booking" } })).resolves.toEqual({ cancelled: true });
    expect(mocks.closure).not.toHaveBeenCalled();
    expect(db.q.update).toHaveBeenCalled();
  });
});
describe("public review authors", () => {
  it("uses only the review-id / username lookup, not private profiles", async () => {
    const rpc = vi.fn(async () => ({ data: [{ review_id: "review", username: "andres", contact_value: "not-for-client" }], error: null }));
    const db = { rpc } as unknown as SupabaseClient<Database>;
    expect(await loadReviewAuthors(db, ["review"])).toEqual(new Map([["review", "andres"]]));
    expect(rpc).toHaveBeenCalledWith("review_author_names", { p_review_ids: ["review"] });
  });
  it("handles an empty review list without querying", async () => {
    const rpc = vi.fn();
    expect(await loadReviewAuthors({ rpc } as unknown as SupabaseClient<Database>, [])).toEqual(new Map());
    expect(rpc).not.toHaveBeenCalled();
  });
  it("does not turn lookup errors into anonymous authors", async () => {
    const rpc = vi.fn(async () => ({ data: null, error: new Error("lookup failed") }));
    await expect(loadReviewAuthors({ rpc } as unknown as SupabaseClient<Database>, ["review"])).rejects.toThrow("lookup failed");
  });
});
