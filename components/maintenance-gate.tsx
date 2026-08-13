"use client";

// Global maintenance gate for the dashboard. Checks the orchestrator's AI
// status once; if both providers are disabled, replaces the page content with
// the terminal System Maintenance card. Static/landing routes are unaffected.

import { useEffect, useState } from "react";
import { MaintenanceCard } from "@/components/maintenance-card";

export function MaintenanceGate({ children }: { children: React.ReactNode }) {
  const [maintenance, setMaintenance] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/ai-status")
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled && d.maintenance) setMaintenance(true);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  if (maintenance) {
    return (
      <div className="py-16">
        <MaintenanceCard />
      </div>
    );
  }

  return <>{children}</>;
}
