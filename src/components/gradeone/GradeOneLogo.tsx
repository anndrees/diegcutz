import { useEffect, useId, useRef } from "react";
import { GRADE_ONE_CONTOURS, GRADE_ONE_VIEWBOX } from "./logo-paths";
import { WORDMARK_CONTOURS, WORDMARK_RED } from "./wordmark-paths";
import { startLogoDrip } from "./logo-drip";

const join = (list: { d: string }[]) => list.map(c => c.d).join("");
const tone = (name: string) => join(GRADE_ONE_CONTOURS.filter(c => c.tone === name));
const EVERYTHING = "M-50-50H750V850H-50Z";

/** The DIEGCUTZ. wordmark melting into drips of ink that rise as the Grade One 2.0 logo, in a loop. Made for a white background only. */
export function GradeOneLogo({ className = "" }: { className?: string }) {
  const svg = useRef<SVGSVGElement>(null);
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  useEffect(() => {
    if (!svg.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    return startLogoDrip(svg.current);
  }, []);
  const goo = `url(#goo${id})`;
  return (
    <svg ref={svg} className={`go-logo ${className}`} viewBox={GRADE_ONE_VIEWBOX} role="img" aria-label="DIEGCUTZ se convierte en Grade One 2.0 — Inspired for men">
      <defs>
        <filter id={`goo${id}`} filterUnits="userSpaceOnUse" x="-30" y="-30" width="750" height="840" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="4.5" result="blur" />
          <feColorMatrix in="blur" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 14 -6" />
        </filter>
        <clipPath id={`drain${id}`}><rect data-part="drain" x="-50" y="-50" width="800" height="900" /></clipPath>
        <clipPath id={`rise${id}`}><path data-part="rise" d={EVERYTHING} /></clipPath>
        <clipPath id={`splat${id}`}><circle data-part="splat" r="2000" /></clipPath>
      </defs>
      <g data-part="all">
        <g data-part="lines">
          {WORDMARK_CONTOURS.map((c, i) => (
            <path key={i} data-source={c.tone} className="go-logo__line" d={c.d} pathLength={1} stroke={c.tone === "dot" ? WORDMARK_RED : undefined} />
          ))}
        </g>
        <g data-part="ink" data-filter={goo} style={{ color: "#000" }}>
          <g clipPath={`url(#drain${id})`}><path data-part="word" d={join(WORDMARK_CONTOURS.filter(c => c.tone === "ink"))} fill="currentColor" fillRule="evenodd" /></g>
          <g data-part="drips" />
          <ellipse data-part="pool" fill="currentColor" />
        </g>
        <g data-part="red" data-filter={goo} style={{ color: WORDMARK_RED }}>
          <g clipPath={`url(#drain${id})`}><path data-part="dot" d={join(WORDMARK_CONTOURS.filter(c => c.tone === "dot"))} fill="currentColor" /></g>
          <g data-part="red-drips" />
        </g>
        <g data-part="target" clipPath={`url(#rise${id})`}>
          <path data-part="fill-ink" className="go-logo__fill" d={tone("ink")} />
          <path data-part="fill-tag" className="go-logo__fill" d={tone("tag")} />
        </g>
        <g data-part="target-pink" clipPath={`url(#splat${id})`}>
          <path data-part="fill-pink" className="go-logo__fill go-logo__fill--pink" d={tone("pink")} />
        </g>
      </g>
    </svg>
  );
}
