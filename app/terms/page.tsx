import { SitePage } from "@/components/site-page";

export const metadata = { title: "Terms & Conditions — Samarthya" };

const SECTIONS = [
  {
    h: "1. Acceptance of terms",
    p: "By creating an account or using Samarthya, you agree to these Terms & Conditions. If you do not agree, please do not use the service.",
  },
  {
    h: "2. What Samarthya provides",
    p: "Samarthya is a decision-support tool that researches colleges and scholarships, computes eligibility, and presents recommendations. It is provided for informational purposes only.",
  },
  {
    h: "3. Not professional advice",
    p: "Nothing on Samarthya constitutes legal, financial, or professional admissions advice. Admission outcomes depend on official authorities, exam results, seat allocation processes, and factors outside our control. Always confirm critical details (cutoffs, fees, scholarship rules) on official college and government portals before acting.",
  },
  {
    h: "4. Accuracy and 'Unverified' data",
    p: "Our engine distinguishes verified (curated) information from live-researched information, which may be labelled Unverified. Unverified data is provided as a starting point for your own confirmation, not as a guarantee.",
  },
  {
    h: "5. Acceptable use",
    p: "You agree not to misuse the service: no scraping, no automated bulk queries, no attempts to access other users' data, and no abuse of the assistant. We may rate-limit or suspend accounts that violate these terms.",
  },
  {
    h: "6. Account",
    p: "You sign in with Google. You are responsible for keeping your account secure and for all activity under it.",
  },
  {
    h: "7. Intellectual property",
    p: "The Samarthya name, interface, design language, and code are our property. You may not copy or reuse them without permission.",
  },
  {
    h: "8. Limitation of liability",
    p: "To the maximum extent permitted by law, Samarthya is not liable for decisions made based on information in the app, for admissions outcomes, or for any indirect or consequential damages.",
  },
  {
    h: "9. Termination",
    p: "You may delete your account at any time. We may suspend or terminate accounts that violate these terms.",
  },
  {
    h: "10. Changes",
    p: "We may update these terms from time to time. Continued use after changes constitutes acceptance. Material changes will be highlighted on this page.",
  },
  {
    h: "11. Contact",
    p: "Questions about these terms? Reach us at hello@samarthya.app.",
  },
];

export default function TermsPage() {
  return (
    <SitePage
      badge="Terms & Conditions"
      title="Terms of use"
      subtitle="Plain language, because legal terms shouldn't need a lawyer."
    >
      <div className="space-y-8">
        {SECTIONS.map((s) => (
          <div key={s.h}>
            <h2 className="text-xl font-bold mb-2">{s.h}</h2>
            <p className="text-muted-foreground leading-relaxed">{s.p}</p>
          </div>
        ))}
      </div>
    </SitePage>
  );
}
