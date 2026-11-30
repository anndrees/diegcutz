import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { successContentExitTarget, successExitTarget, successSlashExit } from "../src/lib/bookingSuccessExit";

test("celebration screen fades out instead of vanishing", () => {
  const full = successExitTarget(false);
  expect(full.opacity).toBe(0);
  expect(full.transition?.duration).toBeGreaterThan(0.3);
  // the content must be allowed to leave before the whole screen goes
  expect(full.transition?.delay).toBeGreaterThan(0);
});

test("check and texts lift away before the screen", () => {
  const content = successContentExitTarget(false);
  expect(content.opacity).toBe(0);
  expect(content.y).toBeLessThan(0);
  expect(content.transition?.duration).toBeLessThan(successExitTarget(false).transition?.duration ?? 0);
});

test("reduced motion still animates out, quickly and without movement", () => {
  const reduced = successExitTarget(true);
  expect(reduced.opacity).toBe(0);
  expect(reduced.transition?.duration).toBeGreaterThan(0);
  expect(reduced.transition?.duration).toBeLessThan(0.4);
  expect(reduced.scale).toBeUndefined();
  expect(successContentExitTarget(true).y).toBeUndefined();
});

test("the red slash sweeps back on the way out", () => {
  expect(successSlashExit.x).toBe("-70vw");
  expect(successSlashExit.transition.duration).toBeGreaterThan(0.3);
});

test("the overlay stays mounted long enough for the exit by living inside AnimatePresence", () => {
  const booking = readFileSync("src/pages/Booking.tsx", "utf8");
  expect(booking).toMatch(/<AnimatePresence[^>]*>\s*\{showSuccess && <BookingSuccessAnimation/);
});
