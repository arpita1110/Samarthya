"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { ErrorBoundary } from "@/components/error-boundary";
import { ChipInput } from "@/components/chip-input";
import { SectionBadge, CornerAccents, ScanLine } from "@/components/sl-motifs";
import { Loader2, Upload, CheckCircle2, AlertCircle } from "lucide-react";
import { motion } from "framer-motion";

export default function ProfilePage() {
  return (
    <ErrorBoundary>
      <ProfileContent />
    </ErrorBoundary>
  );
}

function ProfileContent() {
  const router = useRouter();
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrResult, setOcrResult] = useState<Record<string, unknown> | null>(null);
  const [ocrError, setOcrError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [form, setForm] = useState({
    fullName: "",
    gender: "other",
    tenthPct: "",
    twelfthAgg: "",
    pcmPct: "",
    pcbPct: "",
    category: "General",
    familyIncomeLpa: "",
    stateDomicile: "",
    passingYear: "",
    hobbies: "",
    qualitativeInterests: "",
    preferredDistricts: "",
    currentLocation: "",
    preferredEducationCity: "",
    jeeMainsPercentile: "",
    jeeMainsRank: "",
    jeeAdvancedRank: "",
    neetMarks: "",
    neetRank: "",
    comedkRank: "",
    stateCetName: "",
    stateCetRank: "",
    currentStep: 1,
  });

  useEffect(() => {
    async function loadProfile() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (data) {
        // Parse entrance_exams into the per-exam form fields.
        const exams: { exam?: string; percentile?: number; score?: number; rank?: number; stateCet?: string }[] =
          Array.isArray(data.entrance_exams) ? data.entrance_exams : [];
        const find = (exam: string) => exams.find((e) => (e.exam || "").toUpperCase() === exam);
        const jm = find("JEE_MAINS");
        const ja = find("JEE_ADVANCED");
        const ne = find("NEET");
        const ck = find("COMEDK");
        const sc = exams.find((e) =>
          (e.exam || "").toUpperCase() !== "JEE_MAINS" &&
          (e.exam || "").toUpperCase() !== "JEE_ADVANCED" &&
          (e.exam || "").toUpperCase() !== "NEET" &&
          (e.exam || "").toUpperCase() !== "COMEDK"
        );

        setForm({
          fullName: data.full_name || "",
          gender: data.gender === "male" || data.gender === "female" ? data.gender : "other",
          tenthPct: data.tenth_pct ? String(data.tenth_pct) : "",
          twelfthAgg: data.twelfth_agg ? String(data.twelfth_agg) : "",
          pcmPct: data.pcm_pct ? String(data.pcm_pct) : "",
          pcbPct: data.pcb_pct ? String(data.pcb_pct) : "",
          category: data.category || "General",
          familyIncomeLpa: data.family_income_lpa ? String(data.family_income_lpa) : "",
          stateDomicile: data.state_domicile || "",
          passingYear: data.passing_year ? String(data.passing_year) : "",
          hobbies: Array.isArray(data.hobbies) ? data.hobbies.join(", ") : "",
          qualitativeInterests: Array.isArray(data.qualitative_interests) ? data.qualitative_interests.join(", ") : "",
          preferredDistricts: Array.isArray(data.preferred_districts) ? data.preferred_districts.join(", ") : "",
          currentLocation: data.current_location || "",
          preferredEducationCity: data.preferred_education_city || "",
          jeeMainsPercentile: jm?.percentile ? String(jm.percentile) : "",
          jeeMainsRank: jm?.rank ? String(jm.rank) : "",
          jeeAdvancedRank: ja?.rank ? String(ja.rank) : "",
          neetMarks: ne?.score ? String(ne.score) : "",
          neetRank: ne?.rank ? String(ne.rank) : "",
          comedkRank: ck?.rank ? String(ck.rank) : "",
          stateCetName: sc ? (sc.exam || sc.stateCet || "") : "",
          stateCetRank: sc?.rank ? String(sc.rank) : "",
          currentStep: data.current_step || 1,
        });
      }
      setLoading(false);
    }
    loadProfile();
  }, [supabase]);

  async function handleOcrUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setOcrLoading(true);
    setOcrError(null);
    setOcrResult(null);

    const formData = new FormData();
    formData.append("image", file);

    try {
      const res = await fetch("/api/ocr", { method: "POST", body: formData });
      const data = await res.json();

      if (!res.ok) {
        setOcrError(data.error || "OCR failed");
        return;
      }

      setOcrResult(data.extracted);

      if (data.extracted) {
        setForm((prev) => ({
          ...prev,
          tenthPct: data.extracted.tenthPct ? String(data.extracted.tenthPct) : prev.tenthPct,
          twelfthAgg: data.extracted.twelfthPct ? String(data.extracted.twelfthPct) : prev.twelfthAgg,
          pcmPct: data.extracted.pcmPct ? String(data.extracted.pcmPct) : prev.pcmPct,
          pcbPct: data.extracted.pcbPct ? String(data.extracted.pcbPct) : prev.pcbPct,
          fullName: data.extracted.studentName || prev.fullName,
        }));
      }

      if (data.warning) {
        setOcrError(data.warning);
      }
    } catch {
      setOcrError("OCR service unavailable. Please enter marks manually.");
    } finally {
      setOcrLoading(false);
    }
  }

  async function handleSave() {
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: existing } = await supabase
      .from("profiles")
      .select("current_step")
      .eq("id", user.id)
      .single();

    const nextStep = existing?.current_step
      ? Math.max(existing.current_step, 2)
      : 2;

    const payload = {
      id: user.id,
      full_name: form.fullName,
      gender: form.gender,
      tenth_pct: form.tenthPct ? Number(form.tenthPct) : 0,
      twelfth_agg: form.twelfthAgg ? Number(form.twelfthAgg) : 0,
      pcm_pct: form.pcmPct ? Number(form.pcmPct) : null,
      pcb_pct: form.pcbPct ? Number(form.pcbPct) : null,
      category: form.category,
      family_income_lpa: form.familyIncomeLpa ? Number(form.familyIncomeLpa) : 0,
      state_domicile: form.stateDomicile,
      passing_year: form.passingYear ? Number(form.passingYear) : null,
      hobbies: form.hobbies
        ? form.hobbies.split(",").map((h) => h.trim()).filter(Boolean)
        : [],
      qualitative_interests: form.qualitativeInterests
        ? form.qualitativeInterests.split(",").map((h) => h.trim()).filter(Boolean)
        : [],
      preferred_districts: form.preferredDistricts
        ? form.preferredDistricts.split(",").map((h) => h.trim()).filter(Boolean)
        : [],
      current_location: form.currentLocation || null,
      preferred_education_city: form.preferredEducationCity || null,
      entrance_exams: buildEntranceExams(form),
      current_step: nextStep,
    };

    const { error } = await supabase.from("profiles").upsert(payload);

    if (error) {
      console.error("Profile save failed:", error.message);
      setSaveError("Could not save your profile. Please try again.");
      setSaving(false);
      return;
    }

    setSaveError(null);
    if (nextStep < 3) {
      router.push("/questionnaire");
    } else {
      router.push("/guidance");
    }

    setSaving(false);
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="text-sm font-medium text-muted-foreground uppercase tracking-widest">
          Loading Profile...
        </p>
      </div>
    );
  }

  const completionPct = [
    form.fullName,
    form.tenthPct,
    form.twelfthAgg,
    form.stateDomicile,
  ].filter(Boolean).length / 4 * 100;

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
    <motion.div 
      variants={container}
      initial="hidden"
      animate="show"
      className="max-w-4xl space-y-8 pb-12"
    >
      <motion.div variants={item} className="mb-2">
        <SectionBadge label="Profile Builder" className="mb-4" />
        <h1 className="text-3xl font-sans font-bold text-foreground tracking-tight">Your Profile</h1>
        <p className="text-lg text-muted-foreground mt-2 mb-6">
          Complete your profile to get personalized recommendations and verified scholarship matches.
        </p>

        {form.currentStep > 2 && (
          <div className="flex flex-wrap items-center gap-3 mb-6 p-4 border border-zinc-800 bg-zinc-950/60">
            <span className="text-xs font-mono uppercase tracking-widest text-muted-foreground">
              Progress saved — resume where you left off
            </span>
            <div className="flex flex-wrap gap-2">
              {form.currentStep >= 4 && (
                <Link href="/guidance/narrowing" className="sl-btn-secondary px-4 py-1.5 text-xs">
                  Stream narrowing
                </Link>
              )}
              {form.currentStep >= 5 && (
                <Link href="/colleges" className="sl-btn-secondary px-4 py-1.5 text-xs">
                  College search
                </Link>
              )}
              {form.currentStep >= 6 && (
                <Link href="/colleges/compare" className="sl-btn-primary px-4 py-1.5 text-xs">
                  Final recommendations
                </Link>
              )}
            </div>
          </div>
        )}

        <div className="flex justify-between text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
          <span>Profile Strength</span>
          <span className="text-primary">{Math.round(completionPct)}% complete</span>
        </div>
        <div className="h-2 w-full bg-secondary rounded-none overflow-hidden">
          <motion.div 
            className="h-full bg-primary"
            initial={{ width: 0 }}
            animate={{ width: `${completionPct}%` }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          />
        </div>
      </motion.div>

      <motion.div variants={item} className="synklist-card p-6 md:p-8">
        <CornerAccents size="md" inset={12} animate />
        <ScanLine duration={6} />
        <div className="relative">
        <h2 className="text-xl font-sans font-semibold text-foreground mb-1 tracking-tight">Upload Marksheet (Optional)</h2>
        <p className="text-muted-foreground text-sm mb-6">
          Take a photo of your 12th marksheet. Extracted values will be pre-filled below for you to verify.
        </p>
        
        <div className="relative group">
          <input
            type="file"
            accept="image/*"
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            onChange={handleOcrUpload}
            disabled={ocrLoading}
          />
          <div
            className={`flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-none transition-all duration-300 ${
              ocrLoading ? 'border-primary/50 bg-primary/5' : 
              ocrResult ? 'border-accent bg-accent/5' : 
              'border-border group-hover:border-muted-foreground/50 group-hover:bg-secondary bg-transparent'
            }`}>
            {ocrLoading ? (
              <Loader2 className="h-10 w-10 animate-spin text-primary mb-3" />
            ) : ocrResult ? (
              <CheckCircle2 className="h-10 w-10 text-accent mb-3" />
            ) : (
              <Upload className="h-10 w-10 text-muted-foreground group-hover:text-primary transition-colors mb-3" />
            )}
            <span className={`text-sm font-medium ${ocrLoading ? 'text-primary' : ocrResult ? 'text-accent' : 'text-foreground'}`}>
              {ocrLoading
                ? "Scanning marksheet with our AI engine..."
                : ocrResult
                  ? "Marksheet scanned — verify values below"
                  : "Tap to upload marksheet photo or browse"}
            </span>
            {!ocrLoading && !ocrResult && (
              <span className="text-xs text-muted-foreground mt-2">Supports JPG, PNG</span>
            )}
          </div>
        </div>

        {ocrError && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="mt-4 p-4 rounded-none bg-destructive/10 text-destructive flex items-start gap-3"
          >
            <AlertCircle size={20} className="shrink-0 mt-0.5" />
            <p className="text-sm font-medium">{ocrError}</p>
          </motion.div>
        )}
        </div>
      </motion.div>

      <motion.div variants={item} className="synklist-card p-6 md:p-8">
        <CornerAccents size="md" inset={12} animate />
        <ScanLine duration={6} />
        <div className="relative">
        <h2 className="text-xl font-sans font-semibold text-foreground mb-1 tracking-tight">
          01. Personal &amp; Demographic Details
        </h2>
        <p className="text-muted-foreground text-sm mb-8">Who you are and what shapes your eligibility.</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-6">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-muted-foreground mb-1 block">Full Name</label>
            <input
              className="synklist-input w-full px-4 py-3"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              placeholder="As per official records"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-muted-foreground mb-1 block">Category</label>
            <select
              className="synklist-input w-full px-4 py-3 appearance-none"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              <option value="General">General</option>
              <option value="OBC">OBC</option>
              <option value="SC">SC</option>
              <option value="ST">ST</option>
              <option value="EWS">EWS</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-muted-foreground mb-1 block">Gender</label>
            <select
              className="synklist-input w-full px-4 py-3 appearance-none"
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value })}
            >
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other / Prefer not to say</option>
            </select>
            <p className="text-xs text-muted-foreground">
              Used to filter women-only / men-only institutions from your matches.
            </p>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-muted-foreground mb-1 block">Annual Family Income (₹ LPA)</label>
            <input
              type="number" min="0"
              className="synklist-input w-full px-4 py-3"
              value={form.familyIncomeLpa}
              onChange={(e) => setForm({ ...form, familyIncomeLpa: e.target.value })}
              placeholder="e.g. 3.5"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-muted-foreground mb-1 block">State Domicile</label>
            <input
              className="synklist-input w-full px-4 py-3"
              value={form.stateDomicile}
              onChange={(e) => setForm({ ...form, stateDomicile: e.target.value })}
              placeholder="e.g. Karnataka"
            />
          </div>
        </div>
        </div>
      </motion.div>

      <motion.div variants={item} className="synklist-card p-6 md:p-8">
        <CornerAccents size="md" inset={12} animate />
        <ScanLine duration={6} />
        <div className="relative">
        <h2 className="text-xl font-sans font-semibold text-foreground mb-1 tracking-tight">
          02. Academic Performance (10th &amp; 12th Marks)
        </h2>
        <p className="text-muted-foreground text-sm mb-8">Enter your marks carefully. These determine your eligibility for colleges and scholarships.</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-6">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-muted-foreground mb-1 block">10th Percentage (%)</label>
            <input
              type="number" min="0" max="100"
              className="synklist-input w-full px-4 py-3"
              value={form.tenthPct}
              onChange={(e) => setForm({ ...form, tenthPct: e.target.value })}
              placeholder="e.g. 85.5"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-muted-foreground mb-1 block">12th Aggregate (%)</label>
            <input
              type="number" min="0" max="100"
              className="synklist-input w-full px-4 py-3"
              value={form.twelfthAgg}
              onChange={(e) => setForm({ ...form, twelfthAgg: e.target.value })}
              placeholder="e.g. 78.2"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-muted-foreground mb-1 block">PCM % (if applicable)</label>
            <input
              type="number" min="0" max="100"
              className="synklist-input w-full px-4 py-3"
              value={form.pcmPct}
              onChange={(e) => setForm({ ...form, pcmPct: e.target.value })}
              placeholder="Physics+Chemistry+Math"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-muted-foreground mb-1 block">PCB % (if applicable)</label>
            <input
              type="number" min="0" max="100"
              className="synklist-input w-full px-4 py-3"
              value={form.pcbPct}
              onChange={(e) => setForm({ ...form, pcbPct: e.target.value })}
              placeholder="Physics+Chemistry+Biology"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-muted-foreground mb-1 block">12th Passing Year</label>
            <input
              type="number" min="2020" max="2030"
              className="synklist-input w-full px-4 py-3"
              value={form.passingYear}
              onChange={(e) => setForm({ ...form, passingYear: e.target.value })}
              placeholder="e.g. 2026"
            />
          </div>
        </div>
        </div>
      </motion.div>

      <motion.div variants={item} className="synklist-card p-6 md:p-8">
        <CornerAccents size="md" inset={12} animate />
        <ScanLine duration={6} />
        <div className="relative">
        <h2 className="text-xl font-sans font-semibold text-foreground mb-1 tracking-tight">
          03. Geographic &amp; Location Preferences
        </h2>
        <p className="text-muted-foreground text-sm mb-8">Where you are now and where you&apos;d like to study.</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-6">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-muted-foreground mb-1 block">Current City / District</label>
            <input
              className="synklist-input w-full px-4 py-3"
              value={form.currentLocation}
              onChange={(e) => setForm({ ...form, currentLocation: e.target.value })}
              placeholder="e.g. Mysore"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-muted-foreground mb-1 block">Preferred Education City</label>
            <input
              className="synklist-input w-full px-4 py-3"
              value={form.preferredEducationCity}
              onChange={(e) => setForm({ ...form, preferredEducationCity: e.target.value })}
              placeholder="e.g. Bangalore"
            />
          </div>

          <div className="space-y-2 md:col-span-2">
            <label className="text-sm font-semibold text-muted-foreground mb-1 block">Preferred Districts</label>
            <ChipInput
              value={form.preferredDistricts}
              onChange={(v) => setForm({ ...form, preferredDistricts: v })}
              placeholder="Bangalore, Mysore, Hubli"
            />
          </div>
        </div>
        </div>
      </motion.div>

      <motion.div variants={item} className="synklist-card p-6 md:p-8">
        <CornerAccents size="md" inset={12} animate />
        <ScanLine duration={6} />
        <div className="relative">
        <h2 className="text-xl font-sans font-semibold text-foreground mb-1 tracking-tight">
          04. Interests &amp; Qualitative Profile
        </h2>
        <p className="text-muted-foreground text-sm mb-8">What you enjoy — these feed the qualitative side of your stream guidance.</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-6">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-muted-foreground mb-1 block">Hobbies</label>
            <ChipInput
              value={form.hobbies}
              onChange={(v) => setForm({ ...form, hobbies: v })}
              placeholder="Coding, Reading, Sports"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-muted-foreground mb-1 block">Qualitative Interests</label>
            <ChipInput
              value={form.qualitativeInterests}
              onChange={(v) => setForm({ ...form, qualitativeInterests: v })}
              placeholder="Healthcare, Technology, Art"
            />
          </div>
        </div>
        </div>
      </motion.div>

      <motion.div variants={item} className="synklist-card p-6 md:p-8">
        <CornerAccents size="md" inset={12} animate />
        <ScanLine duration={6} />
        <div className="relative">
        <h2 className="text-xl font-sans font-semibold text-foreground mb-1 tracking-tight">Entrance Exam Scores</h2>
        <p className="text-muted-foreground text-sm mb-8">
          Admissions happen on entrance-exam ranks (JEE, NEET, state CETs), not 12th %. Add any you&apos;ve taken or are taking — we match your rank against each college&apos;s closing rank.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-6">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-muted-foreground mb-1 block">JEE Mains — Percentile</label>
            <input type="number" step="0.01" min="0" max="100"
              className="synklist-input w-full px-4 py-3"
              value={form.jeeMainsPercentile}
              onChange={(e) => setForm({ ...form, jeeMainsPercentile: e.target.value })}
              placeholder="e.g. 95.3"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-muted-foreground mb-1 block">JEE Mains — Rank</label>
            <input type="number" min="1"
              className="synklist-input w-full px-4 py-3"
              value={form.jeeMainsRank}
              onChange={(e) => setForm({ ...form, jeeMainsRank: e.target.value })}
              placeholder="e.g. 42000"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-muted-foreground mb-1 block">JEE Advanced — Rank</label>
            <input type="number" min="1"
              className="synklist-input w-full px-4 py-3"
              value={form.jeeAdvancedRank}
              onChange={(e) => setForm({ ...form, jeeAdvancedRank: e.target.value })}
              placeholder="e.g. 8000"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-muted-foreground mb-1 block">NEET — Marks (out of 720)</label>
            <input type="number" min="0" max="720"
              className="synklist-input w-full px-4 py-3"
              value={form.neetMarks}
              onChange={(e) => setForm({ ...form, neetMarks: e.target.value })}
              placeholder="e.g. 580"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-muted-foreground mb-1 block">NEET — Rank</label>
            <input type="number" min="1"
              className="synklist-input w-full px-4 py-3"
              value={form.neetRank}
              onChange={(e) => setForm({ ...form, neetRank: e.target.value })}
              placeholder="e.g. 30000"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-muted-foreground mb-1 block">COMEDK — Rank</label>
            <input type="number" min="1"
              className="synklist-input w-full px-4 py-3"
              value={form.comedkRank}
              onChange={(e) => setForm({ ...form, comedkRank: e.target.value })}
              placeholder="e.g. 5000 (for Karnataka private colleges)"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-muted-foreground mb-1 block">State CET — Exam Name</label>
            <input
              className="synklist-input w-full px-4 py-3"
              value={form.stateCetName}
              onChange={(e) => setForm({ ...form, stateCetName: e.target.value })}
              placeholder="e.g. KCET, MHT-CET, AP EAPCET"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-muted-foreground mb-1 block">State CET — Rank</label>
            <input type="number" min="1"
              className="synklist-input w-full px-4 py-3"
              value={form.stateCetRank}
              onChange={(e) => setForm({ ...form, stateCetRank: e.target.value })}
              placeholder="e.g. 12000"
            />
          </div>
        </div>
        </div>
      </motion.div>

      <motion.div variants={item} className="flex flex-col items-end pt-4 gap-3">
        {saveError && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="w-full p-4 rounded-none bg-destructive/10 text-destructive flex items-start gap-3"
          >
            <AlertCircle size={20} className="shrink-0 mt-0.5" />
            <p className="text-sm font-medium">{saveError}</p>
          </motion.div>
        )}
        <button
          onClick={handleSave}
          disabled={saving}
          className="synklist-btn-primary flex items-center gap-2 px-8 py-4 disabled:opacity-70"
        >
          {saving ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              Saving Profile...
            </>
          ) : (
            "Confirm & Save Profile"
          )}
        </button>
      </motion.div>
    </motion.div>
  );
}

