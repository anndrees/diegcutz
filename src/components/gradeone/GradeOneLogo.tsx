import { useEffect, useRef } from "react";
import { GRADE_ONE_CONTOURS, GRADE_ONE_VIEWBOX } from "./logo-paths";
import { WORDMARK_CONTOURS, WORDMARK_RED } from "./wordmark-paths";
import { startLogoMorph } from "./logo-morph";

const join = (list: { d: string }[]) => list.map(c => c.d).join("");
const TONES = ["ink", "pink", "tag"] as const;

/** The DIEGCUTZ. wordmark turning, stroke by stroke, into the Grade One 2.0 logo, in a loop. Made for a white background only. */
export function GradeOneLogo({ className = "" }: { className?: string }) {
  const svg = useRef<SVGSVGElement>(null);
  useEffect(() => {
    if (!svg.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    return startLogoMorph(svg.current);
  }, []);
  return (
    <svg ref={svg} className={`go-logo ${className}`} viewBox={GRADE_ONE_VIEWBOX} role="img" aria-label="DIEGCUTZ se convierte en Grade One 2.0 — Inspired for men">
      <g data-part="all">
        <g data-part="lines">
          {WORDMARK_CONTOURS.map((c, i) => (
            <path key={i} data-source={c.tone} className="go-logo__line" d={c.d} pathLength={1} stroke={c.tone === "dot" ? WORDMARK_RED : undefined} />
          ))}
        </g>
        <g data-part="source-fill">
          <path d={join(WORDMARK_CONTOURS.filter(c => c.tone === "ink"))} fill="#000" fillRule="evenodd" />
          <path d={join(WORDMARK_CONTOURS.filter(c => c.tone === "dot"))} fill={WORDMARK_RED} />
        </g>
        <g data-part="fly">
          {GRADE_ONE_CONTOURS.map((c, i) => <path key={i} data-fly={c.tone} className={`go-logo__fly go-logo__fly--${c.tone}`} d={c.d} />)}
        </g>
        <g data-part="target-fill">
          {TONES.map(tone => <path key={tone} data-fill={tone} className={`go-logo__fill go-logo__fill--${tone}`} d={join(GRADE_ONE_CONTOURS.filter(c => c.tone === tone))} />)}
        </g>
      </g>
    </svg>
  );
}
