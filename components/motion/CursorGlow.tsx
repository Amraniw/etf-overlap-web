"use client";

import { motion, useMotionTemplate, useMotionValue, useSpring } from "framer-motion";
import type { PointerEvent, ReactNode } from "react";

interface CursorGlowProps {
  children: ReactNode;
}

// A soft accent-colored glow that follows the cursor across the hero. The
// spring (not a raw follow) gives it a slight physical "catching up" feel
// instead of snapping instantly to the pointer.
export default function CursorGlow({ children }: CursorGlowProps) {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const springX = useSpring(mouseX, { damping: 30, stiffness: 200 });
  const springY = useSpring(mouseY, { damping: 30, stiffness: 200 });

  const background = useMotionTemplate`radial-gradient(480px circle at ${springX}px ${springY}px, color-mix(in srgb, var(--color-accent) 16%, transparent), transparent 70%)`;

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    mouseX.set(event.clientX - rect.left);
    mouseY.set(event.clientY - rect.top);
  }

  return (
    <div onPointerMove={handlePointerMove} className="relative w-full">
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{ background }}
      />
      {children}
    </div>
  );
}