// Build the entrance_exams array from per-exam form fields. Admissions in India
// are rank-based (JEE Mains/Advanced, NEET, state CETs); 12th % is a gate only.
function buildEntranceExams(form: {
  jeeMainsPercentile: string;
  jeeMainsRank: string;
  jeeAdvancedRank: string;
  neetMarks: string;
  neetRank: string;
  comedkRank: string;
  stateCetName: string;
  stateCetRank: string;
}): { exam: string; percentile?: number; score?: number; rank?: number; stateCet?: string }[] {
  const exams: { exam: string; percentile?: number; score?: number; rank?: number; stateCet?: string }[] = [];
  if (form.jeeMainsRank || form.jeeMainsPercentile) {
    exams.push({
      exam: "JEE_MAINS",
      percentile: form.jeeMainsPercentile ? Number(form.jeeMainsPercentile) : undefined,
      rank: form.jeeMainsRank ? Number(form.jeeMainsRank) : undefined,
    });
  }
  if (form.jeeAdvancedRank) {
    exams.push({ exam: "JEE_ADVANCED", rank: Number(form.jeeAdvancedRank) });
  }
  if (form.neetRank || form.neetMarks) {
    exams.push({
      exam: "NEET",
      score: form.neetMarks ? Number(form.neetMarks) : undefined,
      rank: form.neetRank ? Number(form.neetRank) : undefined,
    });
  }
  if (form.comedkRank) {
    exams.push({ exam: "COMEDK", rank: Number(form.comedkRank) });
  }
  if (form.stateCetName.trim() && form.stateCetRank) {
    const name = form.stateCetName.trim().toUpperCase().replace(/ /g, "_");
    exams.push({ exam: name || "STATE_CET", rank: Number(form.stateCetRank), stateCet: form.stateCetName.trim() });
  }
  return exams;
}
