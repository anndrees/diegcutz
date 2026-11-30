"""Run with python3 tests/bookingSuccessAnimation.browser.py against the running preview."""
import asyncio
import subprocess
import tempfile
from pathlib import Path

from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[1]


async def main():
    # Exercise the actual success rendering branch, without creating a customer booking.
    booking = (ROOT / "src/pages/Booking.tsx").read_text()
    branch = next(line for line in booking.splitlines() if "if (confirmedBooking) return" in line)
    expression = branch.split("return ", 1)[1].rstrip().removesuffix(";")
    with tempfile.TemporaryDirectory(prefix="booking-scissors-", dir="/tmp") as directory:
        work = Path(directory)
        entry = work / "entry.tsx"
        entry.write_text('''
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { AnimatePresence } from "framer-motion";
import { BookingSuccessAnimation } from "''' + str(ROOT) + '''/src/components/booking/BookingSuccessAnimation";
import { BookingConfirmation } from "''' + str(ROOT) + '''/src/components/booking/BookingConfirmation";
function CustomerPage({children}) { return <main>{children}<footer style={{height:3000}}>Footer</footer></main>; }
function App() {
  const [showSuccess, setShowSuccess] = useState(true);
  const confirmedBooking = {id:"animation-test", booking_date:"2026-12-04", booking_time:"18:30", services:["Corte"]};
  const navigate = () => {};
  return ''' + expression + ''';
}
const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
''')
        bundle = work / "bundle.js"
        subprocess.run(["bun", "build", str(entry), "--target", "browser", "--outfile", str(bundle)], cwd=ROOT, check=True, capture_output=True)
        async with async_playwright() as playwright:
            browser = await playwright.chromium.launch(headless=True)
            for viewport in [{"width":1858,"height":1246}, {"width":393,"height":852}]:
                page = await browser.new_page(viewport=viewport, reduced_motion="no-preference")
                await page.goto("http://localhost:8080", wait_until="domcontentloaded")
                await page.set_content('<div id="root"></div>')
                await page.add_script_tag(path=str(bundle))
                await page.wait_for_timeout(650)
                scissors = page.locator("svg > g").first
                check = page.locator('svg > path[d="M58 104 L88 134 L144 74"]')
                assert float(await scissors.evaluate("e => getComputedStyle(e).opacity")) > 0.8, "Scissors must appear first"
                assert float(await check.evaluate("e => getComputedStyle(e).opacity")) < 0.1, "Check must not appear immediately"
                await page.wait_for_timeout(2300)
                assert float(await scissors.evaluate("e => getComputedStyle(e).opacity")) < 0.1
                assert float(await check.evaluate("e => getComputedStyle(e).opacity")) > 0.9
                await page.evaluate("window.scrollTo({top:1800, behavior:'instant'})")
                assert await page.evaluate("window.scrollY") > 1000, "Start with the booking's previous low scroll position"
                await page.wait_for_timeout(1900)
                assert await page.get_by_role("status").count() == 0, "Celebration must finish exiting"
                assert await page.evaluate("window.scrollY") == 0, "Confirmation must be revealed at the very top"
                assert await page.get_by_role("heading", name="Nos vemos pronto.").is_visible()
                print(f"PASS {viewport['width']}: scissors → check → confirmation at scroll 0")
                await page.close()
            await browser.close()


asyncio.run(main())