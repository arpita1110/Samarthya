import { SitePage } from "@/components/site-page";

export const metadata = { title: "Privacy Policy — Samarthya" };

const SECTIONS = [
  {
    h: "1. What we collect",
    p: "We collect what you choose to provide: your Google account identity (name, email), academic details (marks, entrance-exam scores), family income, category, domicile, interests, and questionnaire answers. We also collect usage data such as pages visited and searches performed.",
  },
  {
    h: "2. How we use it",
    p: "Your data powers the matching engine: college recommendations, scholarship eligibility, net-cost calculations, and stream guidance. It is never used for advertising, never sold, and never shared with colleges, brokers, or third parties.",
  },
  {
    h: "3. AI processing",
    p: "Some features use our AI engine — a dual-provider system — to analyze marksheet photos, research the live web, generate questionnaire follow-ups, and answer assistant questions. Data sent to the engine is processed transiently and is not used to train models. Web research may include your state, stream, and exam details in search queries; personally identifying details like your name and email are never sent.",
  },
  {
    h: "4. Data storage",
    p: "Profile and research data is stored in Supabase (PostgreSQL) with row-level security — you can only see your own rows. Auth sessions use httpOnly cookies. Research results are cached locally in your browser's sessionStorage and clear when the tab closes.",
  },
  {
    h: "5. Data retention",
    p: "We keep your data for as long as your account exists. You can delete your account and all associated data at any time from Settings.",
  },
  {
    h: "6. Security",
    p: "Sessions are encrypted in transit (TLS) and stored as httpOnly cookies. Database access is restricted by row-level security policies, and admin access is limited to designated Samarthya team members.",
  },
  {
    h: "7. Children",
    p: "Samarthya serves students who are typically 17–19. If you are under 18, please use the product with a parent or guardian's awareness. We never knowingly market to children under 13.",
  },
  {
    h: "8. Your rights",
    p: "You may access, correct, export, or delete your data at any time through Settings or by contacting hello@samarthya.app. We comply with the applicable data-protection laws of India (DPDP Act) and applicable international regulations.",
  },
  {
    h: "9. Changes",
    p: "We'll post any material changes to this policy on this page and update the effective date. Continued use after changes means you accept them.",
  },
];

export default function PrivacyPage() {
  return (
    <SitePage
      badge="Privacy Policy"
      title="Your data stays yours"
      subtitle="Last updated: August 2026"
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
