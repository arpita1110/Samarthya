"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ErrorBoundary } from "@/components/error-boundary";
import { Loader2, CheckCircle2, ArrowRight, ArrowLeft, AlertCircle } from "lucide-react";
import { computeSignalVector, topStreamsFromVector } from "@/lib/questionnaire-engine";
import type { QuestionnaireAnswer, SignalCategory } from "@/lib/questionnaire-engine";
import { getSessionCache, setSessionCache } from "@/lib/session-cache";
import { SectionBadge } from "@/components/sl-motifs";
import { motion, AnimatePresence } from "framer-motion";

interface GeneratedQuestion {
  id: string;
  questionText: string;
  options: {
    id: string;
    text: string;
    signals: Partial<Record<SignalCategory, number>>;
  }[];
}

export default function QuestionnairePage() {
  return (
    <ErrorBoundary>
      <QuestionnaireContent />
    </ErrorBoundary>
  );
}

function QuestionnaireContent() {
  const router = useRouter();
  const supabase = createClient();
  const [round, setRound] = useState<1 | 2>(1);
  const [questions, setQuestions] = useState<GeneratedQuestion[]>([]);
  const [round1Answers, setRound1Answers] = useState<QuestionnaireAnswer[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<QuestionnaireAnswer[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingRound2, setLoadingRound2] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [direction, setDirection] = useState(1);

  useEffect(() => {
    async function load() {
      try {
        // Cache round-1 questions per user so back-and-forth navigation doesn't
        // re-run the 9s Claude call (cleared when the tab closes).
        const { data: { user } } = await supabase.auth.getUser();
        const cacheKey = user ? `questionnaire:r1:${user.id}` : null;
        const cached = cacheKey ? getSessionCache<typeof questions>(cacheKey) : null;
        if (cached && cached.length > 0) {
          setQuestions(cached);
          setLoading(false);
          return;
        }

        const res = await fetch("/api/questionnaire", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ round: 1 }),
        });
        if (!res.ok) throw new Error("Failed to load questions");
        const data = await res.json();
        if (!data.questions || data.questions.length === 0) {
          setError("No questions available right now. Please try again.");
        } else {
          setQuestions(data.questions);
          if (cacheKey) setSessionCache(cacheKey, data.questions, 30 * 60 * 1000);
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not load questions");
      } finally {
        setLoading(false);
      }
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleSelect(questionId: string, optionId: string, signals: Partial<Record<SignalCategory, number>>) {
    setAnswers((prev) => {
      const existing = prev.findIndex((a) => a.questionId === questionId);
      const answer: QuestionnaireAnswer = {
        questionId,
        selectedOption: optionId,
        signalWeights: signals as Record<SignalCategory, number>,
      };
      if (existing >= 0) {
        const next = [...prev];
        next[existing] = answer;
        return next;
      }
      return [...prev, answer];
    });
  }

  async function handleNext() {
    // End of round 1 — fetch round 2 with the round-1 answers so it adapts.
    if (round === 1 && currentIndex === questions.length - 1) {
      setLoadingRound2(true);
      setError(null);
      try {
        const res = await fetch("/api/questionnaire", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ round: 2, round1Answers: answers }),
        });
        if (!res.ok) throw new Error("Failed to load follow-up questions");
        const data = await res.json();
        if (!data.questions || data.questions.length === 0) {
          setError("No follow-up questions available. Please try again.");
          setLoadingRound2(false);
          return;
        }
        setRound1Answers(answers);
        setQuestions(data.questions);
        setAnswers([]);
        setCurrentIndex(0);
        setDirection(1);
        setRound(2);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not load follow-up questions");
      } finally {
        setLoadingRound2(false);
      }
      return;
    }

    if (currentIndex < questions.length - 1) {
      setDirection(1);
      setCurrentIndex((i) => i + 1);
    }
  }

  function handlePrev() {
    if (currentIndex > 0) {
      setDirection(-1);
      setCurrentIndex((i) => i - 1);
    }
  }

  async function handleSubmit() {
    setSaving(true);
    setError(null);
    // Combine round-1 + round-2 answers into one signal vector.
    const allAnswers = [...round1Answers, ...answers];
    const vector = computeSignalVector(allAnswers);
    const top = topStreamsFromVector(vector, 2);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setError("You must be signed in to save your answers.");
      setSaving(false);
      return;
    }

    const { error: upsertError } = await supabase
      .from("profiles")
      .upsert({
        id: user.id,
        questionnaire_vector: vector,
        current_step: 3,
      });

    if (upsertError) {
      console.error("Questionnaire save failed:", upsertError.message);
      setError("Could not save your answers. Please try again.");
      setSaving(false);
      return;
    }

    router.push(`/guidance?streams=${top.map((s) => s.category).join(",")}`);
    setSaving(false);
  }

  if (loading || loadingRound2) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-6">
        <div className="relative">
          <Loader2 className="h-12 w-12 animate-spin text-primary opacity-20" />
          <Loader2 className="h-12 w-12 animate-spin text-primary absolute inset-0" style={{ animationDuration: '3s' }} />
        </div>
        <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest">
          {loading ? "Preparing your personalized assessment" : "Crafting follow-up questions based on your answers"}
        </p>
      </div>
    );
  }

  if (error && questions.length === 0) {
    return (
      <div className="sl-card p-10 text-center max-w-lg mx-auto">
        <AlertCircle className="h-10 w-10 text-destructive mx-auto mb-4" />
        <p className="text-destructive font-medium mb-6">{error}</p>
        <button
          className="sl-btn-primary px-6 py-3"
          onClick={() => window.location.reload()}
        >
          Try Again
        </button>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="sl-card p-10 text-center max-w-lg mx-auto">
        <p className="text-muted-foreground mb-6">No questions are available right now.</p>
        <button
          className="sl-btn-primary px-6 py-3"
          onClick={() => window.location.reload()}
        >
          Try Again
        </button>
      </div>
    );
  }

  const question = questions[currentIndex];
  const selectedAnswer = answers.find((a) => a.questionId === question?.id);
  const progressPercent = (currentIndex / questions.length) * 100;
  const isComplete = answers.length >= questions.length;

  const variants = {
    enter: (direction: number) => ({ x: direction > 0 ? 50 : -50, opacity: 0 }),
    center: { zIndex: 1, x: 0, opacity: 1 },
    exit: (direction: number) => ({ zIndex: 0, x: direction < 0 ? 50 : -50, opacity: 0 }),
  };

  return (
    <div className="max-w-3xl mx-auto pb-12">
      <div className="mb-10">
        <SectionBadge label={`Round ${round} of 2`} className="mb-4" />
        <h1 className="text-3xl font-sans font-bold text-foreground">What Drives You?</h1>
        <p className="text-muted-foreground mt-2 text-lg">
          Answer honestly — there are no right or wrong answers. {round === 1
            ? "These broad questions help us see where you lean."
            : "These follow-ups dig deeper based on what you said earlier."}
        </p>

        <div className="mt-8">
          <div className="flex justify-between text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
            <span>Question {currentIndex + 1} of {questions.length}</span>
            <span>{Math.round(progressPercent)}% Completed</span>
          </div>
          <div className="h-2 w-full bg-secondary rounded-none overflow-hidden">
            <motion.div
              className="h-full bg-primary"
              initial={{ width: 0 }}
              animate={{ width: `${progressPercent}%` }}
              transition={{ duration: 0.5, ease: "easeInOut" }}
            />
          </div>
        </div>
      </div>

      {error && (
        <div className="sl-card p-4 mb-6 border border-destructive/30 flex items-start gap-3">
          <AlertCircle className="text-destructive shrink-0 mt-0.5" size={18} />
          <p className="text-sm text-destructive">{error}</p>
        </div>
      )}

      <div className="relative min-h-[400px]">
        <AnimatePresence initial={false} custom={direction} mode="wait">
          <motion.div
            key={`${round}-${currentIndex}`}
            custom={direction}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="w-full absolute"
          >
            <div className="sl-card p-6 md:p-10 mb-8">
              <h2 className="text-2xl font-sans font-semibold text-foreground mb-2 leading-tight">
                {question.questionText}
              </h2>
              <p className="text-sm text-muted-foreground mb-8">Pick the option that feels most like you.</p>

              <div className="space-y-4">
                {question.options.map((option) => {
                  const isSelected = selectedAnswer?.selectedOption === option.id;
                  return (
                    <button
                      key={option.id}
                      onClick={() => handleSelect(question.id, option.id, option.signals)}
                      className={`w-full text-left p-5 rounded-none border-2 transition-all duration-200 group flex items-start gap-4 ${
                        isSelected
                          ? "border-primary bg-primary/5 shadow-md"
                          : "border-border hover:border-primary/30 bg-background"
                      }`}
                    >
                      <div
                        className={`flex-shrink-0 mt-0.5 w-6 h-6 rounded-none border-2 flex items-center justify-center transition-colors ${
                          isSelected ? "border-primary bg-primary" : "border-border group-hover:border-primary/40"
                        }`}
                      >
                        {isSelected && <CheckCircle2 className="h-4 w-4 text-primary-foreground" strokeWidth={3} />}
                      </div>
                      <span className={`text-base font-medium ${isSelected ? "text-primary" : "text-foreground"}`}>
                        {option.text}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-between items-center">
              <button
                onClick={handlePrev}
                disabled={currentIndex === 0}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-none font-medium transition-colors ${
                  currentIndex === 0
                    ? "text-muted-foreground/50 cursor-not-allowed"
                    : "text-foreground hover:bg-secondary"
                }`}
              >
                <ArrowLeft className="h-4 w-4" />
                Previous
              </button>

              {currentIndex < questions.length - 1 ? (
                <button
                  onClick={handleNext}
                  disabled={!selectedAnswer || loadingRound2}
                  className={`flex items-center gap-2 px-6 py-3 rounded-none font-medium transition-all ${
                    !selectedAnswer || loadingRound2
                      ? "bg-secondary text-muted-foreground cursor-not-allowed"
                      : "sl-btn-primary"
                  }`}
                >
                  Next Question
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : round === 1 ? (
                // End of round 1 — fetch round 2 (follow-ups shaped by these
                // answers). Do NOT submit yet.
                <button
                  onClick={() => handleNext()}
                  disabled={!selectedAnswer || loadingRound2 || saving}
                  className={`flex items-center gap-2 px-8 py-3.5 rounded-none font-semibold transition-all ${
                    !selectedAnswer || loadingRound2 || saving
                      ? "bg-secondary text-muted-foreground cursor-not-allowed"
                      : "sl-btn-primary"
                  }`}
                >
                  {loadingRound2 ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      Crafting follow-ups...
                    </>
                  ) : (
                    <>
                      Continue to follow-ups
                      <ArrowRight className="h-5 w-5" strokeWidth={2.5} />
                    </>
                  )}
                </button>
              ) : (
                <button
                  onClick={handleSubmit}
                  disabled={!isComplete || saving}
                  className={`flex items-center gap-2 px-8 py-3.5 rounded-none font-semibold transition-all ${
                    !isComplete || saving
                      ? "bg-secondary text-muted-foreground cursor-not-allowed"
                      : "sl-btn-primary"
                  }`}
                >
                  {saving ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      Computing Matches...
                    </>
                  ) : (
                    <>
                      See My Recommendations
                      <ArrowRight className="h-5 w-5" strokeWidth={2.5} />
                    </>
                  )}
                </button>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
