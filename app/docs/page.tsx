"use client";

import { ArrowRight, ScanLine as ScanIcon, Network, BarChart3, Target, Wallet, Gift, BrainCircuit } from "lucide-react";
import { SitePage } from "@/components/site-page";
import Link from "next/link";

const SECTIONS = [
  {
    icon: ScanIcon,
    title: "1. Build your profile",
    body: "Upload a photo of your 12th marksheet — the OCR engine reads it and pre-fills your marks. Add your entrance-exam results (JEE Mains, JEE Advanced, NEET, COMEDK, state CETs). These ranks are what actually drive admissions, so enter them carefully. The 12th percentage acts only as a minimum-eligibility gate.",
  },
  {
    icon: BrainCircuit,
    title: "2. Complete the questionnaire",
    body: "A two-round adaptive questionnaire probes your interests and working style. Round one asks broad questions; round two selects follow-ups based on your answers. The engine computes a deterministic signal vector from your responses — the AI rephrases questions, but the scoring is rule-based.",
  },
  {
    icon: Network,
    title: "3. Get stream guidance",
    body: "The engine rates all five streams for you using a 60% academic / 40% qualitative blend. The narrowing step lets you discuss trade-offs with the assistant, then explicitly confirm a stream and pick 1–2 specializations.",
  },
  {
    icon: Target,
    title: "4. Find colleges",
    body: "College search runs live web research with your confirmed specialization and preferred city. Each result shows admission criteria by exam — your rank versus the college's closing rank (JEE Mains / NEET / state CET / COMEDK). Results you've seen are cached in your browser session so navigation doesn't re-run searches.",
  },
  {
    icon: Wallet,
    title: "5. Compare net costs",
    body: "Shortlist up to 3 colleges and toggle the scholarships you want applied. The compare page ranks them into Top Match, Best Alternative Value, and Best Fit Balance — three distinct colleges, each with the net-cost breakdown you configured.",
  },
  {
    icon: Gift,
    title: "6. Check scholarships",
    body: "Scholarships combine admin-verified curated schemes with live-researched ones (marked Unverified until confirmed). Eligibility is deterministic: marks, income, category, and state are checked against each scheme's rules.",
  },
  {
    icon: BarChart3,
    title: "7. Ask the assistant",
    body: "The floating assistant (bottom-right) is context-aware — it knows which page you're on and your full profile. Ask it to explain anything: cutoffs, specializations, cost breakdowns, or what to do next.",
  },
];

export default function DocsPage() {
  return (
    <SitePage
      badge="Documentation"
      title="How to use Samarthya"
      subtitle="A seven-step walkthrough of the entire flow — from marksheet to final shortlist."
    >
      <div className="space-y-8">
        {SECTIONS.map((s) => (
          <div key={s.title} className="flex items-start gap-5 p-6 bg-secondary border border-border">
            <div className="p-3 bg-card border border-border shrink-0">
              <s.icon size={20} />
            </div>
            <div>
              <h2 className="font-bold mb-2">{s.title}</h2>
              <p className="text-muted-foreground leading-relaxed text-sm">{s.body}</p>
            </div>
          </div>
        ))}

        <div className="pt-4 flex flex-col sm:flex-row gap-4">
          <Link href="/login" className="sl-btn-primary justify-center gap-2">
            Start the flow <ArrowRight size={16} />
          </Link>
          <Link href="/contact" className="sl-btn-secondary justify-center">
            Still stuck? Contact us
          </Link>
        </div>
      </div>
    </SitePage>
  );
}
