"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { ErrorBoundary } from "@/components/error-boundary";
import { Loader2, Award, Sparkles, Scale } from "lucide-react";
import { CostCalculatorTable } from "@/components/cost-calculator-table";
import type { CollegeCourse, ScholarshipScheme, FinalRecommendation } from "@/lib/matching-engine";
import { motion } from "framer-motion";
import { SectionBadge } from "@/components/sl-motifs";

export default function ComparePage() {
  return (
    <ErrorBoundary>
      <CompareContent />
    </ErrorBoundary>
  );
}

function CompareContent() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [recommendations, setRecommendations] = useState<FinalRecommendation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [appliedByCollege, setAppliedByCollege] = useState<Record<string, string[]>>({});

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (!profile) {
        setLoading(false);
        return;
      }

      const { data: dbColleges } = await supabase.from("colleges").select("*");
      const { data: dbScholarships } = await supabase.from("scholarships").select("*");

      // Prefer the 3 (college + department) pairs the student shortlisted on
      // the colleges page; fall back to the curated DB if none saved.
      const shortlisted = Array.isArray(profile.shortlisted_colleges) ? profile.shortlisted_colleges : [];
      // collegeId -> scholarship titles the user explicitly toggled before
      // shortlisting. Loaded from the shortlist rows (and sessionStorage as a
      // rehydration fallback), so ONLY those scholarships are pre-applied on
      // the recommendation cards.
      const sessionApplied: Record<string, string[]> = (() => {
        if (typeof window === "undefined") return {};
        try {
          const raw = window.sessionStorage.getItem("samarthya:appliedScholarships");
          return raw ? (JSON.parse(raw) as Record<string, string[]>) : {};
        } catch {
          return {};
        }
      })();
      const appliedMap: Record<string, string[]> = {};
      const colleges: CollegeCourse[] = shortlisted.length > 0
        ? (shortlisted as unknown[]).map((c) => {
            const row = c as Record<string, unknown>;
            const id = (row.collegeId as string) ?? (row.id as string) ?? "";
            const titles = Array.isArray(row.appliedScholarshipTitles)
              ? (row.appliedScholarshipTitles as string[])
              : (sessionApplied[id] ?? []);
            appliedMap[id] = titles;
            return {
              collegeId: id,
              collegeName: (row.collegeName as string) ?? (row.name as string) ?? "",
              district: (row.district as string) ?? "",
              courseCode: (row.courseCode as string) ?? (row.course_code as string) ?? "",
              department: (row.department as string) ?? undefined,
              annualTuitionFee: Number(row.annualTuitionFee ?? row.annual_tuition ?? 0),
              historicalCutoffPct: Number(row.historicalCutoffPct ?? row.historical_cutoff_pct ?? 0),
              admissionCriteria: Array.isArray(row.admissionCriteria) ? (row.admissionCriteria as { exam: string; cutoffRank: number | null; category?: string | null; domicileType?: string | null; notes?: string }[]) : [],
              institutionType: (row.institutionType as "co-ed" | "women-only" | "men-only") ?? "co-ed",
              sourceUrl: (row.sourceUrl as string) ?? null,
            };
          })
        : (dbColleges || []).map((c: Record<string, unknown>) => ({
            collegeId: c.id as string,
            collegeName: c.name as string,
            district: c.district as string,
            courseCode: c.course_code as string,
            department: (c.department as string) ?? undefined,
            annualTuitionFee: Number(c.annual_tuition),
            historicalCutoffPct: Number(c.historical_cutoff_pct),
          }));

      // Prefer the student's per-user scholarship cache (live-researched, applies
      // to THIS student); fall back to the curated DB if the cache is empty.
      setAppliedByCollege(appliedMap);
      const cached = Array.isArray(profile.scholarships_cache) ? profile.scholarships_cache : [];
      const scholarships: ScholarshipScheme[] = cached.length > 0
        ? (cached as Record<string, unknown>[]).map((s) => ({
            scholarshipId: (s.scholarshipId as string) ?? crypto.randomUUID(),
            title: s.title as string,
            minTwelfthPct: Number(s.minTwelfthPct ?? 0),
            maxAnnualIncomeLpa: s.maxAnnualIncomeLpa ? Number(s.maxAnnualIncomeLpa) : null,
            eligibleCategories: (s.eligibleCategories as string[] | null) ?? null,
            eligibleStates: (s.eligibleStates as string[] | null) ?? null,
            annualDisbursementAmount: Number(s.annualDisbursementAmount ?? 0),
            verified: (s.verified as boolean) ?? false,
          }))
        : (dbScholarships || []).map((s: Record<string, unknown>) => ({
            scholarshipId: s.id as string,
            title: s.title as string,
            minTwelfthPct: Number(s.min_twelfth_pct),
            maxAnnualIncomeLpa: s.max_income_lpa ? Number(s.max_income_lpa) : null,
            eligibleCategories: s.eligible_categories as string[] | null,
            eligibleStates: s.eligible_states as string[] | null,
            annualDisbursementAmount: Number(s.annual_amount),
          }));

      const res = await fetch("/api/matching", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ colleges, scholarships }),
      });

      if (!res.ok) {
        setError("Could not compute recommendations right now. Please try again.");
        setLoading(false);
        return;
      }

      const data = await res.json();
      setRecommendations(data.recommendations);

      setLoading(false);
    }
    load();
  }, [supabase]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="text-sm font-medium text-muted-foreground uppercase tracking-widest">
          Analyzing Options...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="premium-card p-8 md:p-12 text-center"
      >
        <h2 className="font-sans text-2xl font-semibold mb-3">Could not load recommendations</h2>
        <p className="text-muted-foreground max-w-md mx-auto mb-6">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="px-6 py-3 bg-primary text-primary-foreground rounded-none font-medium"
        >
          Try Again
        </button>
      </motion.div>
    );
  }

  if (!recommendations || (!recommendations.topMatch && !recommendations.bestValue && !recommendations.bestFitBalance)) {
    return (
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="premium-card p-8 md:p-12 text-center"
      >
        <div className="w-16 h-16 bg-secondary text-primary rounded-none flex items-center justify-center mx-auto mb-6">
          <Award size={32} />
        </div>
        <h2 className="font-sans text-2xl font-semibold mb-3">No recommendations yet</h2>
        <p className="text-muted-foreground max-w-md mx-auto leading-relaxed">
          Add colleges to your shortlist and complete your profile to see final recommendations.
          You will see up to 3 choices: your Top Match, the Best Alternative Value, and a Best Fit Balance option.
        </p>
      </motion.div>
    );
  }

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.2, delayChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 70, damping: 15 } }
  };

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-8 pb-12"
    >
      <motion.div variants={itemVariants} className="border-b border-border pb-6">
        <SectionBadge label="Final Analysis" className="mb-4" />
        <h1 className="font-sans text-4xl font-bold text-foreground">Final Recommendation</h1>
        <p className="text-lg text-muted-foreground mt-2">
          Up to 3 personalized choices, based on eligibility and net cost.
        </p>
      </motion.div>

      {recommendations.topMatch && (
        <motion.div variants={itemVariants}>
          <div className="premium-card overflow-hidden border-t-4 border-t-primary">
            <div className="p-6 md:p-8 border-b border-border bg-secondary/30 relative overflow-hidden">
              <div className="absolute -right-12 -top-12 text-primary opacity-5">
                <Award size={200} />
              </div>
              <div className="relative z-10">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-none bg-primary/10 text-primary font-bold text-xs uppercase tracking-wider mb-4">
                  <Award size={16} />
                  Top Match
                </div>
                <h2 className="font-sans text-3xl font-semibold text-foreground mb-2">
                  {recommendations.topMatch.college.collegeName}
                </h2>
                <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted-foreground font-medium">
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-none bg-primary/40"></span>
                    {recommendations.topMatch.college.courseCode}
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-none bg-primary/40"></span>
                    {recommendations.topMatch.college.district}
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-none bg-accent/60"></span>
                    Cutoff: {recommendations.topMatch.college.historicalCutoffPct}%
                  </span>
                </div>
              </div>
            </div>
            <div className="p-6 md:p-8">
              <CostCalculatorTable
                collegeName={recommendations.topMatch.college.collegeName}
                netCost={recommendations.topMatch.netCostMatrix}
                collegeGross={recommendations.topMatch.college.annualTuitionFee}
                preSelectedTitles={appliedByCollege[recommendations.topMatch.college.collegeId] ?? []}
              />
            </div>
          </div>
        </motion.div>
      )}

      {recommendations.bestValue && (
        <motion.div variants={itemVariants}>
          <div className="premium-card overflow-hidden border-t-4 border-t-accent">
            <div className="p-6 md:p-8 border-b border-border bg-secondary/30 relative overflow-hidden">
              <div className="absolute -right-12 -top-12 text-accent opacity-5">
                <Sparkles size={200} />
              </div>
              <div className="relative z-10">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-none bg-accent/10 text-accent font-bold text-xs uppercase tracking-wider mb-4">
                  <Sparkles size={16} />
                  Best Alternative Value
                </div>
                <h2 className="font-sans text-3xl font-semibold text-foreground mb-2">
                  {recommendations.bestValue.college.collegeName}
                </h2>
                <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted-foreground font-medium">
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-none bg-accent/40"></span>
                    {recommendations.bestValue.college.department || recommendations.bestValue.college.courseCode}
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-none bg-accent/40"></span>
                    {recommendations.bestValue.college.district}
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-none bg-primary/60"></span>
                    Cutoff: {recommendations.bestValue.college.historicalCutoffPct}%
                  </span>
                </div>
              </div>
            </div>
            <div className="p-6 md:p-8">
              <CostCalculatorTable
                collegeName={recommendations.bestValue.college.collegeName}
                netCost={recommendations.bestValue.netCostMatrix}
                collegeGross={recommendations.bestValue.college.annualTuitionFee}
                preSelectedTitles={appliedByCollege[recommendations.bestValue.college.collegeId] ?? []}
              />
            </div>
          </div>
        </motion.div>
      )}

      {recommendations.bestFitBalance && (
        <motion.div variants={itemVariants}>
          <div className="premium-card overflow-hidden border-t-4 border-t-secondary-foreground/40">
            <div className="p-6 md:p-8 border-b border-border bg-secondary/30 relative overflow-hidden">
              <div className="absolute -right-12 -top-12 text-muted-foreground opacity-5">
                <Scale size={200} />
              </div>
              <div className="relative z-10">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-none bg-secondary text-foreground font-bold text-xs uppercase tracking-wider mb-4">
                  <Scale size={16} />
                  Best Fit Balance
                </div>
                <h2 className="font-sans text-3xl font-semibold text-foreground mb-2">
                  {recommendations.bestFitBalance.college.collegeName}
                </h2>
                <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted-foreground font-medium">
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-none bg-muted-foreground/40"></span>
                    {recommendations.bestFitBalance.college.department || recommendations.bestFitBalance.college.courseCode}
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-none bg-muted-foreground/40"></span>
                    {recommendations.bestFitBalance.college.district}
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-none bg-primary/60"></span>
                    Cutoff: {recommendations.bestFitBalance.college.historicalCutoffPct}%
                  </span>
                </div>
                <p className="text-sm text-muted-foreground mt-3">
                  A balanced third option — strong academic fit at a reasonable net cost.
                </p>
              </div>
            </div>
            <div className="p-6 md:p-8">
              <CostCalculatorTable
                collegeName={recommendations.bestFitBalance.college.collegeName}
                netCost={recommendations.bestFitBalance.netCostMatrix}
                collegeGross={recommendations.bestFitBalance.college.annualTuitionFee}
                preSelectedTitles={appliedByCollege[recommendations.bestFitBalance.college.collegeId] ?? []}
              />
            </div>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
