import { WORDMARK_RED } from "./wordmark-paths";

/** One loop: DIEGCUTZ. appears, melts into drips, the red dot lands as the pink "2.0", and the ink rises to fill the Grade One logo. */
const LOOP = 13200;
const MELT = 2300;
const DRAIN = [2900, 4200] as const;
const RED_DROP = [3000, 4100] as const;
const RISE = [4700, 7100] as const;
const FADE = [12000, 12700] as const;
const PINK = "#d80373";
const NS = "http://www.w3.org/2000/svg";

const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ramp = (t: number, from: number, to: number) => clamp((t - from) / (to - from));
const inOut = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const out = (p: number) => 1 - Math.pow(1 - p, 3);
const hex = (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mix = (a: string, b: string, e: number) => {
  const x = hex(a), y = hex(b);
  return `rgb(${x.map((v, i) => Math.round(v + ((y[i] ?? v) - v) * e)).join(",")})`;
};
/** Small repeatable pseudo-random so every loop and every visit drips the same way. */
const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

type Drip = { line: SVGLineElement; head: SVGCircleElement; x: number; base: number; floor: number; width: number; start: number; time: number };

function makeDrip(group: SVGGElement, x: number, base: number, floor: number, width: number, start: number, time: number): Drip {
  const line = document.createElementNS(NS, "line"), head = document.createElementNS(NS, "circle");
  line.setAttribute("stroke-linecap", "round"); line.setAttribute("stroke", "currentColor"); head.setAttribute("fill", "currentColor");
  group.append(line, head);
  return { line, head, x, base, floor, width, start, time };
}

/** A drip stretches down from the lettering, then its tail lets go and the drop falls to the floor. */
function moveDrip(d: Drip, t: number) {
  const q = clamp((t - d.start) / d.time);
  const live = q > 0 && q < 1;
  d.line.style.opacity = d.head.style.opacity = live ? "1" : "0";
  if (!live) return;
  const fall = d.floor - d.base, tip = d.base + fall * Math.pow(q, 2.2), top = d.base + fall * Math.pow(clamp((q - 0.4) / 0.6), 1.6);
  d.line.setAttribute("x1", String(d.x)); d.line.setAttribute("x2", String(d.x));
  d.line.setAttribute("y1", top.toFixed(1)); d.line.setAttribute("y2", tip.toFixed(1));
  d.line.setAttribute("stroke-width", (d.width * (1 - 0.35 * q)).toFixed(1));
  d.head.setAttribute("cx", String(d.x)); d.head.setAttribute("cy", tip.toFixed(1));
  d.head.setAttribute("r", (d.width * 0.85 * (1 - 0.25 * q)).toFixed(1));
}

export function startLogoDrip(svg: SVGSVGElement): () => void {
  const one = <T extends SVGElement>(name: string) => svg.querySelector<T>(`[data-part="${name}"]`);
  const all = one<SVGGElement>("all"), lines = one<SVGGElement>("lines"), ink = one<SVGGElement>("ink"), red = one<SVGGElement>("red");
  const word = one<SVGPathElement>("word"), dot = one<SVGPathElement>("dot"), drips = one<SVGGElement>("drips"), redDrips = one<SVGGElement>("red-drips");
  const pool = one<SVGEllipseElement>("pool"), drain = one<SVGRectElement>("drain"), rise = one<SVGPathElement>("rise"), splat = one<SVGCircleElement>("splat");
  const target = one<SVGGElement>("target"), pinkTarget = one<SVGGElement>("target-pink"), tag = one<SVGPathElement>("fill-tag"), pinkFill = one<SVGPathElement>("fill-pink"), inkFill = one<SVGPathElement>("fill-ink");
  const blurs = Array.from(svg.querySelectorAll<SVGFEGaussianBlurElement>("feGaussianBlur"));
  const sources = Array.from(svg.querySelectorAll<SVGPathElement>("[data-source]"));
  if (!all || !lines || !ink || !red || !word || !dot || !drips || !redDrips || !pool || !drain || !rise || !splat || !target || !pinkTarget || !tag || !pinkFill || !inkFill) return () => {};

  const wordBox = word.getBBox(), dotBox = dot.getBBox(), tagBox = tag.getBBox(), pinkBox = pinkFill.getBBox(), inkBox = inkFill.getBBox();
  const baseline = wordBox.y + wordBox.height, floor = Math.min(770, tagBox.y + tagBox.height + 14);
  const random = seeded(7);
  const list: Drip[] = [];
  let previous: DOMRect | undefined;
  for (const el of sources) {
    if (el.dataset["source"] !== "ink") continue;
    const box = el.getBBox();
    // A counter (the hole of the D) sits inside the letter before it and drips from nowhere.
    if (previous && box.x > previous.x && box.x + box.width < previous.x + previous.width) continue;
    previous = box;
    const spots = box.width < 22 ? [0.5] : [0.26, 0.74];
    for (const spot of spots) {
      const x = box.x + box.width * spot, first = MELT + 200 + random() * 900;
      list.push(makeDrip(drips, x, baseline - 4, floor, 9 + random() * 7, first, 1050 + random() * 400));
      list.push(makeDrip(drips, x + (random() - 0.5) * 10, baseline - 4, floor, 6 + random() * 5, first + 500 + random() * 300, 950 + random() * 300));
      list.push(makeDrip(drips, x + (random() - 0.5) * 14, baseline - 4, floor, 5 + random() * 4, first + 1000 + random() * 350, 900 + random() * 250));
    }
  }
  const landX = Math.max(pinkBox.x + 12, Math.min(pinkBox.x + pinkBox.width - 12, dotBox.x + dotBox.width / 2)), landY = pinkBox.y + pinkBox.height / 2;
  const redDrip = makeDrip(redDrips, dotBox.x + dotBox.width / 2, baseline - 4, landY, 12, RED_DROP[0], RED_DROP[1] - RED_DROP[0]);
  const splatRadius = 12 + Math.max(...[pinkBox.x, pinkBox.x + pinkBox.width].flatMap(x => [pinkBox.y, pinkBox.y + pinkBox.height].map(y => Math.hypot(x - landX, y - landY))));
  splat.setAttribute("cx", String(landX)); splat.setAttribute("cy", String(landY));
  pool.setAttribute("cx", "345"); pool.setAttribute("cy", String(floor)); pool.setAttribute("ry", "5");
  drain.setAttribute("x", "-50"); drain.setAttribute("width", "800"); drain.setAttribute("height", "900");
  const filter = ink.getAttribute("data-filter") ?? "";

  let frame = 0;
  const start = performance.now();
  const tick = (now: number) => {
    const t = (now - start) % LOOP;
    const melting = t >= MELT;
    all.style.opacity = String(1 - ramp(t, FADE[0], FADE[1]));
    lines.style.opacity = t < 1700 ? "1" : "0";
    sources.forEach((el, i) => { el.style.strokeDashoffset = String(1 - out(ramp(t, i * 110, i * 110 + 700))); });
    ink.style.opacity = red.style.opacity = String(t < RISE[1] ? ramp(t, 900, 1600) : 0);
    // The liquid look softens the letters, so it only switches on when they start to melt.
    ink.style.filter = red.style.filter = melting && t < RISE[1] ? filter : "none";
    const blur = (1.5 + 3 * ramp(t, MELT, MELT + 600)).toFixed(2);
    blurs.forEach(el => el.setAttribute("stdDeviation", blur));

    const stretch = 1 + 0.35 * Math.pow(ramp(t, MELT + 200, DRAIN[1]), 2);
    const squash = `translate(0 ${wordBox.y}) scale(1 ${stretch.toFixed(3)}) translate(0 ${-wordBox.y})`;
    word.setAttribute("transform", squash); dot.setAttribute("transform", squash);
    drain.setAttribute("y", (wordBox.y - 10 + (wordBox.height * 1.4 + 20) * Math.pow(ramp(t, DRAIN[0], DRAIN[1]), 1.6)).toFixed(1));
    for (const d of list) moveDrip(d, t);
    moveDrip(redDrip, t);
    red.style.color = mix(WORDMARK_RED, PINK, ramp(t, RED_DROP[0], RED_DROP[1]));
    pool.setAttribute("rx", (310 * out(ramp(t, DRAIN[0], RISE[0])) * (1 - ramp(t, RISE[0], RISE[0] + 700))).toFixed(1));

    splat.setAttribute("r", (splatRadius * out(ramp(t, RED_DROP[1], RED_DROP[1] + 700))).toFixed(1));
    const p = ramp(t, RISE[0], RISE[1]), level = floor + 14 - (floor + 40 - inkBox.y) * inOut(p), wave = 8 * Math.sin(Math.PI * Math.min(1, p * 1.15));
    let d = "M-30 900";
    for (let x = -30; x <= 720; x += 30) d += `L${x} ${(level + wave * Math.sin(x * 0.022 + t * 0.006) + wave * 0.5 * Math.sin(x * 0.05 - t * 0.0045)).toFixed(1)}`;
    rise.setAttribute("d", `${d}L720 900Z`);
    target.style.opacity = pinkTarget.style.opacity = "1";
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return () => { cancelAnimationFrame(frame); [...list, redDrip].forEach(d => { d.line.remove(); d.head.remove(); }); };
}
