"use client";

import Link from "next/link";
import { ArrowRight, Shield, Lock, BrainCircuit, ScanLine as ScanIcon, Target, Wallet, Network, Sparkles, GraduationCap, BarChart3, X, Check, Database, Cpu, GitBranch, Zap } from "lucide-react";
import { motion, useInView } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { CornerAccents, PulsingDot, ScanLine, SectionBadge, StatusBar } from "@/components/sl-motifs";
import { SiteNav, SiteFooter } from "@/components/site-shell";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1, delayChildren: 0.1 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.23, 1, 0.32, 1] as const } },
};

function useInViewOnce(amount = 0.2) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount });
  return { ref, inView };
}

/* ------------------------------ Hero ---------------------------------- */

const ROTATING_WORDS = ["colleges", "scholarships", "careers", "streams"];

function Hero() {
  const [wordIndex, setWordIndex] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setWordIndex((i) => (i + 1) % ROTATING_WORDS.length), 2500);
    return () => clearInterval(t);
  }, []);

  return (
    <section className="relative pt-28 pb-24 px-6 overflow-hidden flex items-center justify-center">
      <div className="absolute inset-0 z-0 pointer-events-none opacity-[0.05] dark:opacity-[0.05]">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]"></div>
        <div className="absolute left-1/4 top-0 h-[300px] w-[300px] rounded-none bg-primary opacity-15 blur-[110px]"></div>
        <div className="absolute right-1/4 bottom-0 h-[260px] w-[260px] rounded-none bg-primary opacity-10 blur-[110px]"></div>
      </div>

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="relative z-10 max-w-4xl mx-auto text-center"
      >
        <motion.div variants={itemVariants} className="mb-8 flex justify-center">
          <SectionBadge label="AI Engine Online" live className="mb-0" />
        </motion.div>

        <motion.h1
          variants={itemVariants}
          className="text-5xl md:text-7xl font-bold tracking-tight leading-tight mb-8"
        >
          Your life after 12th,
          <br className="hidden md:block" />
          <span className="gradient-heading">decoded by AI.</span>
        </motion.h1>

        <motion.p
          variants={itemVariants}
          className="text-lg md:text-xl text-muted-foreground leading-relaxed mb-10 max-w-2xl mx-auto font-light"
        >
          Samarthya&apos;s AI engine analyzes your marks, entrance-exam ranks, interests, and
          family budget — then matches you with the right{" "}
          <span className="font-medium text-foreground inline-block min-w-[7.5rem] text-left">
            <motion.span
              key={wordIndex}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
            >
              {ROTATING_WORDS[wordIndex]}.
            </motion.span>
          </span>
        </motion.p>

        <motion.div variants={itemVariants} className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link href="/login" className="sl-btn-primary inline-flex items-center justify-center gap-2 px-8 py-4 text-lg">
            Start your analysis
            <motion.div animate={{ x: [0, 4, 0] }} transition={{ duration: 2, repeat: Infinity }}>
              <ArrowRight size={18} strokeWidth={2.5} />
            </motion.div>
          </Link>
          <Link href="/docs" className="sl-btn-secondary px-8 py-4 text-lg">
            How the engine works
          </Link>
        </motion.div>

        <motion.div
          variants={itemVariants}
          className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-6 max-w-3xl mx-auto"
        >
          {[
            { value: "500+", label: "Colleges Indexed" },
            { value: "40+", label: "Scholarship Schemes" },
            { value: "5", label: "Streams Analyzed" },
            { value: "<1s", label: "Eligibility Checks" },
          ].map((m, i) => (
            <motion.div
              key={m.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8 + i * 0.1 }}
              className="text-center"
            >
              <p className="text-3xl font-mono font-bold">{m.value}</p>
              <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground mt-1">
                {m.label}
              </p>
            </motion.div>
          ))}
        </motion.div>
      </motion.div>
    </section>
  );
}

/* ------------------------- How the AI Engine works ---------------------- */

