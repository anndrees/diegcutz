import { useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";
import { successContentExitTarget, successExitTarget, successSlashExit } from "@/lib/bookingSuccessExit";

const GREEN = "#16a34a";
const ease = [0.16, 1, 0.3, 1] as const;

/** Full-screen celebration: barber scissors snip, morph into an animated green check. */
export function BookingSuccessAnimation({ date, time, onDone }: { date: string; time: string; onDone: () => void }) {
  const reduce = useReducedMotion();
  const total = reduce ? 1600 : 3900;
  useEffect(() => { const t = window.setTimeout(onDone, total); return () => window.clearTimeout(t); }, [onDone, total]);

  const snip = reduce ? 0 : 1.5; // seconds of snipping before morph
  const rays = Array.from({ length: 14 }, (_, i) => i);

  return createPortal(
    <motion.div
      role="status" aria-live="assertive" aria-label="Reserva confirmada"
      onClick={onDone}
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center overflow-hidden cursor-pointer select-none"
      style={{ background: "hsl(var(--background))" }}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      exit={successExitTarget(Boolean(reduce))}
    >
      {/* red diagonal slash sweeping through, like the DC logo cut */}
      {!reduce && <motion.div aria-hidden className="absolute inset-y-[-20%] w-24 bg-primary/90"
        style={{ rotate: 18 }}
        initial={{ x: "-70vw" }} animate={{ x: "70vw" }}
        transition={{ delay: snip - 0.15, duration: 0.55, ease: [0.7, 0, 0.3, 1] }}
        exit={successSlashExit} />}

      <motion.div className="flex flex-col items-center"
        exit={successContentExitTarget(Boolean(reduce))}>
      <div className="relative w-[220px] h-[220px] md:w-[280px] md:h-[280px]">
        {/* green ring + glow */}
        <motion.div aria-hidden className="absolute inset-0 rounded-full"
          style={{ background: `radial-gradient(circle, ${GREEN}33 0%, transparent 65%)` }}
          initial={{ scale: 0, opacity: 0 }} animate={{ scale: [0, 1.35, 1], opacity: [0, 1, 0.8] }}
          transition={{ delay: snip + 0.1, duration: 0.8, ease }} />
        <svg viewBox="0 0 200 200" className="absolute inset-0 w-full h-full overflow-visible">
          <motion.circle cx="100" cy="100" r="84" fill="none" stroke={GREEN} strokeWidth="7" strokeLinecap="round"
            style={{ rotate: -90, transformOrigin: "100px 100px" }}
            initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }}
            transition={{ delay: snip + 0.05, duration: 0.6, ease }} />
          {/* burst rays */}
          {!reduce && rays.map(i => { const a = (i / rays.length) * Math.PI * 2; const x1 = 100 + Math.cos(a) * 96, y1 = 100 + Math.sin(a) * 96, x2 = 100 + Math.cos(a) * 122, y2 = 100 + Math.sin(a) * 122;
            return <motion.line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={i % 2 ? GREEN : "hsl(var(--primary))"} strokeWidth="5" strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: [0, 1, 1], opacity: [0, 1, 0] }}
              transition={{ delay: snip + 0.45, duration: 0.7, ease: "easeOut" }} />; })}

          {/* SCISSORS: two blades pivoting around (100,100), snipping, then flying apart */}
          <motion.g initial={{ opacity: 1, scale: reduce ? 0 : 0.4, rotate: -40 }}
            animate={reduce ? { opacity: 0 } : { opacity: [1, 1, 1, 0], scale: [0.4, 1, 1, 0.2], rotate: [-40, 0, 0, 90] }}
            transition={{ duration: snip + 0.3, times: [0, 0.2, 0.82, 1], ease: "easeInOut" }}
            style={{ transformOrigin: "100px 100px" }}>
            {[1, -1].map(side => (
              <motion.g key={side} style={{ transformOrigin: "100px 100px" }}
                animate={reduce ? {} : { rotate: [0, side * 22, 0, side * 22, 0, side * 22, side * 4] }}
                transition={{ delay: 0.3, duration: snip - 0.3, ease: "easeInOut" }}>
                <g transform={`rotate(${side * 14} 100 100)`}>
                  {/* blade */}
                  <path d={side > 0 ? "M100 100 L104 96 L168 34 Q172 32 170 38 L108 104 Z" : "M100 100 L96 96 L32 34 Q28 32 30 38 L92 104 Z"}
                    fill="hsl(var(--foreground))" />
                  {/* handle ring */}
                  <circle cx={side > 0 ? 70 : 130} cy="140" r="17" fill="none" stroke="hsl(var(--primary))" strokeWidth="7" />
                  <line x1="100" y1="100" x2={side > 0 ? 82 : 118} y2="126" stroke="hsl(var(--foreground))" strokeWidth="8" strokeLinecap="round" />
                </g>
              </motion.g>
            ))}
            <circle cx="100" cy="100" r="5" fill="hsl(var(--background))" stroke="hsl(var(--foreground))" strokeWidth="3" />
          </motion.g>

          {/* CHECK drawing in */}
          <motion.path d="M58 104 L88 134 L144 74" fill="none" stroke={GREEN} strokeWidth="14" strokeLinecap="round" strokeLinejoin="round"
            initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }}
            transition={{ delay: snip + 0.25, duration: 0.5, ease: [0.65, 0, 0.35, 1] }} />
        </svg>
        <motion.div aria-hidden className="absolute inset-0"
          initial={{ scale: 1 }} animate={reduce ? {} : { scale: [1, 1, 1.12, 1] }}
          transition={{ delay: snip + 0.6, duration: 0.45, times: [0, 0.01, 0.5, 1] }} />
      </div>

      <motion.p className="customer-kicker mt-10" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
        transition={{ delay: snip + 0.7, duration: 0.5, ease }} style={{ color: GREEN }}>
        RESERVA CONFIRMADA
      </motion.p>
      <motion.h2 className="noir-title mt-3 text-center px-6" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}
        transition={{ delay: snip + 0.85, duration: 0.55, ease }}>
        ¡Todo listo<span className="text-primary">.</span>
      </motion.h2>
      <motion.p className="mt-4 text-base md:text-lg text-muted-foreground capitalize text-center px-6"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: snip + 1.05, duration: 0.5 }}>
        {new Date(`${date}T00:00:00`).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" })} · {time.slice(0, 5)}
      </motion.p>
      </motion.div>
      <motion.div aria-hidden className="absolute bottom-0 left-0 h-1" style={{ background: GREEN }}
        initial={{ width: "0%" }} animate={{ width: "100%" }} transition={{ duration: total / 1000, ease: "linear" }} />
    </motion.div>,
    document.body,
  );
}
