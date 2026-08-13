"use client";

import { useEffect } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, RefreshCw, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { CornerAccents, ScanLine, PulsingDot, StatusBar } from "@/components/sl-motifs";

// Route-level error boundary (Next.js file convention). Catches errors thrown
// by any server component/route in the tree that the per-page ErrorBoundary
// wouldn't catch. Renders within the root layout (keeps the shell). Logs
// server-side, never surfaces raw internals.
export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Route-level error:", error?.message, error?.digest);
  }, [error]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4 py-16">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
        className="relative bg-zinc-950/90 border border-zinc-800 shadow-2xl p-8 md:p-10 max-w-lg w-full overflow-hidden"
      >
        <CornerAccents size="lg" inset={16} animate />
        <ScanLine duration={6} />

        <div className="relative">
          {/* Terminal header */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-2">
              <PulsingDot className="bg-amber-500" />
              <span className="text-xs font-mono uppercase tracking-widest text-amber-400">
                System Exception
              </span>
            </div>
            <span className="text-xs font-mono text-muted-foreground">
              SAMARTHYA // RECOVERY
            </span>
          </div>

          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 bg-zinc-900 border border-zinc-700 flex items-center justify-center text-amber-500">
              <AlertTriangle size={24} />
            </div>
            <h1 className="text-2xl font-bold text-foreground">
              Something went wrong
            </h1>
          </div>

          <p className="text-muted-foreground leading-relaxed mb-8">
            We hit an unexpected error loading this page. Your data is safe —
            try recovering, or head back to safety.
          </p>

          {/* Diagnostic metadata */}
          <div className="grid grid-cols-2 gap-4 mb-8">
            {[
              { label: "Error Digest", value: error?.digest ? error.digest.slice(0, 12) : "N/A" },
              { label: "Status", value: "RECOVERABLE" },
              { label: "Component", value: "ROUTE_TREE" },
              { label: "Impact", value: "LOCALIZED" },
            ].map((m) => (
              <div key={m.label} className="p-3 bg-zinc-900/70 border border-zinc-800">
                <p className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground mb-1">
                  {m.label}
                </p>
                <p className="text-xs font-mono text-zinc-200 truncate">{m.value}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 mb-8">
            <button
              onClick={reset}
              className="sl-btn-primary flex-1 justify-center gap-2"
            >
              <RefreshCw size={16} />
              Try Again
            </button>
            <Link href="/" className="sl-btn-secondary flex-1 justify-center gap-2">
              <ArrowLeft size={16} />
              Return Home
            </Link>
          </div>

          <StatusBar left="Recovery Ready" right="NO DATA LOST" live />
        </div>
      </motion.div>
    </div>
  );
}
