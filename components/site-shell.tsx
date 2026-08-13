"use client";

import Link from "next/link";
import { GraduationCap } from "lucide-react";
import { motion } from "framer-motion";
import { PulsingDot } from "@/components/sl-motifs";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact" },
  { href: "/docs", label: "Docs" },
];

const FOOTER_LINKS = [
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact" },
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms & Conditions" },
  { href: "/docs", label: "Documentation" },
];

export function SiteNav() {
  return (
    <motion.nav
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="glass-panel sticky top-0 z-50 border-x-0 border-t-0"
    >
      <div className="max-w-7xl mx-auto px-6 sm:px-8 py-5 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="relative flex h-8 w-8 items-center justify-center bg-secondary border border-border">
            <GraduationCap size={18} />
          </span>
          <span className="font-sans text-xl font-bold tracking-tight">Samarthya</span>
        </Link>
        <div className="hidden md:flex items-center gap-6">
          {NAV_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="text-sm font-mono uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors"
            >
              {l.label}
            </Link>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <Link href="/login" className="sl-btn-secondary px-5 py-2 text-sm">
            Sign in
          </Link>
        </div>
      </div>
    </motion.nav>
  );
}

export function SiteFooter() {
  return (
    <footer className="relative bg-background border-t border-border overflow-hidden">
      <div
        aria-hidden
        className="absolute inset-0 opacity-[0.05] dark:opacity-[0.04]"
        style={{
          backgroundImage:
            "linear-gradient(45deg, transparent 25%, currentColor 25%, currentColor 50%, transparent 50%, transparent 75%, currentColor 75%)",
          backgroundSize: "32px 32px",
        }}
      />
      <div className="relative max-w-7xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 mb-12">
          <div>
            <div className="flex items-center gap-2.5 mb-4">
              <span className="flex h-8 w-8 items-center justify-center bg-secondary border border-border">
                <GraduationCap size={18} />
              </span>
              <span className="font-bold tracking-tight text-lg">Samarthya</span>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-xs">
              Your decision copilot for life after 12th — colleges, scholarships, and careers, decoded by our AI engine.
            </p>
          </div>
          <div>
            <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-4">
              Company
            </p>
            <div className="grid grid-cols-2 gap-3">
              {FOOTER_LINKS.slice(0, 4).map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  {l.label}
                </Link>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-4">
              Resources
            </p>
            <div className="flex flex-col gap-3">
              <Link href="/docs" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                Documentation
              </Link>
              <Link href="/login" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                Get started
              </Link>
            </div>
          </div>
        </div>
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 pt-8 border-t border-border">
          <div className="flex items-center gap-2">
            <PulsingDot />
            <span className="text-xs font-mono text-muted-foreground">SYSTEM OPERATIONAL</span>
          </div>
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} Samarthya. Built for Indian students and their families.
          </p>
        </div>
      </div>
    </footer>
  );
}
