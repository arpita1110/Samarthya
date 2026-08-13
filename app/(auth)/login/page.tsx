"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { ArrowLeft, GraduationCap } from "lucide-react";
import { motion } from "framer-motion";
import { CornerAccents, PulsingDot, ScanLine, SectionBadge } from "@/components/sl-motifs";

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
      <path
        d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"
        fill="#4285F4"
      />
      <path
        d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.26c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"
        fill="#34A853"
      />
      <path
        d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"
        fill="#FBBC05"
      />
      <path
        d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"
        fill="#EA4335"
      />
    </svg>
  );
}

export default function LoginPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGoogleSignIn() {
    setIsLoading(true);
    setError(null);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/api/auth/callback`,
        },
      });

      if (error) {
        setError("Something went wrong. Please try again.");
        setIsLoading(false);
      }
    } catch {
      setError("Something went wrong. Please try again.");
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Ambient radial dot grid */}
      <div
        aria-hidden
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: "radial-gradient(rgba(255,255,255,0.05) 1px, transparent 0)",
          backgroundSize: "32px 32px",
        }}
      />
      {/* Ambient emerald glow */}
      <div className="absolute -top-40 left-1/2 -translate-x-1/2 h-[500px] w-[700px] bg-white/5 blur-3xl pointer-events-none" />
      {/* Ambient scanner sweep */}
      <motion.div
        aria-hidden
        className="absolute inset-0 pointer-events-none bg-gradient-to-b from-transparent via-zinc-500/[0.04] to-transparent"
        animate={{ y: ["-100%", "100%"] }}
        transition={{ duration: 9, repeat: Infinity, ease: "linear" }}
      />

      <div className="absolute top-6 left-6 flex items-center gap-4">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft size={16} />
          Back
        </Link>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="relative z-10 w-full max-w-md"
      >
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2 mb-8">
            <div className="w-9 h-9 bg-secondary border border-border flex items-center justify-center">
              <GraduationCap size={20} />
            </div>
            <span className="font-sans text-2xl font-bold tracking-tight">Samarthya</span>
          </Link>
          <h1 className="text-3xl font-bold tracking-tight mb-2">Welcome back</h1>
          <p className="text-muted-foreground">Sign in to continue to your dashboard.</p>
        </div>

        <div className="relative border border-zinc-800 bg-zinc-950/80 backdrop-blur-xl shadow-2xl p-8 w-full">
          <CornerAccents size="md" inset={12} animate />
          <ScanLine duration={5} />
          <div className="relative">
            {error && (
              <div className="mb-6 p-4 bg-destructive/10 border border-destructive/20 text-destructive text-sm">
                {error}
              </div>
            )}

            <div className="flex justify-center mb-8">
              <SectionBadge label="Secure Access" live className="mb-0" />
            </div>

            <button
              onClick={handleGoogleSignIn}
              disabled={isLoading}
              className="w-full sl-btn-secondary flex items-center justify-center gap-3 px-4 py-3"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-muted-foreground border-t-primary animate-spin" />
              ) : (
                <GoogleIcon />
              )}
              {isLoading ? "Redirecting…" : "Continue with Google"}
            </button>

            <div className="mt-8 flex items-center justify-center gap-2 text-xs font-mono text-muted-foreground">
              <PulsingDot live />
              256-BIT ENCRYPTED
            </div>

            <p className="mt-4 text-center text-xs text-muted-foreground leading-relaxed">
              By continuing, you agree to our terms. Your data is encrypted
              and never shared with third parties.
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
