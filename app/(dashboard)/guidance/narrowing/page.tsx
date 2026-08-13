"use client";

import { useState, useEffect, useRef, useMemo, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ErrorBoundary } from "@/components/error-boundary";
import { Loader2, Send, ArrowRight, CheckCircle2 } from "lucide-react";
import { motion } from "framer-motion";

const STREAM_LABELS: Record<string, string> = {
  technical_engineering: "Engineering / Technology",
  healthcare: "Healthcare / Medicine",
  commerce_management: "Commerce / Management",
  humanities_creative: "Humanities / Creative Arts",
  applied_vocational: "Applied / Vocational",
};

const STREAM_SPECIALIZATIONS: Record<string, { name: string; description: string }[]> = {
  technical_engineering: [
    { name: "Computer Science (CSE)", description: "Software, algorithms, AI/ML, and systems — for building apps, products, and intelligent systems." },
    { name: "Electronics (ECE)", description: "Circuits, signals, embedded systems, and communication — hardware meets software." },
    { name: "Mechanical", description: "Machines, manufacturing, robotics, and thermal/structural design — how physical things work and are made." },
    { name: "Civil", description: "Infrastructure, construction, structural design, and urban planning — building the built world." },
    { name: "Chemical", description: "Processes, materials, energy, and manufacturing — turning raw inputs into useful products at scale." },
  ],
  healthcare: [
    { name: "MBBS", description: "Become a doctor — diagnose and treat patients across medicine and surgery (long, demanding path)." },
    { name: "BDS", description: "Dental surgery — oral healthcare, diagnosis, and dental surgery." },
    { name: "Pharmacy (B.Pharm)", description: "Drugs, formulations, and pharmacology — the science and business of medicines." },
    { name: "Nursing", description: "Direct patient care — the backbone of hospitals and frontline healthcare delivery." },
    { name: "Physiotherapy", description: "Rehabilitation, movement, and recovery — helping people heal and regain function." },
  ],
  commerce_management: [
    { name: "B.Com", description: "Accounting, finance, and business fundamentals — a versatile commerce base." },
    { name: "BBA", description: "Business administration — management, marketing, and early leadership skills." },
    { name: "Chartered Accountancy", description: "Audit, tax, and financial reporting — rigorous, high-value finance specialization." },
    { name: "Company Secretary", description: "Corporate law, governance, and compliance — the legal/regulatory backbone of companies." },
    { name: "Economics (Hons)", description: "Economic theory, data, and policy — analytical foundation for finance, policy, and research." },
  ],
  humanities_creative: [
    { name: "Psychology", description: "Human mind and behaviour — counselling, research, and mental health pathways." },
    { name: "Journalism / Mass Comm", description: "Reporting, media, and communication — telling stories and shaping public conversation." },
    { name: "Design (B.Des)", description: "Visual, product, or UX design — turning ideas into things people use and love." },
    { name: "Law (LLB)", description: "Legal systems, advocacy, and justice — argument, research, and advisory work." },
    { name: "English (Hons)", description: "Literature, language, and critical thought — foundation for writing, teaching, civil services." },
  ],
  applied_vocational: [
    { name: "Hotel Management", description: "Hospitality operations, food service, and guest experience — service-led, people-facing." },
    { name: "Fashion Technology", description: "Garment design, textile, and apparel production — creative meets manufacturing." },
    { name: "Agriculture", description: "Farming science, agronomy, and agri-business — the backbone of food systems." },
    { name: "Paramedical", description: "Lab tech, radiology, and allied health support roles — diagnostics and care support." },
    { name: "Animation / VFX", description: "Digital art, motion graphics, and visual effects — creative + technical storytelling." },
  ],
};

const ALL_STREAM_KEYS = Object.keys(STREAM_LABELS);

interface Message {
  role: "user" | "assistant";
  content: string;
}

export default function StreamNarrowingPage() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<Loading />}>
        <NarrowingContent />
      </Suspense>
    </ErrorBoundary>
  );
}

function Loading() {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <Loader2 className="h-10 w-10 animate-spin text-primary" />
      <p className="text-sm font-medium text-muted-foreground uppercase tracking-widest">
        Loading...
      </p>
    </div>
  );
}

function NarrowingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = createClient();

  const streamsParam = searchParams.get("streams") || "";
  const candidateStreams = useMemo(
    () => (streamsParam ? streamsParam.split(",").filter((s) => s in STREAM_LABELS) : []),
    [streamsParam]
  );

  const [showSpecializations, setShowSpecializations] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedStream, setSelectedStream] = useState<string | null>(null);
  const [pendingStream, setPendingStream] = useState<string | null>(null);
  const [selectedSpecializations, setSelectedSpecializations] = useState<string[]>([]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const conversationStarted = useRef(false);
  useEffect(() => {
    if (!conversationStarted.current) {
      conversationStarted.current = true;
      setMessages([
        {
          role: "assistant",
          content: `Based on your profile, the strongest candidate streams are: **${
            candidateStreams.map((s) => STREAM_LABELS[s]).join("** and **")
          }**.\n\nI'd like to help you think through which one fits you better. What draws you to each of these? What kind of work do you imagine yourself doing?`,
        },
      ]);
    }
  }, [candidateStreams]);

  async function handleSend(overrideMessage?: string) {
    const msg = (overrideMessage ?? input).trim();
    if (!msg || loading) return;

    const userMsg: Message = { role: "user", content: msg };
    setMessages((prev) => [...prev, userMsg]);
    if (!overrideMessage) setInput("");
    setLoading(true);

    // Make the assistant aware this is a narrowing conversation and which
    // streams are on the table, so it can actively help converge.
    const streamContext = `Stream narrowing — candidate streams: ${candidateStreams
      .map((s) => STREAM_LABELS[s])
      .join(", ")}. Help the student weigh tradeoffs and converge on one.`;

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMsg.content,
          history: messages.slice(-10),
          pageContext: streamContext,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setMessages((prev) => [...prev, { role: "assistant", content: data.response }]);
      } else {
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: "I'm having trouble connecting right now." },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "I'm having trouble connecting. What feels most right to you?" },
      ]);
    } finally {
      setLoading(false);
    }
  }

  // "Help me decide" — ask the AI to actively propose one best-fit stream from
  // the conversation, so it converges instead of leaving the student to guess.
  function handleHelpMeDecide() {
    const candidateList = candidateStreams.map((s) => STREAM_LABELS[s]).join(" or ");
    handleSend(
      `Based on everything I've said in this conversation, which single stream — ${candidateList} — do you think fits me best, and why? Please recommend one clearly.`
    );
  }

  // Explicit confirm gate: selecting a stream only highlights it; the student
  // must take a separate intentional "Confirm" action before it's locked.
  async function handleConfirmStream() {
    if (!pendingStream) return;
    setSelectedStream(pendingStream);
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { error } = await supabase
        .from("profiles")
        .upsert({ id: user.id, confirmed_stream: pendingStream, current_step: 4 });
      if (error) {
        console.error("Stream confirm failed:", error.message);
        return;
      }
    }
    setShowSpecializations(true);
  }

  function toggleSpecialization(spec: string) {
    setSelectedSpecializations((prev) => {
      if (prev.includes(spec)) return prev.filter((s) => s !== spec);
      // Cap at 2 chosen specializations.
      if (prev.length >= 2) return prev;
      return [...prev, spec];
    });
  }

  async function handleConfirmSpecialization() {
    if (selectedSpecializations.length === 0) return;
    const joined = selectedSpecializations.join(", ");
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { error } = await supabase
        .from("profiles")
        .upsert({ id: user.id, confirmed_specialization: joined, current_step: 5 });
      if (error) {
        console.error("Specialization confirm failed:", error.message);
        return;
      }
    }
    router.push("/colleges");
  }

  const FALLBACK_SPECIALIZATIONS: { name: string; description?: string }[] = [
    { name: "Other — I'll decide later", description: "Skip for now — you can refine this with the assistant later." },
    { name: "Open to any specialization in this stream" },
  ];

  if (candidateStreams.length === 0) {
    return (
      <div className="max-w-2xl mx-auto py-24 text-center">
        <h1 className="text-3xl font-bold text-foreground mb-3">
          No streams to compare yet
        </h1>
        <p className="text-muted-foreground mb-8">
          Complete the guidance step first — it suggests the streams that fit you best, then you can narrow down from here.
        </p>
        <button
          onClick={() => router.push("/guidance")}
          className="synklist-btn-primary px-6 py-3"
        >
          Go to Guidance
        </button>
      </div>
    );
  }

  if (showSpecializations && selectedStream) {
    const specializations = STREAM_SPECIALIZATIONS[selectedStream];
    const hasMapped = specializations && specializations.length > 0;
    // Always offer the "decide later" fallback, even for mapped streams, so a
    // student is never stuck with no path forward.
    const displayOptions = hasMapped
      ? [...specializations, ...FALLBACK_SPECIALIZATIONS]
      : FALLBACK_SPECIALIZATIONS;
    const streamLabel = STREAM_LABELS[selectedStream] || selectedStream.replace(/_/g, " ");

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
        initial={{ opacity: 0 }} 
        animate={{ opacity: 1 }} 
        className="max-w-2xl mx-auto space-y-8"
      >
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            Specializations in {streamLabel}
          </h1>
          <p className="text-lg text-muted-foreground mt-2">
            Pick <span className="text-foreground font-medium">1–2 specializations</span> that interest you. This narrows your college search — you can refine later with the assistant.
          </p>
          <p className="text-xs text-muted-foreground mt-2">
            {selectedSpecializations.length}/2 selected
          </p>
        </div>

        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="grid gap-3"
        >
          {displayOptions.map((spec) => {
            const isSelected = selectedSpecializations.includes(spec.name ?? spec);
            const name = spec.name ?? spec;
            const description = spec.description;
            const disabled = !isSelected && selectedSpecializations.length >= 2;
            return (
              <motion.div variants={item} key={name}>
                <button
                  className={`w-full text-left transition-all p-5 rounded-none border-2 group flex items-start gap-4 ${
                    isSelected
                      ? "border-primary bg-primary/5 shadow-md"
                      : disabled
                        ? "border-border bg-card opacity-50 cursor-not-allowed"
                        : "border-border hover:border-primary/30 bg-card"
                  }`}
                  onClick={() => toggleSpecialization(name)}
                  disabled={disabled}
                >
                  <div
                    className={`flex-shrink-0 mt-0.5 w-6 h-6 rounded-none border-2 flex items-center justify-center transition-colors ${
                      isSelected ? "border-primary bg-primary" : "border-border group-hover:border-primary/40"
                    }`}
                  >
                    {isSelected && <CheckCircle2 className="h-4 w-4 text-primary-foreground" strokeWidth={3} />}
                  </div>
                  <div className="flex-1">
                    <span className={`text-base font-medium block ${isSelected ? "text-primary" : "text-foreground"}`}>
                      {name}
                    </span>
                    {description && (
                      <span className="text-sm text-muted-foreground block mt-1 leading-relaxed">
                        {description}
                      </span>
                    )}
                  </div>
                </button>
              </motion.div>
            );
          })}
        </motion.div>

        <div className="flex justify-end pt-4">
          <button
            onClick={handleConfirmSpecialization}
            disabled={selectedSpecializations.length === 0}
            className={`flex items-center gap-2 px-8 py-4 rounded-none font-medium transition-all ${
              selectedSpecializations.length === 0
                ? "bg-secondary text-muted-foreground cursor-not-allowed"
                : "synklist-btn-primary"
            }`}
          >
            Confirm & Continue
            <ArrowRight className="h-5 w-5" strokeWidth={2.5} />
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-10rem)] max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-foreground">Choose Your Path</h1>
        <p className="text-lg text-muted-foreground mt-2">
          Let&apos;s talk through your options. This is your choice — I&apos;m just here to help you think it through.
        </p>
      </div>

      <div className="premium-card flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {messages.map((msg, i) => (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              key={i} 
              className={`flex gap-4 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              {msg.role === "assistant" && (
                <div className="flex-shrink-0 w-10 h-10 rounded-none bg-primary flex items-center justify-center text-primary-foreground font-mono font-bold text-lg">
                  S
                </div>
              )}
              <div
                className={`max-w-[85%] rounded-none px-5 py-3.5 text-[15px] leading-relaxed ${
                  msg.role === "user" 
                    ? "bg-secondary text-foreground rounded-none" 
                    : "bg-transparent text-foreground border border-border"
                }`}
              >
                {/* Basic markdown bold parsing for the assistant's initial message */}
                {msg.content.split('**').map((part, index) => 
                  index % 2 === 1 ? <strong key={index} className="text-primary font-bold">{part}</strong> : part
                )}
              </div>
            </motion.div>
          ))}
          {loading && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex gap-4 justify-start"
            >
              <div className="flex-shrink-0 w-10 h-10 rounded-none bg-primary flex items-center justify-center text-primary-foreground font-mono font-bold text-lg">
                S
              </div>
              <div className="bg-transparent border border-border rounded-none px-5 py-4 flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-none bg-primary/40 animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-2 h-2 rounded-none bg-primary/40 animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-2 h-2 rounded-none bg-primary/40 animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </motion.div>
          )}
          <div ref={endRef} className="h-4" />
        </div>

        <div className="p-4 bg-background border-t border-border">
          <div className="relative mb-4">
            <input
              type="text"
              placeholder="What draws you to these options? What kind of work excites you?"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSend()}
              disabled={loading}
              className="w-full pl-5 pr-14 py-4 rounded-none border-2 border-border focus:border-primary focus:outline-none bg-card transition-colors text-foreground"
            />
            <button
              onClick={() => handleSend()}
              disabled={loading || !input.trim()}
              className={`absolute right-2 top-2 bottom-2 w-10 rounded-none flex items-center justify-center transition-colors ${
                loading || !input.trim() 
                  ? "bg-secondary text-muted-foreground cursor-not-allowed" 
                  : "bg-primary text-primary-foreground hover:bg-primary-light"
              }`}
            >
              <Send size={18} />
            </button>
          </div>

          <div className="pt-2">
            <div className="flex flex-col sm:flex-row gap-2 mb-4">
              <button
                onClick={handleHelpMeDecide}
                disabled={loading}
                className="flex-1 flex items-center justify-center gap-2 px-5 py-3 rounded-none bg-zinc-900 border border-zinc-700 text-zinc-100 font-medium text-sm hover:bg-zinc-800 transition-colors disabled:opacity-50"
              >
                Help me decide
              </button>
            </div>

            <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-3 text-center">
              Or pick a stream to confirm — your top picks are marked
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {ALL_STREAM_KEYS.map((stream) => {
                const isPending = pendingStream === stream;
                const isSuggested = candidateStreams.includes(stream);
                return (
                  <button
                    key={stream}
                    onClick={() => setPendingStream(stream)}
                    className={`flex items-center justify-between px-5 py-3 rounded-none border transition-colors group text-left ${
                      isPending
                        ? "border-zinc-300 bg-zinc-800/80"
                        : "border-zinc-700 bg-zinc-900/60 hover:border-zinc-500 hover:bg-zinc-800/60"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span className={`font-medium text-sm ${isPending ? "text-zinc-100" : "text-zinc-100"}`}>
                        {STREAM_LABELS[stream]}
                      </span>
                      {isSuggested && (
                        <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 bg-zinc-800 text-zinc-100 border border-zinc-700">
                          Suggested
                        </span>
                      )}
                    </span>
                    {isPending && <CheckCircle2 size={16} className="text-emerald-500" />}
                  </button>
                );
              })}
            </div>

            {pendingStream && (
              <div className="mt-4 p-4 rounded-none border border-primary/30 bg-primary/5 flex items-center justify-between gap-4">
                <p className="text-sm text-foreground">
                  Confirm <span className="font-bold text-primary">{STREAM_LABELS[pendingStream]}</span> as your stream?
                </p>
                <button
                  onClick={handleConfirmStream}
                  disabled={loading}
                  className="synklist-btn-primary px-6 py-2.5 text-sm flex items-center gap-2"
                >
                  Confirm & Continue
                  <ArrowRight size={16} />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
