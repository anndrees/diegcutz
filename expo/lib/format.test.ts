import { expect, test } from "bun:test";

import { dateKey, longDate, price } from "./format";

test("dates read as the shop says them", () => {
  expect(longDate("2026-12-21")).toBe("lunes 21 de diciembre");
  expect(dateKey(2027, 0, 5)).toBe("2027-01-05");
});

test("prices show cents only when there are any", () => {
  expect(price(8)).toBe("8 €");
  expect(price(2.5)).toBe("2,50 €");
});
