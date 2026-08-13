"use client";

// Signature visual motifs from the SynkList Design Handbook.
// Corner accents, scanning lines, pulsing status dots, section badges,
// gradient headings — the recurring patterns that define the aesthetic.

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Corner accents — the signature L-shaped corner indicators.          */
/*                                                                     */
/* CRITICAL: positioning uses INLINE STYLES (not template-literal      */
/* Tailwind classes) so all four corners always render regardless of   */
/* Tailwind's purge. Parent containers must be `relative`.             */
/* ------------------------------------------------------------------ */

type AccentSize = "lg" | "md" | "sm" | "xs";

const SIZE_PX: Record<AccentSize, number> = {
  lg: 24,
  md: 12,
  sm: 8,
  xs: 6,
};

const BORDER_PX: Record<AccentSize, number> = {
  lg: 2,
  md: 1.5,
  sm: 1,
  xs: 1,
};

export function CornerAccents({
  size = "md",
  inset = 8,
  tone = "default",
  className,
  animate = false,
}: {
  size?: AccentSize;
  inset?: number;
  tone?: "default" | "bright" | "faint";
  className?: string;
  animate?: boolean;
}) {
  const boxPx = SIZE_PX[size];
  const borderPx = BORDER_PX[size];
  const toneColor =
    tone === "bright"
      ? "rgba(255,255,255,0.45)"
      : tone === "faint"
        ? "rgba(255,255,255,0.12)"
        : "rgba(255,255,255,0.22)";

  const corners = [
    // top-left: border on top + left
    { style: { top: inset, left: inset, borderTop: `${borderPx}px solid ${toneColor}`, borderLeft: `${borderPx}px solid ${toneColor}` }, rotate: -180 },
    // top-right: border on top + right
    { style: { top: inset, right: inset, borderTop: `${borderPx}px solid ${toneColor}`, borderRight: `${borderPx}px solid ${toneColor}` }, rotate: -90 },
    // bottom-left: border on bottom + left
    { style: { bottom: inset, left: inset, borderBottom: `${borderPx}px solid ${toneColor}`, borderLeft: `${borderPx}px solid ${toneColor}` }, rotate: 90 },
    // bottom-right: border on bottom + right
    { style: { bottom: inset, right: inset, borderBottom: `${borderPx}px solid ${toneColor}`, borderRight: `${borderPx}px solid ${toneColor}` }, rotate: 0 },
  ];

  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 z-10", className)}>
      {corners.map((corner, i) => {
        const el = (
          <div
            key={i}
            className="absolute"
            style={{ width: boxPx, height: boxPx, ...corner.style }}
          />
        );
        if (!animate) return el;
        return (
          <motion.div
            key={i}
            initial={{ opacity: 0, scale: 0.5, rotate: corner.rotate }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ duration: 0.5, delay: i * 0.1, ease: [0.23, 1, 0.32, 1] }}
          >
            {el}
          </motion.div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Scanning line — horizontal gradient sweep across a container.       */
/* ------------------------------------------------------------------ */

export function ScanLine({
  className,
  duration = 4,
  delay = 0,
  direction = "forward",
  axis = "horizontal",
}: {
  className?: string;
  duration?: number;
  delay?: number;
  direction?: "forward" | "reverse";
  axis?: "horizontal" | "vertical";
}) {
  const from = direction === "forward" ? "-100%" : "100%";
  const to = direction === "forward" ? "100%" : "-100%";
  const base =
    axis === "horizontal"
      ? "absolute left-0 right-0 h-px bg-gradient-to-r from-transparent via-zinc-600/40 dark:via-white/25 to-transparent"
      : "absolute top-0 bottom-0 w-px bg-gradient-to-b from-transparent via-zinc-600/40 dark:via-white/25 to-transparent";

  return (
    <motion.div
      aria-hidden
      className={cn(base, className)}
      initial={{ x: axis === "horizontal" ? from : 0, y: axis === "vertical" ? from : 0 }}
      animate={{ x: axis === "horizontal" ? to : 0, y: axis === "vertical" ? to : 0 }}
      transition={{ duration, repeat: Infinity, ease: "easeInOut", delay }}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Pulsing status dot.                                                 */
/* ------------------------------------------------------------------ */

export function PulsingDot({
  live = false,
  className,
}: {
  live?: boolean;
  className?: string;
}) {
  return (
    <motion.div
      aria-hidden
      className={cn(
        "w-2 h-2 rounded-none",
        live ? "bg-green-500" : "bg-zinc-500 dark:bg-zinc-400",
        className
      )}
      animate={{ scale: [1, 1.3, 1], opacity: [0.7, 1, 0.7] }}
      transition={{ duration: 2, repeat: Infinity }}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Section badge — the header chip that opens every section.           */
/* ------------------------------------------------------------------ */

export function SectionBadge({
  label,
  live = false,
  className,
  icon,
}: {
  label: string;
  live?: boolean;
  className?: string;
  icon?: React.ReactNode;
}) {
  const [glitch, setGlitch] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    timer.current = setInterval(() => {
      setGlitch(true);
      setTimeout(() => setGlitch(false), 140);
    }, 14000);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, []);

  return (
    <motion.div
      animate={glitch ? { x: [0, -2, 2, 0] } : {}}
      transition={{ duration: 0.12 }}
      className={cn(
        "relative inline-flex items-center gap-3 px-6 py-3 rounded-none",
        "bg-gradient-to-br from-zinc-100/70 via-white/60 to-zinc-100/70",
        "dark:from-zinc-800/70 dark:via-zinc-900/60 dark:to-zinc-800/70",
        "border border-zinc-200/60 dark:border-white/10 backdrop-blur-xl",
        "shadow-[0_8px_32px_-12px_rgba(0,0,0,0.1)] dark:shadow-[0_8px_32px_-12px_rgba(0,0,0,0.5)]",
        "mb-8 overflow-hidden",
        className
      )}
    >
      <CornerAccents size="sm" inset={8} tone="faint" />
      <ScanLine duration={4} />
      {icon ?? <PulsingDot live={live} />}
      <span className="relative z-10 text-sm font-mono tracking-wider text-zinc-600 dark:text-zinc-400">
        {label}
      </span>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Gradient heading — vertical gradient text with slow shift.          */
/* ------------------------------------------------------------------ */

export function GradientHeading({
  children,
  className,
  as: Tag = "h1",
}: {
  children: React.ReactNode;
  className?: string;
  as?: "h1" | "h2" | "h3";
}) {
  return (
    <motion.div
      className={cn(
        "bg-gradient-to-b from-zinc-900 via-zinc-600 to-zinc-900",
        "dark:from-zinc-100 dark:via-zinc-400 dark:to-zinc-100",
        "bg-clip-text text-transparent",
        className
      )}
      style={{ backgroundSize: "100% 300%" }}
      animate={{ backgroundPosition: ["50% 0%", "50% 100%", "50% 0%"] }}
      transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
    >
      <Tag className="contents">{children}</Tag>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Status bar footer — terminal-style readout inside cards.            */
/* ------------------------------------------------------------------ */

export function StatusBar({
  left,
  right,
  live = false,
  className,
}: {
  left: string;
  right?: string;
  live?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("sl-status-bar", className)}>
      <div className="flex items-center gap-2">
        <PulsingDot live={live} />
        <span className="text-xs font-mono text-zinc-700 dark:text-zinc-300">{left}</span>
      </div>
      {right && <span className="text-xs font-mono text-zinc-600 dark:text-zinc-400">{right}</span>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Dot pattern background — ambient animated depth.                    */
/* ------------------------------------------------------------------ */

export function DotPattern({ className, opacity = "opacity-[0.03] dark:opacity-[0.02]" }: { className?: string; opacity?: string }) {
  return (
    <motion.div
      aria-hidden
      className={cn("absolute inset-0 pointer-events-none", opacity, className)}
      style={{
        backgroundImage: "radial-gradient(circle at 2px 2px, currentColor 1px, transparent 0)",
        backgroundSize: "50px 50px",
      }}
      animate={{ backgroundPosition: ["0px 0px", "50px 50px", "0px 0px"] }}
      transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
    />
  );
}
