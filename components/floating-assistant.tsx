"use client";

import { useState, useRef, useEffect, type KeyboardEvent } from "react";
import { usePathname } from "next/navigation";
import { MessageCircle, X, Send, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface Message {
  role: "user" | "assistant";
  content: string;
}

const PAGE_CONTEXT: Record<string, string> = {
  "/profile": "Profile builder (marks, interests, location).",
  "/questionnaire": "Two-round adaptive questionnaire.",
  "/guidance": "Stream guidance — all streams rated.",
  "/guidance/narrowing": "Narrowing down between streams.",
  "/colleges": "College search — live web results.",
  "/colleges/compare": "Comparing shortlisted colleges + final options.",
  "/scholarships": "Scholarship matching.",
  "/settings": "Settings & preferences.",
  "/admin": "Admin panel.",
};

/**
 * Floating corner assistant. Lives in the dashboard layout so it's available
 * on every page. Sends the current pathname as page context so the assistant
 * is page-aware (per the product requirement), alongside the profile context
 * the /api/chat route already loads server-side.
 */
export function FloatingAssistant() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, open]);

  async function handleSend() {
    const msg = input.trim();
    if (!msg || loading) return;

    const userMsg: Message = { role: "user", content: msg };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);
    setError(null);

    const pageContext = PAGE_CONTEXT[pathname]
      ? `${pathname} — ${PAGE_CONTEXT[pathname]}`
      : `Page: ${pathname}`;

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: msg,
          history: messages.slice(-8),
          pageContext,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Could not reach the assistant.");
        setLoading(false);
        return;
      }

      const data = await res.json();
      setMessages((prev) => [...prev, { role: "assistant", content: data.response }]);
    } catch {
      setError("Could not reach the assistant. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-50 print:hidden">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            className="absolute bottom-16 right-0 w-[min(92vw,24rem)] h-[min(70vh,30rem)] flex flex-col sl-card overflow-hidden shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-secondary/50">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-none bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                  <MessageCircle size={15} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground leading-none">Samarthya Assistant</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    {PAGE_CONTEXT[pathname] ? `Aware of this page` : "Context-aware"}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-none text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                aria-label="Close assistant"
              >
                <X size={16} />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.length === 0 && (
                <div className="text-center py-8">
                  <p className="text-sm text-muted-foreground">
                    Ask me anything about your options, a college, or what to do next.
                  </p>
                  <div className="mt-4 space-y-2">
                    {["Which stream fits me best?", "What will a college really cost me?", "Explain a specialization"].map((s) => (
                      <button
                        key={s}
                        onClick={() => {
                          setInput(s);
                        }}
                        className="block w-full text-left text-xs px-3 py-2 rounded-none border border-border bg-secondary/50 text-muted-foreground hover:text-foreground hover:border-primary/30 transition-colors"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[85%] rounded-none px-3.5 py-2.5 text-sm leading-relaxed ${
                      msg.role === "user"
                        ? "bg-primary text-primary-foreground rounded-none"
                        : "bg-secondary border border-border text-foreground rounded-none"
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex justify-start">
                  <div className="bg-secondary border border-border rounded-none rounded-none px-4 py-3 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-none bg-primary/50 animate-bounce" style={{ animationDelay: "0ms" }} />
                    <span className="w-1.5 h-1.5 rounded-none bg-primary/50 animate-bounce" style={{ animationDelay: "150ms" }} />
                    <span className="w-1.5 h-1.5 rounded-none bg-primary/50 animate-bounce" style={{ animationDelay: "300ms" }} />
                  </div>
                </div>
              )}

              {error && (
                <div className="text-xs text-destructive px-2">{error}</div>
              )}

              <div ref={endRef} />
            </div>

            {/* Input */}
            <div className="p-3 border-t border-border bg-secondary/50">
              <div className="relative">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask about your options…"
                  rows={1}
                  className="w-full resize-none pr-12 pl-4 py-3 rounded-none bg-card border border-border focus:border-muted-foreground/50 focus:outline-none text-sm text-foreground placeholder:text-muted-foreground/60 max-h-32"
                />
                <button
                  onClick={handleSend}
                  disabled={loading || !input.trim()}
                  className={`absolute right-1.5 top-1.5 bottom-1.5 w-9 rounded-none flex items-center justify-center transition-colors ${
                    loading || !input.trim()
                      ? "bg-secondary text-muted-foreground cursor-not-allowed"
                      : "bg-primary text-primary-foreground hover:opacity-90"
                  }`}
                  aria-label="Send"
                >
                  {loading ? <Loader2 size={16} className="animate-spin" /> : <Send size={15} />}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toggle button — terminal AI console */}
      <motion.button
        onClick={() => setOpen((o) => !o)}
        className="relative w-14 h-14 bg-zinc-900/90 border border-zinc-700 text-zinc-100 backdrop-blur-xl shadow-2xl flex items-center justify-center"
        whileHover={{ scale: 1.1, rotate: 3 }}
        whileTap={{ scale: 0.95 }}
        animate={{
          boxShadow: [
            "0 0 0 0 rgba(34,197,94,0.3), 0 10px 30px -10px rgba(0,0,0,0.6)",
            "0 0 0 10px rgba(34,197,94,0), 0 10px 30px -10px rgba(0,0,0,0.6)",
            "0 0 0 0 rgba(34,197,94,0.3), 0 10px 30px -10px rgba(0,0,0,0.6)",
          ],
        }}
        transition={{
          boxShadow: { duration: 3, repeat: Infinity },
        }}
        aria-label={open ? "Close assistant" : "Open assistant"}
      >
        {/* 90-degree corner accents */}
        <span className="pointer-events-none absolute top-1.5 left-1.5 w-2 h-2 border-t border-l border-zinc-500/60" />
        <span className="pointer-events-none absolute top-1.5 right-1.5 w-2 h-2 border-t border-r border-zinc-500/60" />
        <span className="pointer-events-none absolute bottom-1.5 left-1.5 w-2 h-2 border-b border-l border-zinc-500/60" />
        <span className="pointer-events-none absolute bottom-1.5 right-1.5 w-2 h-2 border-b border-r border-zinc-500/60" />
        {/* SYSTEM ONLINE status dot */}
        <motion.span
          className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-green-500"
          animate={{ opacity: [0.7, 1, 0.7] }}
          transition={{ duration: 2, repeat: Infinity }}
        />
        {open ? <X size={22} /> : <MessageCircle size={22} />}
      </motion.button>
    </div>
  );
}