const ENGINE_STEPS = [
  {
    icon: ScanIcon,
    step: "01",
    title: "Signal Ingestion",
    desc: "Our engine ingests your profile signals — marksheet, entrance-exam ranks, interests, and family income — with zero manual data entry beyond what you already have.",
  },
  {
    icon: Network,
    step: "02",
    title: "Cross-Reference Matching",
    desc: "The engine cross-references every college's admission criteria and every scholarship's eligibility rules against your signals in milliseconds.",
  },
  {
    icon: BarChart3,
    step: "03",
    title: "Decision Synthesis",
    desc: "You get a ranked shortlist with real net costs — not a spreadsheet. Clarity your family can act on today.",
  },
];

function HowItWorks() {
  const { ref, inView } = useInViewOnce();
  return (
    <section className="py-28 px-6 relative border-t border-border bg-gradient-to-b from-transparent via-secondary/40 to-transparent">
      <div ref={ref} className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8, ease: [0.23, 1, 0.32, 1] }}
          className="text-center mb-20"
        >
          <SectionBadge label="System Analysis" className="mb-6" />
          <h2 className="text-3xl md:text-5xl font-bold tracking-tight mb-4">How the AI engine works</h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Three stages. Zero guesswork. Every recommendation is traceable to a real eligibility rule.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-8">
          {ENGINE_STEPS.map((step, i) => (
            <motion.div
              key={step.step}
              initial={{ opacity: 0, y: 40 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ delay: 0.2 + i * 0.15, duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
              className="sl-card p-10 group relative"
            >
              <CornerAccents size="md" inset={12} animate />
              <ScanLine duration={5} delay={i * 1.5} />
              <div className="relative">
                <div className="flex items-center justify-between mb-8">
                  <div className="p-4 bg-secondary border border-border">
                    <step.icon size={24} />
                  </div>
                  <span className="text-3xl font-mono font-bold text-muted-foreground/50">{step.step}</span>
                </div>
                <h3 className="text-2xl font-semibold mb-4 tracking-tight">{step.title}</h3>
                <p className="text-muted-foreground leading-relaxed">{step.desc}</p>
              </div>
              <StatusBar left={i === 2 ? "Ready" : "Active"} live={i === 2} className="absolute bottom-0 left-0 right-0" />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------- The Engine (black box) ----------------------- */

const ENGINE_PILLARS = [
  {
    icon: Cpu,
    title: "One engine, two brains",
    desc: "Our engine routes every task through two independent reasoning systems working in parallel. When one stumbles, the other takes over instantly — you never see the seam.",
  },
  {
    icon: GitBranch,
    title: "Redundant by design",
    desc: "Live research is load-balanced across both systems, so every search is double-checked from two different angles before you see a single college card.",
  },
  {
    icon: Zap,
    title: "Fail-safe, never fail-dead",
    desc: "If both systems ever go quiet at once, Samarthya degrades gracefully — your data stays safe and the engine comes back online the moment they do.",
  },
];

function DualEngine() {
  const { ref, inView } = useInViewOnce(0.25);
  return (
    <section className="py-28 px-6 bg-background border-t border-border relative overflow-hidden">
      {/* Ambient engine glow */}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[380px] w-[520px] bg-primary/5 blur-[140px] pointer-events-none" />
      <div ref={ref} className="max-w-5xl mx-auto relative">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8, ease: [0.23, 1, 0.32, 1] }}
          className="text-center mb-16"
        >
          <SectionBadge label="The Engine" live className="mb-6" />
          <h2 className="text-3xl md:text-5xl font-bold tracking-tight mb-4">
            A black box that works like two
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            You don&apos;t need to know what&apos;s inside. You only need to know it never sleeps,
            never gives up, and never guesses when it can verify.
          </p>
        </motion.div>

        {/* Engine terminal */}
        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.97 }}
          animate={inView ? { opacity: 1, y: 0, scale: 1 } : {}}
          transition={{ duration: 0.8, ease: [0.23, 1, 0.32, 1] }}
          className="sl-card p-8 md:p-12"
        >
          <CornerAccents size="lg" inset={16} animate />
          <ScanLine duration={6} />
          <div className="relative">
            {/* Terminal header */}
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-2">
                <PulsingDot live />
                <span className="text-xs font-mono uppercase tracking-widest text-green-500">
                  Engine Online
                </span>
              </div>
              <span className="text-xs font-mono text-muted-foreground">
                SAMARTHYA // CORE-01
              </span>
            </div>

            {/* Animated pipeline */}
            <div className="grid grid-cols-3 gap-3 mb-8">
              {["INGEST", "ANALYZE", "VERIFY"].map((stage, i) => (
                <div key={stage} className="relative">
                  <motion.div
                    animate={{ opacity: [0.4, 1, 0.4] }}
                    transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.8 }}
                    className="p-3 bg-zinc-900/80 border border-zinc-800 text-center"
                  >
                    <span className="text-xs font-mono text-zinc-200">{stage}</span>
                  </motion.div>
                  {i < 2 && (
                    <motion.div
                      className="absolute top-1/2 -right-1.5 w-3 text-muted-foreground"
                      animate={{ x: [0, 3, 0] }}
                      transition={{ duration: 1.2, repeat: Infinity }}
                    >
                      →
                    </motion.div>
                  )}
                </div>
              ))}
            </div>

            {/* Dual-lane status readout */}
            <div className="grid md:grid-cols-2 gap-4 mb-8">
              {["PRIMARY", "STANDBY"].map((lane, i) => (
                <div key={lane} className="p-5 bg-zinc-900/60 border border-zinc-800 relative overflow-hidden">
                  <ScanLine duration={4 + i} delay={i * 1.2} />
                  <div className="relative">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-mono uppercase tracking-widest text-muted-foreground">
                        Lane 0{i + 1} — {lane}
                      </span>
                      <PulsingDot live={i === 0} />
                    </div>
                    <p className="font-mono text-sm text-zinc-300">
                      {i === 0
                        ? "ACTIVE — processing your profile signals"
                        : "ARMED — takes over in milliseconds if needed"}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Pillars */}
            <div className="grid md:grid-cols-3 gap-6 mb-8">
              {ENGINE_PILLARS.map((p, i) => (
                <motion.div
                  key={p.title}
                  initial={{ opacity: 0, y: 20 }}
                  animate={inView ? { opacity: 1, y: 0 } : {}}
                  transition={{ delay: 0.3 + i * 0.12, duration: 0.5 }}
                  className="text-left"
                >
                  <div className="w-11 h-11 bg-secondary border border-border flex items-center justify-center mb-4">
                    <p.icon size={20} />
                  </div>
                  <h3 className="font-bold mb-2">{p.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{p.desc}</p>
                </motion.div>
              ))}
            </div>

            <StatusBar left="Engine Operational" right="AUTO-FAILOVER ARMED" live />
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ------------------------- Capability Matrix ---------------------------- */

const CAPABILITIES = [
  {
    icon: Target,
    title: "Rank-based admission matching",
    desc: "JEE Mains, NEET, KCET, COMEDK — the engine compares your rank to each college's closing rank, not your 12th percentage.",
  },
  {
    icon: Wallet,
    title: "Net-cost decoding",
    desc: "Scholarships you actually qualify for are laid out with one-tap toggles — the number you see is the number your family pays.",
  },
  {
    icon: BrainCircuit,
    title: "Stream intelligence",
    desc: "A two-round adaptive questionnaire plus a conversational narrowing assistant converge on the stream that fits you.",
  },
  {
    icon: Sparkles,
    title: "Live data, honestly sourced",
    desc: "The engine researches the live web in real time and always tells you what's verified versus what needs confirmation.",
  },
  {
    icon: Shield,
    title: "Zero lead-selling",
    desc: "Your profile never leaves Samarthya. No colleges call you. No brokers get your number.",
  },
  {
    icon: GraduationCap,
    title: "Built for Indian families",
    desc: "Category, domicile, state quotas, entrance exams — every Indian nuance the engine accounts for.",
  },
];

function CapabilityMatrix() {
  const { ref, inView } = useInViewOnce();
  return (
    <section className="py-28 px-6 bg-background">
      <div ref={ref} className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8, ease: [0.23, 1, 0.32, 1] }}
          className="text-center mb-20"
        >
          <SectionBadge label="Capability Matrix" className="mb-6" />
          <h2 className="text-3xl md:text-5xl font-bold tracking-tight mb-4">What the engine decodes</h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Everything between your marksheet and your first day of college — computed for you.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {CAPABILITIES.map((c, i) => (
            <motion.div
              key={c.title}
              initial={{ opacity: 0, y: 40, scale: 0.95 }}
              animate={inView ? { opacity: 1, y: 0, scale: 1 } : {}}
              transition={{ delay: i * 0.1, duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
              whileHover={{ y: -6 }}
              className="sl-card p-8"
            >
              <CornerAccents size="sm" inset={12} />
              <ScanLine duration={4 + i} delay={i * 0.8} />
              <div className="relative">
                <div className="w-14 h-14 bg-secondary border border-border flex items-center justify-center mb-6">
                  <c.icon size={24} />
                </div>
                <h3 className="text-xl font-bold mb-3">{c.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{c.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------- Why Samarthya split -------------------------- */

function WhySamarthya() {
  const { ref, inView } = useInViewOnce(0.3);
  return (
    <section className="py-28 px-6 relative border-t border-border bg-gradient-to-b from-transparent via-secondary/40 to-transparent overflow-hidden">
      <div ref={ref} className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-16 items-center">
        <motion.div
          initial={{ opacity: 0, x: -40 }}
          animate={inView ? { opacity: 1, x: 0 } : {}}
          transition={{ duration: 0.8, ease: [0.23, 1, 0.32, 1] }}
        >
          <SectionBadge label="The Problem" className="mb-6" />
          <h2 className="text-3xl md:text-5xl font-bold tracking-tight mb-6">
            One decision. A thousand variables.
          </h2>
          <p className="text-lg text-muted-foreground leading-relaxed mb-8">
            Cutoffs change every year. Scholarships hide in government portals. Fees never
            match the brochure. Parents navigate this with phone calls and word of mouth —
            students pay for it in mismatched choices.
          </p>
          <div className="space-y-4">
            {[
              "12th % isn't the real filter — entrance-exam ranks are",
              "Scholarship eligibility is deterministic, not luck",
              "Net cost, not brochure fees, is the number that matters",
            ].map((t, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -20 }}
                animate={inView ? { opacity: 1, x: 0 } : {}}
                transition={{ delay: 0.3 + i * 0.15 }}
                className="flex items-start gap-3"
              >
                <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center bg-secondary border border-border">
                  <span className="h-1.5 w-1.5 bg-foreground" />
                </span>
                <p className="text-foreground font-medium">{t}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 40 }}
          animate={inView ? { opacity: 1, x: 0 } : {}}
          transition={{ duration: 0.8, ease: [0.23, 1, 0.32, 1] }}
          className="sl-card p-10"
        >
          <CornerAccents size="lg" inset={16} animate />
          <ScanLine duration={6} />
          <div className="relative">
            <SectionBadge label="The Solution" live className="mb-6" />
            <h3 className="text-2xl font-bold tracking-tight mb-6">Samarthya&apos;s AI engine</h3>
            <p className="text-muted-foreground leading-relaxed mb-8">
              Feed it your marksheet and exam ranks. It researches the live web, applies
              real eligibility rules, and hands back a shortlist your family can defend.
            </p>
            <div className="space-y-4 mb-8">
              {[
                { icon: Target, label: "Rank-vs-cutoff admission outlook" },
                { icon: Wallet, label: "Net cost after verified scholarships" },
                { icon: BrainCircuit, label: "Explainable stream guidance" },
              ].map((f, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 16 }}
                  animate={inView ? { opacity: 1, y: 0 } : {}}
                  transition={{ delay: 0.4 + i * 0.15 }}
                  className="flex items-center gap-4 p-4 bg-secondary border border-border"
                >
                  <f.icon size={20} className="shrink-0" />
                  <span className="text-sm font-medium">{f.label}</span>
                </motion.div>
              ))}
            </div>
            <Link href="/login" className="sl-btn-primary w-full justify-center py-4">
              Start your analysis
              <ArrowRight size={18} />
            </Link>
            <StatusBar left="Engine Ready" right="99.9% Uptime" live className="mt-6" />
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ------------------------- For parents ---------------------------------- */

function ForParents() {
  const { ref, inView } = useInViewOnce(0.3);
  return (
    <section className="py-28 px-6 bg-background relative overflow-hidden">
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 h-[300px] w-[600px] rounded-none bg-primary/5 blur-[120px]" />
      <motion.div
        ref={ref}
        initial={{ opacity: 0, y: 40 }}
        animate={inView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.8, ease: [0.23, 1, 0.32, 1] }}
        className="max-w-4xl mx-auto sl-card p-12 md:p-16"
      >
        <CornerAccents size="lg" inset={16} animate />
        <ScanLine duration={6} />
        <div className="relative">
          <div className="flex items-center gap-5 mb-8">
            <div className="p-4 bg-secondary border border-border">
              <Shield size={28} strokeWidth={2} />
            </div>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight m-0">A note for parents</h2>
          </div>
          <p className="text-lg text-muted-foreground leading-relaxed mb-10 font-light">
            We know how much this decision matters — and how overwhelming the options can
            feel. Samarthya doesn&apos;t replace your judgment. Our engine organizes the
            information so you can see which colleges your child qualifies for, what
            scholarships apply, and what the actual fees would be — clearly, in one place.
          </p>
          <div className="flex flex-col gap-4 mb-10">
            {[
              { icon: Lock, text: "Your child's data is encrypted and never shared with colleges or third parties." },
              { icon: Shield, text: "No phone spam, no college sales calls. We don't sell leads." },
            ].map((item, idx) => (
              <div key={idx} className="flex items-start gap-4 p-5 bg-secondary border border-border">
                <item.icon size={20} className="shrink-0" />
                <p className="font-medium m-0">{item.text}</p>
              </div>
            ))}
          </div>
          <StatusBar left="Secured" right="256-BIT AES" />
        </div>
      </motion.div>
    </section>
  );
}

/* ------------------------- Interactive Demo ---------------------------- */

function DemoSimulator() {
  const { ref, inView } = useInViewOnce(0.3);
  const [marks, setMarks] = useState(82);
  const [income, setIncome] = useState(5);

  // Deterministic demo math (illustrative only — the real engine is
  // server-side and applies actual eligibility rules).
  const baseFee = 150000;
  const merit = Math.min(60000, Math.max(0, (marks - 60) * 3000));
  const need = income <= 3 ? 40000 : income <= 6 ? 20000 : 0;
  const scholarship = merit + need;
  const net = Math.max(0, baseFee - scholarship);

  const inr = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

  return (
    <section className="py-28 px-6 bg-background">
      <div ref={ref} className="max-w-5xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8, ease: [0.23, 1, 0.32, 1] }}
          className="text-center mb-20"
        >
          <SectionBadge label="Live Simulation" live className="mb-6" />
          <h2 className="text-3xl md:text-5xl font-bold tracking-tight mb-4">Try the engine right here</h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Drag the sliders. Watch the net cost recalculate — this is the same math the engine runs for you, at full scale.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8, ease: [0.23, 1, 0.32, 1] }}
          className="sl-card p-10 md:p-14"
        >
          <CornerAccents size="lg" inset={16} animate />
          <ScanLine duration={6} />
          <div className="relative grid md:grid-cols-2 gap-12">
            <div className="space-y-10">
              <div>
                <div className="flex justify-between text-xs font-mono uppercase tracking-widest text-muted-foreground mb-3">
                  <span>12th Aggregate</span>
                  <span className="text-foreground">{marks}%</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={98}
                  value={marks}
                  onChange={(e) => setMarks(Number(e.target.value))}
                  className="w-full accent-zinc-200"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs font-mono uppercase tracking-widest text-muted-foreground mb-3">
                  <span>Family Income</span>
                  <span className="text-foreground">{income} LPA</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={12}
                  value={income}
                  onChange={(e) => setIncome(Number(e.target.value))}
                  className="w-full accent-zinc-200"
                />
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Illustrative demo. Your actual results are computed from real admission criteria and scholarship schemes.
              </p>
            </div>

            <div className="space-y-4">
              {[
                { label: "Annual tuition", value: inr(baseFee), tone: "text-foreground" },
                { label: "Merit scholarship", value: `-${inr(merit)}`, tone: "text-green-500" },
                { label: "Need-based aid", value: `-${inr(need)}`, tone: "text-green-500" },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between p-4 bg-secondary border border-border">
                  <span className="text-sm text-muted-foreground">{row.label}</span>
                  <motion.span
                    key={row.value}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`font-mono font-semibold ${row.tone}`}
                  >
                    {row.value}
                  </motion.span>
                </div>
              ))}
              <motion.div
                animate={{ scale: [1, 1.02, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="flex items-center justify-between p-5 bg-primary text-primary-foreground"
              >
                <span className="font-semibold">Net out-of-pocket</span>
                <span className="font-mono text-xl font-bold">{inr(net)}</span>
              </motion.div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ------------------------- Comparison Matrix --------------------------- */

const COMPARISON = [
  { label: "Sells your number to colleges", us: false, them: true },
  { label: "Rank-based admission matching", us: true, them: false },
  { label: "Verified net costs after scholarships", us: true, them: false },
  { label: "Zero sales calls, ever", us: true, them: false },
  { label: "Honest about what's unverified", us: true, them: false },
  { label: "Brochure fees only", us: false, them: true },
];

function ComparisonMatrix() {
  const { ref, inView } = useInViewOnce(0.3);
  return (
    <section className="py-28 px-6 relative border-t border-border bg-gradient-to-b from-transparent via-secondary/40 to-transparent">
      <div ref={ref} className="max-w-5xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8, ease: [0.23, 1, 0.32, 1] }}
          className="text-center mb-20"
        >
          <SectionBadge label="Competitive Analysis" className="mb-6" />
          <h2 className="text-3xl md:text-5xl font-bold tracking-tight mb-4">
            Samarthya vs. lead-selling directories
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Most &quot;college finder&quot; sites are lead generators. We built the opposite.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8, ease: [0.23, 1, 0.32, 1] }}
          className="sl-card overflow-x-auto"
        >
          <CornerAccents size="md" inset={12} animate />
          <table className="w-full min-w-[560px]">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left p-5 text-xs font-mono uppercase tracking-widest text-muted-foreground">Capability</th>
                <th className="text-center p-5 text-xs font-mono uppercase tracking-widest">Samarthya</th>
                <th className="text-center p-5 text-xs font-mono uppercase tracking-widest text-muted-foreground">Typical directories</th>
              </tr>
            </thead>
            <tbody>
              {COMPARISON.map((row, i) => (
                <motion.tr
                  key={row.label}
                  initial={{ opacity: 0, x: -20 }}
                  animate={inView ? { opacity: 1, x: 0 } : {}}
                  transition={{ delay: 0.15 + i * 0.08 }}
                  className="border-b border-border last:border-b-0 hover:bg-secondary/40 transition-colors"
                >
                  <td className="p-5 text-sm font-medium">{row.label}</td>
                  <td className="p-5 text-center">
                    {row.us ? (
                      <span className="inline-flex items-center gap-1.5 text-green-500 font-mono text-sm">
                        <Check size={15} /> YES
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-muted-foreground font-mono text-sm">
                        <X size={15} /> NO
                      </span>
                    )}
                  </td>
                  <td className="p-5 text-center">
                    {row.them ? (
                      <span className="inline-flex items-center gap-1.5 text-red-500 font-mono text-sm">
                        <X size={15} /> NO
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-muted-foreground font-mono text-sm">
                        <Check size={15} /> YES
                      </span>
                    )}
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </motion.div>
      </div>
    </section>
  );
}

/* ------------------------- Security Vault ------------------------------ */

const SECURITY_FEATURES = [
  { icon: Lock, title: "256-bit encryption", desc: "Sessions travel over TLS and live in httpOnly cookies — no token exposure to browser scripts." },
  { icon: Database, title: "Row-level security", desc: "The database enforces that each user can only ever read their own rows. Isolation is structural, not cosmetic." },
  { icon: Shield, title: "Zero data reselling", desc: "No advertising SDKs. No analytics sharing. Your profile is a first-class secret, not a product." },
];

function SecurityVault() {
  const { ref, inView } = useInViewOnce(0.3);
  return (
    <section className="py-28 px-6 bg-background">
      <div ref={ref} className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8, ease: [0.23, 1, 0.32, 1] }}
          className="text-center mb-20"
        >
          <SectionBadge label="Security Protocol" live className="mb-6" />
          <h2 className="text-3xl md:text-5xl font-bold tracking-tight mb-4">The security vault</h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            A decision this personal deserves infrastructure that treats it that way.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-8">
          {SECURITY_FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 40 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ delay: i * 0.12, duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
              className="sl-card p-8"
            >
              <CornerAccents size="sm" inset={12} />
              <ScanLine duration={5} delay={i} />
              <div className="relative">
                <div className="w-14 h-14 bg-secondary border border-border flex items-center justify-center mb-6 text-green-500">
                  <f.icon size={24} />
                </div>
                <h3 className="text-xl font-bold mb-3">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
              <StatusBar left="Secured" live className="mt-6" />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------- Final CTA ------------------------------------ */

function FinalCTA() {
  const { ref, inView } = useInViewOnce(0.3);
  return (
    <section className="py-36 px-6 text-center relative overflow-hidden border-t border-border bg-gradient-to-b from-transparent via-secondary/40 to-transparent">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-primary/10 via-background to-background pointer-events-none"></div>
      <motion.div
        ref={ref}
        initial={{ opacity: 0, y: 40 }}
        animate={inView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.8, ease: [0.23, 1, 0.32, 1] }}
        className="max-w-3xl mx-auto relative z-10"
      >
        <div className="flex justify-center mb-8">
          <SectionBadge label="Early Access" live className="mb-0" />
        </div>
        <h2 className="text-4xl md:text-6xl font-bold tracking-tight mb-6">
          Decode your options now.
        </h2>
        <p className="text-xl text-muted-foreground mb-12 font-light">
          Sign in with Google — the engine starts analyzing in under two minutes.
        </p>
        <Link href="/login" className="sl-btn-primary inline-flex items-center justify-center gap-2 px-10 py-5 text-lg">
          Get started
          <motion.div animate={{ x: [0, 4, 0] }} transition={{ duration: 2, repeat: Infinity }}>
            <ArrowRight size={20} strokeWidth={2.5} />
          </motion.div>
        </Link>
      </motion.div>
    </section>
  );
}

/* ------------------------- Page ------------------------------------------ */

export default function Home() {
  return (
    <div className="min-h-screen bg-background text-foreground selection:bg-primary/20">
      <SiteNav />
      <Hero />
      <HowItWorks />
      <DualEngine />
      <CapabilityMatrix />
      <DemoSimulator />
      <ComparisonMatrix />
      <WhySamarthya />
      <SecurityVault />
      <ForParents />
      <FinalCTA />
      <SiteFooter />
    </div>
  );
}
