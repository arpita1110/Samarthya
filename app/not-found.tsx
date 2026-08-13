"use client";

// 404 — diagnostic terminal card in the Samarthya design language.
// Handbook pattern: system error states read like a SOC terminal report —
// monospace metadata, corner brackets, scan line, and a live status bar.

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { FileQuestion, ArrowLeft, RefreshCw } from "lucide-react";
import { CornerAccents, ScanLine, StatusBar } from "@/components/sl-motifs";

export default function NotFound() {
  const pathname = usePathname();
  const [glitch, setGlitch] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    timer.current = setInterval(() => {
      setGlitch(true);
      setTimeout(() => setGlitch(false), 150);
    }, 8000);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, []);

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Ambient dot grid */}
      <div
        aria-hidden
        className="absolute inset-0 pointer-events-none opacity-[0.04] dark:opacity-[0.03]"
        style={{
          backgroundImage: "radial-gradient(rgba(255,255,255,0.06) 1px, transparent 0)",
          backgroundSize: "28px 28px",
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
        className="relative bg-zinc-950/90 border border-zinc-800 shadow-2xl p-8 md:p-12 max-w-lg w-full overflow-hidden"
      >
        <CornerAccents size="lg" inset={16} animate />
        <ScanLine duration={6} />

        <div className="relative">
          {/* Terminal header */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-2">
              <motion.div
                className="w-2.5 h-2.5 bg-red-500"
                animate={{ scale: [1, 1.3, 1], opacity: [0.7, 1, 0.7] }}
                transition={{ duration: 2, repeat: Infinity }}
              />
              <span className="text-xs font-mono uppercase tracking-widest text-red-400">
                Resource Not Found
              </span>
            </div>
            <span className="text-xs font-mono text-muted-foreground">
              SAMARTHYA // DIAGNOSTIC
            </span>
          </div>

          {/* Glitching 404 */}
          <motion.h1
            animate={glitch ? { x: [0, -4, 4, 0], textShadow: [
              "0 0 0 transparent",
              "2px 0 0 rgba(239,68,68,0.4), -2px 0 0 rgba(113,113,122,0.4)",
              "0 0 0 transparent",
            ] } : {}}
            transition={{ duration: 0.12 }}
            className="text-7xl md:text-8xl font-mono font-bold text-foreground mb-4 tracking-tight"
          >
            404
          </motion.h1>

          <h2 className="text-2xl font-bold text-foreground mb-3">
            The requested endpoint could not be located
          </h2>
          <p className="text-muted-foreground leading-relaxed mb-8">
            The page you&apos;re looking for doesn&apos;t exist in the system architecture —
            it may have moved, or the address was mistyped.
          </p>

          {/* Diagnostic metadata grid */}
          <div className="grid grid-cols-2 gap-4 mb-8">
            {[
              { label: "Requested Path", value: pathname || "/unknown" },
              { label: "Error Code", value: "HTTP 404" },
              { label: "Status", value: "RESOURCE_MISSING" },
              { label: "Timestamp", value: new Date().toISOString().slice(11, 19) + " UTC" },
            ].map((m) => (
              <div key={m.label} className="p-3 bg-zinc-900/70 border border-zinc-800">
                <p className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground mb-1">
                  {m.label}
                </p>
                <p className="text-xs font-mono text-zinc-200 truncate">{m.value}</p>
              </div>
            ))}
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-3 mb-8">
            <Link
              href="/"
              className="sl-btn-primary flex-1 justify-center gap-2"
            >
              <ArrowLeft size={16} />
              Return Home
            </Link>
            <button
              onClick={() => window.location.reload()}
              className="sl-btn-secondary flex-1 justify-center gap-2"
            >
              <RefreshCw size={16} />
              Re-check
            </button>
          </div>

          <div className="flex items-center justify-center gap-2 mb-6">
            <FileQuestion size={14} className="text-muted-foreground" />
            <span className="text-xs font-mono text-muted-foreground">
              If you believe this is an error, report it via /contact
            </span>
          </div>

          <StatusBar left="System Operational" right="UPTIME: 99.9%" live />
        </div>
      </motion.div>
    </div>
  );
}
