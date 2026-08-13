"use client";

import { Mail, MessageCircle, Clock, ExternalLink } from "lucide-react";
import { SitePage } from "@/components/site-page";

const CHANNELS = [
  {
    icon: Mail,
    title: "Email",
    value: "hello@samarthya.app",
    note: "For general questions, partnerships, and press.",
    href: "mailto:hello@samarthya.app",
  },
  {
    icon: MessageCircle,
    title: "In-app assistant",
    value: "Ask the Samarthya assistant",
    note: "The fastest way to get product questions answered — page-aware and profile-aware.",
    href: "/login",
  },
  {
    icon: Clock,
    title: "Response time",
    value: "Within 48 hours",
    note: "We're a small team — we read everything, even if we can't always reply instantly.",
  },
];

export default function ContactPage() {
  return (
    <SitePage
      badge="Contact"
      title="Talk to us"
      subtitle="Questions, feedback, or a bug you've spotted — we want to hear it."
    >
      <div className="space-y-6">
        {CHANNELS.map((c) => (
          <a
            key={c.title}
            href={c.href}
            className="flex items-start gap-5 p-6 bg-secondary border border-border hover:border-muted-foreground/40 transition-colors group"
          >
            <c.icon size={22} className="shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-bold">{c.title}</p>
              <p className="text-foreground font-medium">{c.value}</p>
              <p className="text-sm text-muted-foreground mt-1">{c.note}</p>
            </div>
            <ExternalLink size={16} className="text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
          </a>
        ))}
        <p className="text-sm text-muted-foreground pt-4 leading-relaxed">
          If you&apos;re reporting a bug, tell us what page you were on, what you expected, and
          what happened. Screenshots help enormously.
        </p>
      </div>
    </SitePage>
  );
}
