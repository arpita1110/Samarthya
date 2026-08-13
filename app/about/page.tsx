import { SitePage } from "@/components/site-page";
import { Target, Shield, Network, Users } from "lucide-react";

export const metadata = { title: "About Us — Samarthya" };

const VALUES = [
  {
    icon: Target,
    title: "Accuracy over volume",
    desc: "We'd rather show you five verified options than fifty guesses. Every data point is sourced or explicitly flagged as unverified.",
  },
  {
    icon: Shield,
    title: "No lead-selling, ever",
    desc: "Our model is product-first. We don't sell student data to colleges, brokers, or anyone else.",
  },
  {
    icon: Network,
    title: "Engine-first, human-supervised",
    desc: "The AI engine does the heavy computation; our team curates and verifies the underlying data.",
  },
  {
    icon: Users,
    title: "Built with families",
    desc: "Every feature is shaped by interviews with Indian students and parents navigating the post-12th decision.",
  },
];

export default function AboutPage() {
  return (
    <SitePage
      badge="About Us"
      title="Why Samarthya exists"
      subtitle="The decision after 12th is one of the biggest a family makes — and one of the worst-served by information."
    >
      <div className="space-y-8">
        <p className="text-lg text-muted-foreground leading-relaxed">
          Most students pick a stream on hearsay, a college on a brochure, and discover the
          real fee structure only at admission. Scholarships that could change the math sit
          undiscovered in government portals. Parents spend weeks on phone calls that
          produce more confusion than clarity.
        </p>
        <p className="text-lg text-muted-foreground leading-relaxed">
          Samarthya was built to replace that chaos with a system: an AI engine that ingests
          your real signals — marksheet, entrance-exam ranks, interests, income, domicile —
          and computes what actually applies to you. Colleges where your rank clears the
          closing cutoff. Scholarships you demonstrably qualify for. Net costs your family
          can plan around.
        </p>
        <p className="text-lg text-muted-foreground leading-relaxed">
          We believe a decision this important deserves transparency. That&apos;s why every
          recommendation in Samarthya is traceable to a rule, a rank, or a source — and why
          anything the engine can&apos;t verify is clearly marked as such.
        </p>

        <div className="grid md:grid-cols-2 gap-6 pt-6">
          {VALUES.map((v) => (
            <div key={v.title} className="p-6 bg-secondary border border-border">
              <v.icon size={22} className="mb-3" />
              <h3 className="font-bold mb-2">{v.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{v.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </SitePage>
  );
}
