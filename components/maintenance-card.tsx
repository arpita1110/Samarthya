"use client";

// Terminal-styled SYSTEM MAINTENANCE card — rendered when both AI providers
// are disabled (CLAUDE=0, GEMINI=0) or a MaintenanceError surfaces.
// Landing + static legal/docs routes remain fully functional; only AI-backed
// dashboard features show this state.

import { motion } from "framer-motion";
import { Wrench, RefreshCw } from "lucide-react";
import { CornerAccents, ScanLine, PulsingDot } from "@/components/sl-motifs";

export function MaintenanceCard({
  title = "System Maintenance Active",
  detail = "Our AI engine is offline for maintenance. Static pages remain available — dashboard intelligence will return shortly.",
}: {
  title?: string;
  detail?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
      className="relative bg-zinc-950/90 border border-zinc-800 shadow-2xl p-8 max-w-lg mx-auto overflow-hidden"
    >
      <CornerAccents size="lg" inset={16} animate />
      <ScanLine duration={6} />

      <div className="relative">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 bg-zinc-900 border border-zinc-700 flex items-center justify-center text-amber-500">
            <Wrench size={22} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <PulsingDot className="bg-amber-500" />
              <span className="text-xs font-mono uppercase tracking-widest text-amber-500">
                System Maintenance Active
              </span>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              BUILD 2026.08.12 · ENGINE OFFLINE
            </p>
          </div>
        </div>

        <h2 className="text-2xl font-bold text-foreground mb-3">{title}</h2>
        <p className="text-muted-foreground leading-relaxed mb-8">{detail}</p>

        <button
          onClick={() => window.location.reload()}
          className="sl-btn-primary w-full justify-center gap-2"
        >
          <RefreshCw size={16} />
          Re-check System Status
        </button>

        <div className="mt-6 flex items-center justify-between text-xs font-mono text-muted-foreground">
          <span>SAMARTHYA // MAINTENANCE MODE</span>
          <span>UPTIME: 99.9%</span>
        </div>
      </div>
    </motion.div>
  );
}
