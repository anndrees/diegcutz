import { beforeEach, describe, expect, test, vi } from "vitest";

const mocks = vi.hoisted(() => ({ operations: new Map<string, { handler: (ctx: any) => Promise<any> }>() }));
vi.mock("@tanstack/react-router", () => ({ createFileRoute: () => (options: unknown) => options }));
vi.mock("@/lib/api-route", () => ({
  apiHandlers: (...ops: any[]) => { ops.forEach((op) => mocks.operations.set(op.name, op)); return {}; },
  apiGet: (op: unknown) => op, apiPost: (op: unknown) => op,
  apiError: (status: number, message: string) => Object.assign(new Error(message), { status }),
}));
import "@/routes/api/public/giveaways";
import "@/routes/api/public/review-reports";

const giveaway = {
  id: "g1", title: "Corte gratis", description: null, requirements: null, prize: "Un corte",
  start_date: "2000-01-01T00:00:00+00:00", end_date: "2999-01-01T00:00:00+00:00",
  is_finished: false, has_winner: false, winner_username: null, instagram_url: null, participants: 4, joined: true,
  winner_id: "secret-user", excluded_user_ids: ["secret-user"],
};
const op = (name: string) => mocks.operations.get(name)!;
let from: ReturnType<typeof vi.fn>;
beforeEach(() => { from = vi.fn(() => { throw new Error("private table read"); }); });

describe("giveaways shown to the public", () => {
  test("come from the public lookup and never expose who entered or won", async () => {
    const rpc = vi.fn(async () => ({ data: [giveaway], error: null }));
    const out = await op("listGiveaways").handler({ supabase: { rpc, from }, userId: null });
    expect(rpc).toHaveBeenCalledWith("public_giveaways");
    expect(from).not.toHaveBeenCalled();
    expect(out.giveaways).toHaveLength(1);
    expect(out.giveaways[0]).toMatchObject({ id: "g1", participants: 4, state: "active", joined: false });
    expect(JSON.stringify(out)).not.toContain("secret-user");
  });
  test("a signed-in person sees their own entry", async () => {
    const rpc = vi.fn(async () => ({ data: [giveaway], error: null }));
    const out = await op("listGiveaways").handler({ supabase: { rpc, from }, userId: "me" });
    expect(out.giveaways[0].joined).toBe(true);
  });
  test("joining a giveaway that is not running is refused", async () => {
    const rpc = vi.fn(async () => ({ data: [{ ...giveaway, is_finished: true }], error: null }));
    await expect(op("joinGiveaway").handler({ supabase: { rpc, from }, userId: "me", input: { giveawayId: "g1" } })).rejects.toMatchObject({ status: 400 });
    expect(from).not.toHaveBeenCalled();
  });
});

describe("reporting a review", () => {
  test("reads the review through the public lookup, not the private table", async () => {
    const rpc = vi.fn(async () => ({ data: [], error: null }));
    await expect(op("reportReview").handler({ supabase: { rpc, from }, userId: "me", input: { reviewId: "r1" } })).rejects.toMatchObject({ status: 404 });
    expect(rpc).toHaveBeenCalledWith("public_review", { p_review_id: "r1" });
    expect(from).not.toHaveBeenCalled();
  });
});
