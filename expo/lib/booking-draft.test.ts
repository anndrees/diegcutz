import { describe, expect, test } from "bun:test";
import { getDraft, reconcileDraftAvailability, setDraft } from "./booking-draft";

describe("availability refresh reconciles the latest booking draft", () => {
  test("drops an hour taken after the customer picked it, keeping the selected day", () => {
    setDraft({ date: null, time: null });
    // The refresh was created before the customer selected this hour.
    const refresh = () => reconcileDraftAvailability([
      { date: "2026-12-21", slots: [{ time: "10:00", free: false }] },
    ]);
    setDraft({ date: "2026-12-21", time: "10:00" });
    refresh();
    expect(getDraft()).toMatchObject({ date: "2026-12-21", time: null });
  });

  test("keeps a free selection and drops a selection on a day no longer available", () => {
    setDraft({ date: "2026-12-21", time: "11:00" });
    reconcileDraftAvailability([{ date: "2026-12-21", slots: [{ time: "11:00", free: true }] }]);
    expect(getDraft().time).toBe("11:00");
    reconcileDraftAvailability([]);
    expect(getDraft().time).toBeNull();
  });
});