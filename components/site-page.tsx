"use client";

import { motion } from "framer-motion";
import { CornerAccents, ScanLine, SectionBadge } from "@/components/sl-motifs";
import { SiteNav, SiteFooter } from "@/components/site-shell";

export function SitePage({
  badge,
  title,
  subtitle,
  children,
}: {
  badge: string;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteNav />
      <main className="max-w-4xl mx-auto px-6 py-24">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <SectionBadge label={badge} className="mb-4" />
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">{title}</h1>
          {subtitle && <p className="text-lg text-muted-foreground mb-12">{subtitle}</p>}
          <div className="sl-card p-8 md:p-12">
            <CornerAccents size="md" inset={16} animate />
            <ScanLine duration={7} />
            <div className="relative prose-samarthya">{children}</div>
          </div>
        </motion.div>
      </main>
      <SiteFooter />
    </div>
  );
}
