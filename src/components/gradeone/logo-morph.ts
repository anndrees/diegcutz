import { WORDMARK_RED } from "./wordmark-paths";

/** One loop: DIEGCUTZ. is drawn and filled, its strokes fly off with flourishes into the Grade One logo, which fills, holds and fades. */
const LOOP = 13200;
const MORPH_AT = 3100;
const MORPH_SPREAD = 1300;
const MORPH_TIME = 2300;
const PINK = "#d80373";

const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ramp = (t: number, from: number, to: number) => clamp((t - from) / (to - from));
const inOut = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const out = (p: number) => 1 - Math.pow(1 - p, 3);
const hex = (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mix = (a: string, b: string, e: number) => {
  const x = hex(a), y = hex(b);
  return `rgb(${x.map((v, i) => Math.round(v + ((y[i] ?? v) - v) * e)).join(",")})`;
};

type Shape = { pts: Float32Array; cx: number; cy: number; area: number; size: number };

function sample(path: SVGPathElement, n: number): Shape {
  const length = path.getTotalLength();
  const pts = new Float32Array(n * 2);
  let cx = 0, cy = 0;
  for (let i = 0; i < n; i++) {
    const p = path.getPointAtLength((length * i) / n);
    pts[i * 2] = p.x; pts[i * 2 + 1] = p.y; cx += p.x; cy += p.y;
  }
  cx /= n; cy /= n;
  let area = 0, size = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    area += pts[i * 2]! * pts[j * 2 + 1]! - pts[j * 2]! * pts[i * 2 + 1]!;
    size += Math.hypot(pts[i * 2]! - cx, pts[i * 2 + 1]! - cy);
  }
  return { pts, cx, cy, area, size: size / n || 1 };
}

/** Source points relative to their centre, reordered so each one starts nearest its matching target point. */
function align(source: Shape, target: Shape, n: number): Float32Array {
  const flip = source.area * target.area < 0;
  const at = (i: number, k: number) => {
    const idx = (((flip ? -i : i) + k) % n + n) % n;
    return [source.pts[idx * 2]! - source.cx, source.pts[idx * 2 + 1]! - source.cy] as const;
  };
  let best = 0, bestCost = Infinity;
  for (let k = 0; k < n; k += Math.max(1, Math.floor(n / 32))) {
    let cost = 0;
    for (let i = 0; i < n; i += 2) {
      const [sx, sy] = at(i, k);
      cost += Math.hypot(sx / source.size - (target.pts[i * 2]! - target.cx) / target.size, sy / source.size - (target.pts[i * 2 + 1]! - target.cy) / target.size);
    }
    if (cost < bestCost) { bestCost = cost; best = k; }
  }
  const local = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { const [x, y] = at(i, best); local[i * 2] = x; local[i * 2 + 1] = y; }
  return local;
}

type Stroke = {
  el: SVGPathElement; final: string; n: number; tone: string; delay: number; state: number;
  from: Float32Array; to: Float32Array; sx: number; sy: number; tx: number; ty: number;
  nx: number; ny: number; arc: number; spin: number; phase: number; fromSize: number; toSize: number;
};

