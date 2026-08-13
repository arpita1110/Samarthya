"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { ErrorBoundary } from "@/components/error-boundary";
import { Loader2, Gift, CheckCircle2, XCircle, FileText, ArrowRight, AlertCircle } from "lucide-react";
import { motion } from "framer-motion";
import Link from "next/link";
import type { ScholarshipScheme } from "@/lib/matching-engine";
import { evaluateScholarshipEligibility } from "@/lib/matching-engine";
import { getSessionCache, setSessionCache } from "@/lib/session-cache";
import { SectionBadge } from "@/components/sl-motifs";

export default function ScholarshipsPage() {
  return (
    <ErrorBoundary>
      <ScholarshipsContent />
    </ErrorBoundary>
  );
}

function ScholarshipsContent() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [liveSearching, setLiveSearching] = useState(false);
  const [scholarships, setScholarships] = useState<ScholarshipScheme[]>([]);
  const [profile, setProfile] = useState<{
    twelfthAgg: number;
    familyIncomeLpa: number;
    stateDomicile: string;
    category: "General" | "OBC" | "SC" | "ST" | "EWS";
  } | null>(null);

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: p } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (!p) {
        setLoading(false);
        return;
      }

      setProfile({
        twelfthAgg: Number(p.twelfth_agg),
        familyIncomeLpa: Number(p.family_income_lpa),
        stateDomicile: p.state_domicile,
        category:
          p.category === "OBC" || p.category === "SC" || p.category === "ST" || p.category === "EWS"
            ? p.category
            : "General",
      });

      // 1. Curated, admin-verified scholarships from the DB — shown immediately.
      const { data: sch } = await supabase.from("scholarships").select("*");
      const curated: ScholarshipScheme[] = (sch || []).map((s: Record<string, unknown>) => ({
        scholarshipId: s.id as string,
        title: s.title as string,
        minTwelfthPct: Number(s.min_twelfth_pct),
        maxAnnualIncomeLpa: s.max_income_lpa ? Number(s.max_income_lpa) : null,
        eligibleCategories: s.eligible_categories as string[] | null,
        eligibleStates: s.eligible_states as string[] | null,
        annualDisbursementAmount: Number(s.annual_amount),
        verified: (s.verified as boolean) ?? true,
        sourceUrl: (s.source_url as string) ?? null,
        lastVerifiedAt: s.last_verified_at ? String(s.last_verified_at) : null,
      }));
      setScholarships(curated);
      setLiveSearching(true);
      setLoading(false);

      // 2. Live scholarships via Claude web_search (slow — 30-90s) merged in
      //    when they arrive, so the page never blocks on the web search.
      //    Session-cached by profile key so back-and-forth navigation doesn't
      //    re-run the research (cleared when the tab closes).
      const liveKey = `scholarships:${p.category}:${p.family_income_lpa}:${p.state_domicile}:${p.confirmed_stream ?? ""}`;
      let liveScholarships: ScholarshipScheme[] = getSessionCache(liveKey) ?? [];
      if (liveScholarships.length === 0) {
        try {
          const res = await fetch("/api/scholarships-research", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({}),
          });
          if (res.ok) {
            const data = await res.json();
            liveScholarships = (data.scholarships || []).map((s: Record<string, unknown>) => ({
              scholarshipId: (s.scholarshipId as string) ?? crypto.randomUUID(),
              title: s.title as string,
              minTwelfthPct: Number(s.minTwelfthPct ?? 0),
              maxAnnualIncomeLpa: s.maxAnnualIncomeLpa ? Number(s.maxAnnualIncomeLpa) : null,
              eligibleCategories: (s.eligibleCategories as string[] | null) ?? null,
              eligibleStates: (s.eligibleStates as string[] | null) ?? null,
              annualDisbursementAmount: Number(s.annualDisbursementAmount ?? 0),
              sourceUrl: (s.sourceUrl as string) ?? null,
              verified: false,
            }));
            if (liveScholarships.length > 0) {
              setSessionCache(liveKey, liveScholarships, 30 * 60 * 1000); // 30-min TTL
            }
          }
        } catch {
          // Live search optional — curated DB already shown.
        }
      }

      // Merge live results into the curated list (live first, dedup by title).
      if (liveScholarships.length > 0) {
        const liveTitles = new Set(liveScholarships.map((s) => s.title.toLowerCase()));
        setScholarships((prev) => [
          ...liveScholarships,
          ...prev.filter((s) => !liveTitles.has(s.title.toLowerCase())),
        ]);
      }
      setLiveSearching(false);
    }
    load();
  }, [supabase]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="text-sm font-medium text-muted-foreground uppercase tracking-widest">
          Loading Scholarships...
        </p>
      </div>
    );
  }

  const formatINR = (amount: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);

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

  const eligibleCount = scholarships.filter(sch => {
    if (!profile) return false;
    const eligibility = evaluateScholarshipEligibility(
      {
        studentId: "0",
        academicMarks: { tenthPercentage: 0, twelfthAggregate: profile.twelfthAgg },
        qualitativeInterests: [],
        hobbies: [],
        category: profile.category,
        gender: "other",
        annualFamilyIncomeLpa: profile.familyIncomeLpa,
        stateDomicile: profile.stateDomicile,
        preferredDistricts: [],
        entranceExams: [],
      },
      sch
    );
    return eligibility.isEligible;
  }).length;

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12">
      <div className="mb-8">
        <SectionBadge label="Scholarship Match" className="mb-4" />
        <h1 className="text-3xl font-sans font-bold text-foreground tracking-tight">Scholarship Matching</h1>
        <p className="text-lg text-muted-foreground mt-2 font-light">
          Scholarships determined by your marks, income, category, and state. No AI guessing — pure eligibility rules.
        </p>
        {liveSearching && (
          <div className="mt-4 inline-flex items-center gap-2 px-3 py-2 rounded-none bg-primary/10 border border-primary/20 text-primary text-sm font-medium">
            <Loader2 className="h-4 w-4 animate-spin" />
            Searching the live web for more scholarships you may qualify for…
          </div>
        )}
      </div>

      {!profile ? (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="sl-card p-12 flex flex-col items-center justify-center text-center border-dashed border-2 border-border bg-transparent"
        >
          <div className="w-20 h-20 bg-secondary border border-border rounded-none flex items-center justify-center mb-6 text-muted-foreground">
            <FileText size={32} />
          </div>
          <h2 className="text-2xl font-sans font-bold text-foreground mb-3 tracking-tight">Profile Incomplete</h2>
          <p className="text-muted-foreground max-w-md mb-8 font-light">
            We need your academic details, category, and income to match you with scholarships.
          </p>
          <Link 
            href="/profile"
            className="sl-btn-primary inline-flex items-center gap-2 px-8 py-4 text-sm"
          >
            Complete Profile
            <ArrowRight size={20} />
          </Link>
        </motion.div>
      ) : scholarships.length === 0 ? (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="sl-card p-12 flex flex-col items-center justify-center text-center border-dashed border-2 border-border bg-transparent"
        >
          <div className="w-20 h-20 bg-secondary border border-border rounded-none flex items-center justify-center mb-6 text-muted-foreground">
            <Gift size={32} />
          </div>
          <h2 className="text-2xl font-sans font-bold text-foreground mb-3 tracking-tight">No scholarships found</h2>
          <p className="text-muted-foreground max-w-md font-light">
            Scholarship data will appear here once added by an admin or sourced from research.
          </p>
        </motion.div>
      ) : (
        <>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-center gap-3 px-5 py-4 bg-primary/10 border border-primary/20 rounded-none mb-6"
          >
            <div className="w-10 h-10 rounded-none bg-primary text-primary-foreground flex items-center justify-center font-bold shadow-lg shadow-primary/20">
              {eligibleCount}
            </div>
            <p className="font-medium text-foreground">
              You are eligible for <span className="font-bold text-primary">{eligibleCount}</span> out of {scholarships.length} scholarships based on your profile.
            </p>
          </motion.div>

          <motion.div 
            variants={container}
            initial="hidden"
            animate="show"
            className="grid grid-cols-1 md:grid-cols-2 gap-6"
          >
            {scholarships.map((sch) => {
              const eligibility = evaluateScholarshipEligibility(
                {
                  studentId: "00000000-0000-0000-0000-000000000000",
                  academicMarks: {
                    tenthPercentage: 0,
                    twelfthAggregate: profile.twelfthAgg,
                  },
                  qualitativeInterests: [],
                  hobbies: [],
                  category: profile.category as "General" | "OBC" | "SC" | "ST" | "EWS",
                  gender: "other",
                  annualFamilyIncomeLpa: profile.familyIncomeLpa,
                  stateDomicile: profile.stateDomicile,
                  preferredDistricts: [],
                  entranceExams: [],
                },
                sch
              );

              return (
                <motion.div variants={item} key={sch.scholarshipId} className="relative h-full">
                  <div className={`absolute -inset-1 rounded-none blur-sm opacity-30 z-0 ${
                    eligibility.isEligible ? "bg-gradient-to-r from-green-500/20 to-emerald-500/20" : ""
                  }`} />
                  
                  <div className={`relative z-10 h-full flex flex-col sl-card overflow-hidden transition-all ${
                    eligibility.isEligible 
                      ? "border-green-500/40 hover:border-green-500/60 hover:shadow-lg hover:shadow-green-500/10" 
                      : "border-border hover:border-muted-foreground/40 opacity-80"
                  }`}>
                    <div className={`p-6 border-b ${eligibility.isEligible ? "bg-green-500/5 border-green-500/20" : "bg-background border-border"}`}>
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h3 className="font-sans font-bold text-xl text-foreground mb-1 leading-tight tracking-tight">
                            {sch.title}
                          </h3>
                          {sch.verified ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-green-500 mb-2">
                              <CheckCircle2 size={12} /> Verified by our team
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-400 mb-2">
                              <AlertCircle size={12} /> Unverified — confirm details on the official portal before relying on this
                            </span>
                          )}
                          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-none bg-background border border-border text-sm font-medium text-foreground mt-2">
                            <Gift size={14} className="text-primary" />
                            {formatINR(sch.annualDisbursementAmount)} / year
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="p-6 flex-grow flex flex-col justify-between bg-background">
                      <div className="space-y-4 mb-6">
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <p className="text-muted-foreground mb-0.5 text-xs font-bold uppercase tracking-wider">Min 12th Score</p>
                            <p className="font-medium text-foreground">{sch.minTwelfthPct}%</p>
                          </div>
                          <div>
                            <p className="text-muted-foreground mb-0.5 text-xs font-bold uppercase tracking-wider">Max Income</p>
                            <p className="font-medium text-foreground">{sch.maxAnnualIncomeLpa ? `${sch.maxAnnualIncomeLpa} LPA` : "No limit"}</p>
                          </div>
                          <div className="col-span-2">
                            <p className="text-muted-foreground mb-0.5 text-xs font-bold uppercase tracking-wider">Eligible Categories</p>
                            <p className="font-medium text-foreground">{sch.eligibleCategories ? sch.eligibleCategories.join(", ") : "All Categories"}</p>
                          </div>
                          <div className="col-span-2">
                            <p className="text-muted-foreground mb-0.5 text-xs font-bold uppercase tracking-wider">Eligible States</p>
                            <p className="font-medium text-foreground">{sch.eligibleStates ? sch.eligibleStates.join(", ") : "All India"}</p>
                          </div>
                        </div>
                      </div>
                      
                      <div className={`mt-auto flex items-center gap-3 p-4 rounded-none border ${
                        eligibility.isEligible 
                          ? "bg-green-500/10 border-green-500/20" 
                          : "bg-red-500/10 border-red-500/20"
                      }`}>
                        <div className={`shrink-0 flex items-center justify-center w-8 h-8 rounded-none ${
                          eligibility.isEligible ? "bg-green-500/20 text-green-500" : "bg-red-500/20 text-red-500"
                        }`}>
                          {eligibility.isEligible ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                        </div>
                        <p className={`text-sm font-medium ${
                          eligibility.isEligible ? "text-green-500" : "text-red-500"
                        }`}>
                          {eligibility.isEligible 
                            ? "You are eligible to apply for this scholarship." 
                            : eligibility.disqualificationReason}
                        </p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </>
      )}
    </div>
  );
}
