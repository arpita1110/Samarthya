"use client";

import { useState, useRef, useEffect } from "react";
import { ErrorBoundary } from "@/components/error-boundary";
import { Send, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface Message {
  role: "user" | "assistant";
  content: string;
}

export default function AssistantPage() {
  return (
    <ErrorBoundary>
      <AssistantContent />
    </ErrorBoundary>
  );
}

function AssistantContent() {
    const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function handleSend() {
    if (!input.trim() || loading) return;

    const userMessage: Message = { role: "user", content: input.trim() };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);
    setError(null);

    try {
      // Read the page the user came from (?context=...) so the assistant is
      // aware of the page context, not just the profile.
      const contextParam = typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("context") ?? undefined
        : undefined;

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMessage.content,
          history: messages.slice(-10),
          pageContext: contextParam,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        setError(err.error || "Failed to get response");
        return;
      }

      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.response },
      ]);
    } catch {
      setError("Could not reach the assistant. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col h-[calc(100vh-10rem)] max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="font-sans text-3xl font-bold text-foreground tracking-tight">AI Assistant</h1>
        <p className="text-lg text-muted-foreground mt-2 font-light">
          Ask about colleges, scholarships, or career paths. I have your profile data for personalized answers.
        </p>
      </div>

      <div className="sl-card flex-1 flex flex-col overflow-hidden bg-background border-border">
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {messages.length === 0 && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto"
            >
              <div className="w-20 h-20 bg-secondary border border-border rounded-none flex items-center justify-center mb-6 text-primary relative">
                <Sparkles size={32} className="absolute inset-0 m-auto animate-pulse" />
              </div>
              <h2 className="text-xl font-sans font-bold text-foreground mb-3 tracking-tight">How can I help you today?</h2>
              <p className="text-muted-foreground mb-8 font-light">
                I&apos;m your personal education copilot. Ask me anything about your options.
              </p>
              
              <div className="w-full space-y-3">
                <button 
                  onClick={() => setInput('What engineering streams can I get with my marks?')}
                  className="w-full p-4 rounded-none border border-border bg-secondary hover:border-muted-foreground/40 hover:bg-secondary text-sm text-left transition-colors font-medium text-foreground"
                >
                  {`"What engineering streams can I get with my marks?"`}
                </button>
                <button 
                  onClick={() => setInput('Am I eligible for any government scholarships?')}
                  className="w-full p-4 rounded-none border border-border bg-secondary hover:border-muted-foreground/40 hover:bg-secondary text-sm text-left transition-colors font-medium text-foreground"
                >
                  {`"Am I eligible for any government scholarships?"`}
                </button>
              </div>
            </motion.div>
          )}

          {messages.map((msg, i) => (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              key={i} 
              className={`flex gap-4 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              {msg.role === "assistant" && (
                <div className="flex-shrink-0 w-10 h-10 rounded-none bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-primary font-sans font-bold text-lg">
                  S
                </div>
              )}
              <div
                className={`max-w-[85%] rounded-none px-5 py-3.5 text-[15px] leading-relaxed whitespace-pre-wrap ${
                  msg.role === "user" 
                    ? "bg-secondary text-foreground rounded-none border border-border" 
                    : "bg-transparent text-foreground border border-border"
                }`}
              >
                {msg.content}
              </div>
            </motion.div>
          ))}

          <AnimatePresence>
            {loading && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex gap-4 justify-start"
              >
                <div className="flex-shrink-0 w-10 h-10 rounded-none bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-primary font-sans font-bold text-lg">
                  S
                </div>
                <div className="bg-transparent border border-border rounded-none px-5 py-4 flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-none bg-primary/40 animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-2 h-2 rounded-none bg-primary/40 animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-2 h-2 rounded-none bg-primary/40 animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {error && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="text-center text-sm text-destructive bg-destructive/10 p-4 rounded-none flex items-center justify-between"
              >
                <span>{error}</span>
                <button className="text-destructive font-medium underline" onClick={() => setError(null)}>
                  Dismiss
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <div ref={endRef} className="h-4" />
        </div>

        <div className="p-4 bg-background border-t border-border">
          <div className="relative">
            <input
              type="text"
              placeholder="Ask about colleges, eligibility, or career paths..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSend()}
              disabled={loading}
              className="sl-input w-full pl-5 pr-14 py-4 text-[15px]"
            />
            <button 
              onClick={handleSend} 
              disabled={loading || !input.trim()}
              className={`absolute right-2 top-2 bottom-2 w-10 rounded-none flex items-center justify-center transition-all ${
                loading || !input.trim() 
                  ? "bg-secondary text-muted-foreground cursor-not-allowed border border-border" 
                  : "sl-btn-primary"
              }`}
            >
              <Send size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
