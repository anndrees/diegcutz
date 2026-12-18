import { describe, expect, it, vi } from "vitest";
const db = vi.hoisted(() => ({ maybeSingle: vi.fn(), eq: vi.fn(), select: vi.fn(), from: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: db.from } }));
import { assertAdmin, isAdminUser } from "@/lib/admin-caller.server";

describe("migrated privileged actions", () => {
  function roles(data: unknown) {
    db.from.mockReturnValue({ select: db.select });
    db.select.mockReturnValue({ eq: db.eq });
    db.eq.mockReturnValue({ eq: db.eq, maybeSingle: db.maybeSingle });
    db.maybeSingle.mockResolvedValue({ data });
  }
  it("refuses a signed-in caller without the admin role", async () => {
    roles(null);
    await expect(assertAdmin("customer-id")).rejects.toThrow("No tienes permiso");
    expect(db.eq).toHaveBeenCalledWith("user_id", "customer-id");
    expect(db.eq).toHaveBeenCalledWith("role", "admin");
  });
  it("allows a session user with the database admin role", async () => {
    roles({ role: "admin" });
    expect(await isAdminUser("admin-id")).toBe(true);
    await expect(assertAdmin("admin-id")).resolves.toBeUndefined();
  });
});
