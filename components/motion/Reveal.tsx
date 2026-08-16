"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";

interface RevealProps {
  children: ReactNode;
  delay?: number;
  className?: string;
}

// Small, reusable entrance animation. Isolated in its own client component
// so pages that use it (e.g. app/page.tsx) can stay server components -
// framer-motion's `motion` export doesn't ship a "use client" directive
// itself, so this boundary has to be drawn somewhere.
//
// Uses whileInView (not a mount-only animate) so content animates as it
// scrolls into view, not just once in a blink on initial page load - this
// is what makes results sections further down the page actually visible
// animating in, rather than the effect being over before anyone scrolls
// there.
export default function Reveal({ children, delay = 0, className }: RevealProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 40, filter: "blur(6px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-10% 0px -10% 0px" }}
      transition={{ duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
