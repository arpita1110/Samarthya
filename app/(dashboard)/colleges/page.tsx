"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ErrorBoundary } from "@/components/error-boundary";
import { CostCalculatorTable } from "@/components/cost-calculator-table";
import { Loader2, Search, MapPin, CheckCircle2, XCircle, Building2, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import type { CollegeCourse, ScholarshipScheme, CollegeMatchResult } from "@/lib/matching-engine";
import { getSessionCache, setSessionCache } from "@/lib/session-cache";
import { SectionBadge } from "@/components/sl-motifs";

export default function CollegesPage() {
  return (
    <ErrorBoundary>
      <CollegesContent />
    </ErrorBoundary>
  );
}

function CollegesContent() {
  const router = useRouter();
  const supabase = createClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [matches, setMatches] = useState<CollegeMatchResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [selected, setSelected] = useState<CollegeMatchResult[]>([]);
  const [saving, setSaving] = useState(false);
  // collegeId -> scholarship titles the user explicitly toggled on. Persisted
  // with the shortlist so the final recommendation applies ONLY these.
  const [appliedScholarships, setAppliedScholarships] = useState<Record<string, string[]>>({});
  const autoSearched = useRef(false);
  // Guards against racing searches: only the LATEST search's results render,
  // so an old slow response can never overwrite a newer one (or flash a
  // partial list before the full pipeline completes).
  const searchSeq = useRef(0);

  function handleAppliedChange(collegeId: string, titles: string[]) {
    setAppliedScholarships((prev) => ({ ...prev, [collegeId]: titles }));
  }

  // Auto-search on first load using the student's confirmed specialization /
  // stream + preferred city, so colleges appear without the student having to
  // type a query first (the full profile is already built by this stage).
  useEffect(() => {
    if (autoSearched.current) return;
    autoSearched.current = true;
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data: p } = await supabase
        .from("profiles")
        .select("confirmed_stream, confirmed_specialization, preferred_education_city")
        .eq("id", user.id)
        .single();
      if (!p) return;
      // Build a clean search query from the chosen specialization + preferred
      // city. The specialization already implies the stream, so we don't add
      // the stream (it was producing noise like "technical engineering").
      // Multiple specializations (e.g. "CSE, ECE") become "CSE and ECE" so the
      // engine searches BOTH departments in one pass.
      const spec = (p.confirmed_specialization as string) || null;
      const specQuery = spec
        ? spec.split(",").map((s) => s.trim()).filter(Boolean).join(" and ")
        : null;
      const city = p.preferred_education_city ? `in ${p.preferred_education_city}` : null;
      const parts = [specQuery, "colleges", city].filter(Boolean);
      if (parts.length <= 1) return; // no profile signal yet — let the student search manually
      const q = parts.join(" ");
      setSearchQuery(q);
      handleSearch(q);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load the student's per-user scholarships. Order: sessionStorage (shared
  // with the scholarships page, so a prior visit this session is reused) → the
  // per-user DB cache → live web-search research (which also persists to the DB
  // cache). This way scholarship research runs at most once per session/profile.
  async function loadScholarships(): Promise<ScholarshipScheme[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];
    const { data: p } = await supabase
      .from("profiles")
      .select("scholarships_cache, category, family_income_lpa, state_domicile, confirmed_stream")
      .eq("id", user.id)
      .single();

    const mapRow = (s: Record<string, unknown>): ScholarshipScheme => ({
      scholarshipId: (s.scholarshipId as string) ?? crypto.randomUUID(),
      title: s.title as string,
      minTwelfthPct: Number(s.minTwelfthPct ?? 0),
      maxAnnualIncomeLpa: s.maxAnnualIncomeLpa ? Number(s.maxAnnualIncomeLpa) : null,
      eligibleCategories: (s.eligibleCategories as string[] | null) ?? null,
      eligibleStates: (s.eligibleStates as string[] | null) ?? null,
      annualDisbursementAmount: Number(s.annualDisbursementAmount ?? 0),
      verified: (s.verified as boolean) ?? false,
      sourceUrl: (s.sourceUrl as string) ?? null,
    });

    // 1. Session cache (shared key with the scholarships page).
    const liveKey = `scholarships:${p?.category ?? ""}:${p?.family_income_lpa ?? ""}:${p?.state_domicile ?? ""}:${p?.confirmed_stream ?? ""}`;
    const cached = getSessionCache<ScholarshipScheme[]>(liveKey);
    if (cached && cached.length > 0) return cached;

    // 2. Per-user DB cache (populated by a prior /api/scholarships-research).
    let rows: unknown[] = Array.isArray(p?.scholarships_cache) ? p.scholarships_cache : [];
    if (rows.length === 0) {
      // 3. Live research (persists to DB cache; also cache in-session).
      try {
        const res = await fetch("/api/scholarships-research", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        });
        if (res.ok) {
          const data = await res.json();
          rows = data.scholarships || [];
        }
      } catch {
        // Fall back to empty (no net-cost deductions) — honest.
      }
    }

    const mapped = (rows as Record<string, unknown>[]).map(mapRow);
    if (mapped.length > 0) setSessionCache(liveKey, mapped, 30 * 60 * 1000);
    return mapped;
  }

  function toggleSelected(match: CollegeMatchResult) {
    setSelected((prev) => {
      const exists = prev.some(
        (m) => m.college.collegeId === match.college.collegeId
      );
      if (exists) {
        return prev.filter((m) => m.college.collegeId !== match.college.collegeId);
      }
      // Cap at 3 chosen (college, department) pairs.
      if (prev.length >= 3) return prev;
      return [...prev, match];
    });
  }

  async function handleSeeFinalOptions() {
    if (selected.length === 0) return;
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setSaving(false);
      return;
    }
    const shortlist = selected.map((m) => ({
      collegeId: m.college.collegeId,
      collegeName: m.college.collegeName,
      district: m.college.district,
      courseCode: m.college.courseCode,
      department: m.college.department,
      annualTuitionFee: m.college.annualTuitionFee,
      historicalCutoffPct: m.college.historicalCutoffPct,
      admissionCriteria: m.college.admissionCriteria ?? [],
      institutionType: m.college.institutionType ?? "co-ed",
      sourceUrl: m.college.sourceUrl,
      // Only the scholarships this user explicitly toggled on for THIS college.
      appliedScholarshipTitles: appliedScholarships[m.college.collegeId] ?? [],
    }));
    // Mirror the explicit selections into sessionStorage so the final
    // recommendation page can re-hydrate them even on a fresh load.
    if (typeof window !== "undefined") {
      try {
        window.sessionStorage.setItem(
          "samarthya:appliedScholarships",
          JSON.stringify(
            Object.fromEntries(
              selected.map((m) => [m.college.collegeId, appliedScholarships[m.college.collegeId] ?? []])
            )
          )
        );
      } catch {
        // sessionStorage best-effort
      }
    }
    const { error: upsertError } = await supabase
      .from("profiles")
      .upsert({ id: user.id, shortlisted_colleges: shortlist, current_step: 6 });
    if (upsertError) {
      console.error("Shortlist save failed:", upsertError.message);
      setError("Could not save your selections. Please try again.");
      setSaving(false);
      return;
    }
    router.push("/colleges/compare");
    setSaving(false);
  }

  async function handleSearch(overrideQuery?: string) {
    const query = (overrideQuery ?? searchQuery).trim();
    if (!query) return;

    // Newest search wins: bump the sequence and clear stale results so the
    // previous search's cards never linger under a fresh search.
    const seq = ++searchSeq.current;
    setSearching(true);
    setError(null);
    setHasSearched(true);
    setMatches([]);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Session-cache the FULL ranked pipeline (not just research) by query so
      // back-and-forth navigation renders the identical complete list
      // instantly — never a partial re-fetch.
      const cacheKey = `colleges:${query}`;
      const cachedRanked = getSessionCache<{ matches: CollegeMatchResult[] }>(cacheKey);
      if (cachedRanked && Array.isArray(cachedRanked.matches)) {
        if (searchSeq.current !== seq) return; // a newer search superseded us
        setMatches(cachedRanked.matches);
        setSearching(false);
        return;
      }

      let researchData: { colleges?: CollegeCourse[]; searchSummary?: string } | null = getSessionCache<{ colleges?: CollegeCourse[]; searchSummary?: string }>(`colleges-research:${query}`);

      if (!researchData) {
        const researchRes = await fetch("/api/research", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query, userId: user.id }),
        });

        if (!researchRes.ok) {
          if (searchSeq.current === seq) {
            const err = await researchRes.json();
            setError(err.error || "Research failed");
          }
          setSearching(false);
          return;
        }

        researchData = await researchRes.json();
        if (researchData && researchData.colleges && researchData.colleges.length > 0) {
          setSessionCache(`colleges-research:${query}`, researchData, 30 * 60 * 1000); // 30-min TTL
        }
      }

      const colleges: CollegeCourse[] = researchData?.colleges || [];

      if (colleges.length === 0) {
        if (searchSeq.current === seq) {
          setMatches([]);
          setError(researchData?.searchSummary || "No verified colleges found for this search. Try a broader query (e.g. drop the city or the course code).");
        }
        setSearching(false);
        return;
      }

      // Scholarships: use the student's per-user cache (populated during the
      // flow via live web-search research), so net-cost reflects scholarships
      // that actually apply to THIS student — not the generic curated table.
      const scholarships = await loadScholarships();

      const matchRes = await fetch("/api/matching", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ colleges, scholarships }),
      });

      if (!matchRes.ok) {
        if (searchSeq.current === seq) {
          setError("Could not rank colleges against your profile right now. Please try again.");
        }
        setSearching(false);
        return;
      }

      const matchData = await matchRes.json();
      const ranked: CollegeMatchResult[] = matchData.matches || [];

      // Only the LATEST search may render — atomic swap prevents partial lists.
      if (searchSeq.current !== seq) return;

      setMatches(ranked);
      // Persist the complete ranked result so re-visits skip the entire
      // pipeline (research + matching) for this session.
      setSessionCache(cacheKey, { matches: ranked }, 30 * 60 * 1000);
    } catch {
      if (searchSeq.current === seq) {
        setError("Search failed. Please try again.");
      }
    } finally {
      setSearching(false);
    }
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

  return (
    <div className="max-w-5xl mx-auto pb-12 flex flex-col gap-8">
      <div className="mb-4">
        <SectionBadge label="College Search" className="mb-4" />
        <h1 className="text-3xl font-sans font-bold text-foreground tracking-tight">College Search & Match</h1>
        <p className="text-lg text-muted-foreground mt-2 font-light">
          Search for colleges and instantly see how you stack up against their cutoffs and what it will actually cost.
        </p>
      </div>

      <div className="sl-card p-4 md:p-6 sticky top-0 z-30 shadow-lg shadow-background/20 backdrop-blur-md bg-background/90 border-border mb-2">
        <div className="relative">
          <input
            type="text"
            placeholder="e.g. B.Tech CSE in Karnataka under 2 LPA"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            disabled={searching}
            className="sl-input w-full pl-5 pr-32 py-5 text-lg shadow-sm"
          />
          <button
            onClick={() => handleSearch()}
            disabled={searching || !searchQuery.trim()}
            className={`absolute right-2 top-2 bottom-2 px-6 rounded-none font-medium flex items-center justify-center transition-all ${searching || !searchQuery.trim()
              ? "bg-secondary text-muted-foreground cursor-not-allowed border border-border"
              : "sl-btn-primary"
              }`}
          >
            {searching ? (
              <Loader2 size={20} className="animate-spin" />
            ) : (
              <>
                <Search size={18} className="mr-2" />
                <span className="hidden sm:inline">Search</span>
              </>
            )}
          </button>
        </div>

        <AnimatePresence>
          {searching && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-4 flex items-center gap-3 text-sm font-medium text-white bg-primary/5 p-3 rounded-none"
            >
              <div className="flex items-center gap-1">
                <div className="w-1.5 h-1.5 rounded-none bg-primary animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-1.5 h-1.5 rounded-none bg-primary animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-1.5 h-1.5 rounded-none bg-primary animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
              Samarthya Engine is searching live databases and verifying cutoffs...
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence mode="wait">
        {error && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="sl-card p-6 border-l-4 border-l-destructive/60 bg-destructive/10 flex items-start gap-4 my-2"
          >
            <AlertCircle className="text-destructive shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-destructive mb-1">Search Issue</h3>
              <p className="text-sm text-destructive/80 mb-4">{error}</p>
              <button
                className="px-4 py-2 bg-background border border-destructive/30 rounded-none text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors"
                onClick={() => {
                  setError(null);
                  setSearchQuery("");
                }}
              >
                Clear and try again
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!hasSearched && !error && !searching && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="sl-card p-12 flex flex-col items-center justify-center text-center border-dashed border-2 border-border bg-transparent"
        >
          <div className="w-20 h-20 bg-secondary border border-border rounded-none flex items-center justify-center mb-6 text-muted-foreground">
            <Building2 size={40} />
          </div>
          <h2 className="text-2xl font-sans font-bold text-foreground mb-3 tracking-tight">Find your perfect match</h2>
          <p className="text-muted-foreground max-w-md font-light">
            Enter a course, location, or budget constraint. Our AI will find colleges and instantly calculate if you meet the cutoff and what it will cost.
          </p>
        </motion.div>
      )}

      {matches.length > 0 && !searching && (
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="space-y-6"
        >
          {matches.map((match, i) => (
            <motion.div variants={item} key={i} className="relative">
              <div className={`absolute -inset-1 rounded-none blur-sm opacity-30 z-0 ${match.meetsCutoff ? "bg-gradient-to-r from-green-500/20 to-emerald-500/20" : "bg-gradient-to-r from-red-500/20 to-rose-500/20"
                }`} />

              <div className={`relative z-10 sl-card overflow-hidden border ${match.meetsCutoff ? "border-green-500/20" : "border-destructive/30"
                }`}>
                <div className="p-6 md:p-8 bg-background border-b border-border">
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div>
                      <h3 className="text-2xl font-sans font-bold text-foreground mb-2 tracking-tight">
                        {match.college.collegeName}
                      </h3>
                      <div className="flex flex-wrap items-center gap-3 text-sm font-medium text-muted-foreground">
                        <span className="flex items-center gap-1 bg-secondary border border-border px-3 py-1 rounded-none">
                          <MapPin size={14} />
                          {match.college.district}
                        </span>
                        <span className="bg-secondary border border-border px-3 py-1 rounded-none text-foreground">
                          {match.college.department || match.college.courseCode}
                        </span>
                      </div>
                    </div>

                    <div className="md:text-right flex flex-col items-center md:items-end gap-3">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground mb-1">Tuition Fee</p>
                        <p className="text-2xl font-bold text-foreground">
                          {formatINR(match.college.annualTuitionFee)}<span className="text-sm font-normal text-muted-foreground">/yr</span>
                        </p>
                      </div>
                      <button
                        onClick={() => toggleSelected(match)}
                        disabled={!selected.some((m) => m.college.collegeId === match.college.collegeId) && selected.length >= 3}
                        className={`flex items-center gap-2 px-4 py-2 rounded-none text-sm font-medium border transition-all ${selected.some((m) => m.college.collegeId === match.college.collegeId)
                          ? "bg-primary border-primary text-primary-foreground"
                          : selected.length >= 3
                            ? "border-border text-muted-foreground/50 cursor-not-allowed"
                            : "border-border text-foreground hover:border-primary/50"
                          }`}
                      >
                        {selected.some((m) => m.college.collegeId === match.college.collegeId) ? (
                          <><CheckCircle2 size={16} /> Selected</>
                        ) : (
                          <>Add to shortlist</>
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="p-6 md:p-8 bg-secondary/50">
                  <div className="flex items-center gap-4 p-4 rounded-none mb-6 bg-background border border-border">
                    <div className={`w-12 h-12 rounded-none flex items-center justify-center shrink-0 ${!match.cutoffVerified
                      ? "bg-amber-100 text-amber-600"
                      : match.meetsCutoff
                        ? "bg-green-100 text-green-600"
                        : "bg-red-100 text-red-600"
                      }`}>
                      {!match.cutoffVerified ? (
                        <AlertCircle size={24} strokeWidth={2.5} />
                      ) : match.meetsCutoff ? (
                        <CheckCircle2 size={24} strokeWidth={2.5} />
                      ) : (
                        <XCircle size={24} strokeWidth={2.5} />
                      )}
                    </div>
                    <div>
                      <p className={`font-bold ${!match.cutoffVerified
                        ? "text-amber-500"
                        : match.meetsCutoff
                          ? "text-green-500"
                          : "text-red-500"
                        }`}>
                        {!match.cutoffVerified
                          ? "Admission rank not verified"
                          : match.meetsCutoff
                            ? "Likely admission"
                            : "Rank above closing"}
                      </p>
                      {match.admissionAssessment ? (
                        <p className="text-sm text-muted-foreground mt-0.5">
                          <span className="font-semibold text-foreground">{match.admissionAssessment.exam}</span>
                          <span className="mx-2 text-border">|</span>
                          Your rank: <span className="font-semibold text-foreground">{match.admissionAssessment.studentRank.toLocaleString("en-IN")}</span>
                          <span className="mx-2 text-border">|</span>
                          Closing rank: <span className="font-semibold text-foreground">{match.admissionAssessment.cutoffRank.toLocaleString("en-IN")}</span>
                        </p>
                      ) : (
                        <p className="text-sm text-muted-foreground mt-0.5">
                          No closing-rank data for your entrance exams — confirm on the official site.
                        </p>
                      )}
                    </div>
                  </div>

                  {match.meetsCutoff && (
                    <div className="mt-8">
                      <CostCalculatorTable
                        collegeName={match.college.collegeName}
                        netCost={match.netCostMatrix}
                        collegeGross={match.college.annualTuitionFee}
                        onAppliedChange={(titles) => handleAppliedChange(match.college.collegeId, titles)}
                      />
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          ))}

          <motion.p variants={item} className="text-xs text-center text-muted-foreground mt-8 px-4">
            College data is fetched live by the Samarthya Engine. Cutoffs are approximate historical values — always verify with official college websites before applying.
          </motion.p>

          {selected.length > 0 && (
            <motion.div
              variants={item}
              className="sticky bottom-4 z-30 mt-6 sl-card p-4 flex items-center justify-between gap-4 border border-primary/30"
            >
              <div>
                <p className="text-sm font-semibold text-foreground">
                  {selected.length} shortlisted {selected.length === 1 ? "college" : "colleges"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {selected.map((m) => m.college.collegeName).join(" · ")}
                </p>
              </div>
              <button
                onClick={handleSeeFinalOptions}
                disabled={saving}
                className="sl-btn-primary flex items-center gap-2 px-6 py-3 text-sm shrink-0"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                See final options
              </button>
            </motion.div>
          )}
        </motion.div>
      )}
    </div>
  );
}