export function startLogoMorph(svg: SVGSVGElement): () => void {
  const q = <T extends Element>(selector: string) => Array.from(svg.querySelectorAll<T>(selector));
  const all = svg.querySelector<SVGGElement>("[data-part=all]");
  const lines = svg.querySelector<SVGGElement>("[data-part=lines]");
  const fly = svg.querySelector<SVGGElement>("[data-part=fly]");
  const sourceFill = svg.querySelector<SVGGElement>("[data-part=source-fill]");
  const sourceLines = q<SVGPathElement>("[data-source]");
  const flyPaths = q<SVGPathElement>("[data-fly]");
  const fills = q<SVGPathElement>("[data-fill]");
  if (!all || !lines || !fly || !sourceFill || !sourceLines.length || !flyPaths.length) return () => {};

  const targets = flyPaths.map(el => {
    const n = Math.max(40, Math.min(140, Math.round(el.getTotalLength() / 4)));
    return { el, n, shape: sample(el, n), tone: el.dataset["fly"] ?? "ink" };
  });
  // Pink contours grow out of the red dot; the rest are shared out between the letters from left to right.
  const dot = sourceLines.findIndex(el => el.dataset["source"] === "dot");
  const letters = sourceLines.map((_, i) => i).filter(i => i !== dot);
  const rest = targets.filter(t => t.tone !== "pink").sort((a, b) => a.shape.cx - b.shape.cx);
  const cache = new Map<string, Shape>();
  const sourceShape = (index: number, n: number) => {
    const key = `${index}:${n}`;
    let shape = cache.get(key);
    const el = sourceLines[index];
    if (!shape && el) { shape = sample(el, n); cache.set(key, shape); }
    return shape;
  };
  const strokes: Stroke[] = [];
  targets.forEach((target, j) => {
    const rank = rest.indexOf(target);
    const order = rank < 0 ? 1 : rank / Math.max(1, rest.length - 1);
    const index = rank < 0 ? dot : letters[Math.min(letters.length - 1, Math.floor((rank / rest.length) * letters.length))];
    const source = index === undefined ? undefined : sourceShape(index, target.n);
    if (!source) return;
    const dx = target.shape.cx - source.cx, dy = target.shape.cy - source.cy, dist = Math.hypot(dx, dy) || 1;
    const to = new Float32Array(target.n * 2);
    for (let i = 0; i < target.n; i++) { to[i * 2] = target.shape.pts[i * 2]! - target.shape.cx; to[i * 2 + 1] = target.shape.pts[i * 2 + 1]! - target.shape.cy; }
    strokes.push({
      el: target.el, final: target.el.getAttribute("d") ?? "", n: target.n, tone: target.tone, state: -2,
      delay: MORPH_AT + order * MORPH_SPREAD, from: align(source, target.shape, target.n), to,
      sx: source.cx, sy: source.cy, tx: target.shape.cx, ty: target.shape.cy,
      nx: -dy / dist, ny: dx / dist, arc: (j % 2 ? 1 : -1) * (30 + dist * 0.15), spin: (j % 3) - 1, phase: j * 1.7, fromSize: source.size, toSize: target.shape.size,
    });
  });

  const draw = (s: Stroke, p: number) => {
    const e = inOut(p), bell = Math.sin(Math.PI * p);
    const cx = s.sx + (s.tx - s.sx) * e + s.nx * bell * s.arc, cy = s.sy + (s.ty - s.sy) * e + s.ny * bell * s.arc;
    const angle = s.spin * 2 * Math.PI * e, cos = Math.cos(angle), sin = Math.sin(angle);
    const scale = 1 - 0.15 * bell, wave = bell * Math.min(10, 0.3 * (s.fromSize + (s.toSize - s.fromSize) * e));
    let d = "";
    for (let i = 0; i < s.n; i++) {
      const lx = (s.from[i * 2]! + (s.to[i * 2]! - s.from[i * 2]!) * e) * scale, ly = (s.from[i * 2 + 1]! + (s.to[i * 2 + 1]! - s.from[i * 2 + 1]!) * e) * scale;
      const curl = (2 * Math.PI * 2 * i) / s.n + s.phase + p * 5;
      d += `${i ? "L" : "M"}${(cx + lx * cos - ly * sin + wave * Math.cos(curl)).toFixed(1)} ${(cy + lx * sin + ly * cos + wave * Math.sin(curl)).toFixed(1)}`;
    }
    s.el.setAttribute("d", `${d}Z`);
    if (s.tone === "pink") s.el.style.stroke = mix(WORDMARK_RED, PINK, e);
    if (s.tone === "tag") s.el.style.strokeWidth = String(2.4 - 1.2 * e);
  };

  const last = new Map<Element, string>();
  const set = (el: SVGElement, prop: "opacity" | "strokeDashoffset", value: number) => {
    const text = value.toFixed(3);
    if (last.get(el) === prop + text) return;
    last.set(el, prop + text);
    el.style[prop] = text;
  };

  let frame = 0;
  const start = performance.now();
  const tick = (now: number) => {
    const t = (now - start) % LOOP;
    const morphing = t >= MORPH_AT;
    set(all, "opacity", 1 - ramp(t, 12000, 12700));
    set(lines, "opacity", morphing ? 0 : 1);
    set(fly, "opacity", morphing ? 1 : 0);
    set(sourceFill, "opacity", ramp(t, 900, 1600) * (1 - ramp(t, 2600, 3050)));
    sourceLines.forEach((el, i) => set(el, "strokeDashoffset", 1 - out(ramp(t, i * 110, i * 110 + 700))));
    for (const s of strokes) {
      const p = clamp((t - s.delay) / MORPH_TIME);
      const state = p <= 0 ? -1 : p >= 1 ? 1 : 0;
      if (state !== 0 && state === s.state) continue;
      s.state = state;
      if (state === 1) { s.el.setAttribute("d", s.final); s.el.style.stroke = ""; s.el.style.strokeWidth = ""; } else draw(s, p);
    }
    fills.forEach(el => {
      const tone = el.dataset["fill"];
      const from = tone === "pink" ? 6800 : tone === "tag" ? 6900 : 6500;
      set(el, "opacity", ramp(t, from, from + 650));
    });
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}
