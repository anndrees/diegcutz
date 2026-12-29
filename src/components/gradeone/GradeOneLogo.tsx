import { useEffect, useSyncExternalStore } from "react";
import { markSplashDone, splashDone, subscribeSplash } from "@/lib/splash-state";
import { GRADE_ONE_CONTOURS, GRADE_ONE_VIEWBOX } from "./logo-paths";

const INK = GRADE_ONE_CONTOURS.filter(c => c.tone === "ink");
const PINK = GRADE_ONE_CONTOURS.filter(c => c.tone === "pink");
const TAG = GRADE_ONE_CONTOURS.filter(c => c.tone === "tag");
const join = (list: typeof INK) => list.map(c => c.d).join("");

// Lettering first, then the pink "2.0", then the tagline; each tone fills in once its outline is drawn.
const GROUPS = [
  { tone: "ink", list: INK, start: 150, step: 45, fill: 2500 },
  { tone: "pink", list: PINK, start: 1900, step: 130, fill: 3000 },
  { tone: "tag", list: TAG, start: 2400, step: 35, fill: 3500 },
] as const;

/** The Grade One 2.0 logo, drawn stroke by stroke and then filled. Made for a white background only. */
export function GradeOneLogo({ className = "" }: { className?: string }) {
  // The drawing starts only once the site's entry animation has finished.
  const ready = useSyncExternalStore(subscribeSplash, splashDone, () => false);
  useEffect(() => {
    if (ready) return;
    // Never leave the logo blank if the entry animation fails to report its end.
    const timer = setTimeout(markSplashDone, 6000);
    return () => clearTimeout(timer);
  }, [ready]);
  return (
    <svg className={`go-logo ${ready ? "" : "go-logo--waiting"} ${className}`} viewBox={GRADE_ONE_VIEWBOX} role="img" aria-label="Grade One 2.0 — Inspired for men">
      {GROUPS.map(group => (
        <g key={group.tone} className={`go-logo__${group.tone}`}>
          {group.list.map((c, i) => (
            <path key={i} className="go-logo__stroke" d={c.d} pathLength={1} style={{ animationDelay: `${group.start + i * group.step}ms` }} />
          ))}
          <path className="go-logo__fill" d={join(group.list)} style={{ animationDelay: `${group.fill}ms` }} />
        </g>
      ))}
    </svg>
  );
}
