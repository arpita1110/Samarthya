"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { ErrorBoundary } from "@/components/error-boundary";
import { Loader2, ThumbsUp, ArrowRight, BrainCircuit, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import Link from "next/link";
import { SectionBadge } from "@/components/sl-motifs";
import { getSessionCache, setSessionCache } from "@/lib/session-cache";

interface StreamGuidanceItem {
  streamKey: string;
  streamName: string;
  fitScorePercentage: number;
  plainLanguageReason: string;
}

export default function GuidancePage() {
  return (
    <ErrorBoundary>
      <GuidanceContent />
    </ErrorBoundary>
  );
}

function GuidanceContent() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [streams, setStreams] = useState<StreamGuidanceItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadGuidance() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (!profile) {
        setLoading(false);
        return;
      }

      // Session cache: same profile signals => identical cached guidance, no
      // re-call of the 30-40s AI rating when navigating back and forth.
      const guidanceKey = `guidance:${profile.qualitative_interests?.join(",") ?? ""}|${profile.hobbies?.join(",") ?? ""}|${profile.twelfth_agg ?? 0}|${profile.tenth_pct ?? 0}|${profile.pcm_pct ?? 0}|${profile.pcb_pct ?? 0}|${JSON.stringify(profile.questionnaire_vector ?? {})}|${profile.confirmed_stream ?? ""}`;
      const cached = getSessionCache<StreamGuidanceItem[]>(guidanceKey);
      if (cached && cached.length > 0) {
        setStreams(cached);
        setLoading(false);
        return;
      }

      try {
        const res = await fetch("/api/matching", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ colleges: [], scholarships: [] }),
        });

        if (!res.ok) {
          setError("Could not load guidance right now. Please try again.");
          setLoading(false);
          return;
        }

        const data = await res.json();
        if (Array.isArray(data.streamGuidance) && data.streamGuidance.length > 0) {
          setStreams(data.streamGuidance);
          setSessionCache(guidanceKey, data.streamGuidance, 30 * 60 * 1000); // 30-min TTL
        }
      } catch {
        setError("Could not reach the guidance service. Please try again.");
      }

      setLoading(false);
    }
    loadGuidance();
  }, [supabase]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="text-sm font-medium text-muted-foreground uppercase tracking-widest">
          Analyzing your profile across all streams...
        </p>
      </div>
    );
  }

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };
  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  // The narrowing page expects the top candidate stream KEYS (not labels).
  const topStreamKeys = streams.slice(0, 2).map((s) => s.streamKey).join(",");

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="max-w-4xl space-y-8 pb-12"
    >
      <motion.div variants={item} className="mb-4">
        <SectionBadge label="Stream Analysis" className="mb-4" />
        <h1 className="text-3xl font-sans font-bold text-foreground tracking-tight">AI Career Guidance</h1>
        <p className="text-lg text-muted-foreground mt-2 font-light">
          Every stream, rated against your profile — with honest reasoning you can take to a parent.
        </p>
      </motion.div>

      {error ? (
        <motion.div variants={item} className="sl-card p-8 text-center border border-destructive/30">
          <p className="text-destructive mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="sl-btn-primary px-6 py-3"
          >
            Try Again
          </button>
        </motion.div>
      ) : streams.length > 0 ? (
        <>
          <motion.div variants={item} className="sl-card p-6 border-t-2 border-t-primary/20 mb-2">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-none bg-secondary border border-border flex items-center justify-center text-primary">
                <ThumbsUp size={18} />
              </div>
              <h3 className="font-semibold font-sans text-foreground">How it&apos;s calculated</h3>
            </div>
            <ul className="space-y-3 mt-4 text-zinc-300 font-mono text-sm">
              <li className="flex gap-2">
                <span className="font-bold text-foreground">60%</span>
                <span>Academic scores and subject performance</span>
              </li>
              <li className="flex gap-2">
                <span className="font-bold text-foreground">40%</span>
                <span>Stated interests, hobbies, and questionnaire signals</span>
              </li>
            </ul>
          </motion.div>

          <div className="space-y-4">
            {streams.map((stream, i) => (
              <motion.div variants={item} key={stream.streamKey}>
                <div className={`sl-card relative overflow-hidden ${i === 0 ? "border-t-4 border-t-primary" : ""}`}>
                  <div className="p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-3">
                        {i === 0 && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-none bg-primary/10 text-primary text-xs font-bold uppercase tracking-widest">
                            <Sparkles size={12} /> Top Fit
                          </span>
                        )}
                        <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                          Rank #{i + 1}
                        </span>
                      </div>
                      <h2 className="text-2xl font-sans font-bold text-foreground mb-2 tracking-tight">
                        {stream.streamName}
                      </h2>
                      <p className="text-muted-foreground leading-relaxed">
                        {stream.plainLanguageReason}
                      </p>
                    </div>

                    <div className="flex flex-col items-center justify-center md:w-36 shrink-0">
                      <div className="relative w-28 h-28">
                        <svg viewBox="0 0 36 36" className="w-28 h-28 -rotate-90">
                          <path
                            className="text-zinc-800 fill-none stroke-current stroke-[3]"
                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                          />
                          <motion.path
                            className="text-emerald-500 fill-none stroke-current stroke-[3] stroke-linecap-square"
                            strokeDasharray="100"
                            initial={{ strokeDashoffset: 100 }}
                            animate={{ strokeDashoffset: 100 - stream.fitScorePercentage }}
                            transition={{ duration: 1.2, ease: "easeOut", delay: 0.2 }}
                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                          />
                        </svg>
                        {/* Percentage centered absolutely over the ring */}
                        <span className="absolute inset-0 flex items-center justify-center font-bold font-sans text-lg text-foreground">
                          {stream.fitScorePercentage}%
                        </span>
                      </div>
                      <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground mt-1">fit score</p>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          <motion.div variants={item} className="flex flex-col sm:flex-row gap-3 pt-4">
            <Link
              href={`/guidance/narrowing?streams=${encodeURIComponent(topStreamKeys)}`}
              className="sl-btn-primary inline-flex items-center justify-center gap-2 px-8 py-4 text-sm"
            >
              Narrow down my top {streams.length >= 2 ? 2 : 1} streams
              <ArrowRight size={18} />
            </Link>
          </motion.div>
        </>
      ) : (
        <motion.div variants={item} className="sl-card p-12 text-center max-w-2xl mx-auto border border-border">
          <div className="w-20 h-20 bg-secondary border border-border rounded-none flex items-center justify-center mx-auto mb-6 text-primary">
            <BrainCircuit size={32} />
          </div>
          <h2 className="text-2xl font-sans font-bold text-foreground mb-3 tracking-tight">No guidance ready yet</h2>
          <p className="text-muted-foreground mb-8 text-lg font-light">
            Complete your profile and add your interests to get every stream rated against your profile.
          </p>
          <Link
            href="/profile"
            className="sl-btn-primary inline-flex items-center gap-2 px-8 py-4 text-sm"
          >
            Go to Profile
            <ArrowRight size={20} />
          </Link>
        </motion.div>
      )}
    </motion.div>
  );
}
