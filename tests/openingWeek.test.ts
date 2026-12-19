import { describe, expect, it } from "bun:test";

import { openingWeek } from "../src/lib/opening-week";

const open = [{ start: "10:00:00", end: "14:00:00" }, { start: "16:00:00", end: "20:00:00" }];
const hours = [0, 1, 2, 3, 4, 5, 6].map((dow) => ({ dow, closed: dow === 0, allDay: false, ranges: dow === 0 ? [] : open }));

describe("opening hours on the phone app's home", () => {
  it("lists Monday first, marks today and shows closed days as Cerrado", () => {
    const week = openingWeek(hours, [], "2026-12-19"); // a Saturday
    expect(week.map((d) => d.day)).toEqual(["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"]);
    expect(week.find((d) => d.today)?.day).toBe("Sábado");
    expect(week[0]?.text).toBe("10:00–14:00 · 16:00–20:00");
    expect(week[6]).toMatchObject({ closed: true, text: "Cerrado" });
  });

  it("a special date replaces that day's weekly hours", () => {
    const week = openingWeek(hours, [{ date: "2026-12-21", closed: false, ranges: [{ start: "09:00:00", end: "12:00:00" }] }, { date: "2026-12-22", closed: true, ranges: [] }], "2026-12-19");
    expect(week[0]?.text).toBe("09:00–12:00");
    expect(week[1]).toMatchObject({ closed: true, text: "Cerrado" });
  });
});
