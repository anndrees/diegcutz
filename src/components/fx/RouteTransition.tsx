import { motion } from "framer-motion";
import { useLocation } from "@/lib/router-compat";
import { ReactNode } from "react";

/**
 * Enter-only fade between customer routes. No exit phase: a "wait" exit could
 * get stuck (e.g. sign-out re-renders mid-navigation) and leave a blank page.
 */
export const RouteTransition = ({ children }: { children: ReactNode }) => {
  const location = useLocation();

  return (
    <motion.div
      key={location.pathname}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
};
