"use client";

// Springy cursor follower — a subtle glowing ring that trails the pointer
// with a spring. Rendered only on devices that support hover (touch gets
// nothing). Purely decorative; pointer-events: none.

import { useEffect, useSyncExternalStore } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";

function subscribePointerQuery(callback: () => void) {
  const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getPointerSnapshot() {
  return window.matchMedia("(hover: hover) and (pointer: fine)").matches;
}

export function SpringCursor() {
  // useSyncExternalStore reads matchMedia reactively without a setState-in-
  // effect; the server snapshot is false so the ring never flashes on touch.
  const enabled = useSyncExternalStore(
    subscribePointerQuery,
    getPointerSnapshot,
    () => false
  );
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const springX = useSpring(x, { stiffness: 300, damping: 25 });
  const springY = useSpring(y, { stiffness: 300, damping: 25 });

  useEffect(() => {
    if (!enabled) return;
    const move = (e: MouseEvent) => {
      x.set(e.clientX);
      y.set(e.clientY);
    };
    window.addEventListener("mousemove", move);
    return () => window.removeEventListener("mousemove", move);
  }, [enabled, x, y]);

  if (!enabled) return null;

  return (
    <motion.div
      aria-hidden
      className="pointer-events-none fixed top-0 left-0 z-[60] w-6 h-6 -ml-3 -mt-3 border border-zinc-500/60"
      style={{ x: springX, y: springY }}
      whileHover={{ scale: 1.5 }}
      animate={{ boxShadow: [
        "0 0 0 0 rgba(113,113,122,0.15)",
        "0 0 0 12px rgba(113,113,122,0)",
        "0 0 0 0 rgba(113,113,122,0.15)",
      ] }}
      transition={{ boxShadow: { duration: 3, repeat: Infinity } }}
    />
  );
}
