"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import type { NetCostResult } from "@/lib/matching-engine";

interface CostCalculatorTableProps {
  // Kept in the contract so callers can pass it; the visual breakdown is
  // driven by netCost + collegeGross (the college name is displayed by the
  // parent card header).
  collegeName?: string;
  netCost: NetCostResult;
  collegeGross: number;
  // Scholarship titles the user explicitly applied on a previous page
  // (persisted via sessionStorage). When provided, ONLY these start applied;
  // otherwise every toggle defaults to UNAPPLIED.
  preSelectedTitles?: string[];
  // Fires whenever the applied set changes, with the currently applied
  // scholarship titles — lets parent pages persist explicit selections.
  onAppliedChange?: (titles: string[]) => void;
}

export function CostCalculatorTable({
  netCost,
  collegeGross,
  preSelectedTitles,
  onAppliedChange,
}: CostCalculatorTableProps) {
  // Interactive scholarship multi-select: users toggle which scholarships to
  // apply, and the gross/savings/net figures recalculate in real time. The
  // deterministic engine's figures are the starting point — toggling only
  // re-aggregates the same verified amounts client-side.
  const [enabled, setEnabled] = useState<Set<number>>(() => {
    const pre = new Set((preSelectedTitles ?? []).map((t) => t.toLowerCase()));
    const initial = new Set<number>();
    netCost.appliedScholarships.forEach((s, i) => {
      if (pre.has(s.title.toLowerCase())) initial.add(i);
    });
    return initial;
  });

  const applied = netCost.appliedScholarships.filter((_, i) => enabled.has(i));
  const totalSavings = applied.reduce((sum, s) => sum + s.amount, 0);
  const netOutOfPocket = Math.max(0, collegeGross - totalSavings);

  const toggle = (i: number) => {
    // Compute the next set from current state OUTSIDE the setState updater,
    // then notify the parent synchronously from the event handler. Calling
    // the parent's setState inside the updater would fire during React's
    // render phase ("Cannot update a component while rendering a different
    // component").
    const next = new Set(enabled);
    if (next.has(i)) {
      next.delete(i);
    } else {
      next.add(i);
    }
    setEnabled(next);
    if (onAppliedChange) {
      onAppliedChange(
        netCost.appliedScholarships
          .filter((_, idx) => next.has(idx))
          .map((s) => s.title)
      );
    }
  };

  const formatINR = (amount: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);

  const savingsPercent = collegeGross > 0 ? (totalSavings / collegeGross) * 100 : 0;
  const netPercent = 100 - savingsPercent;

  return (
    <div className="w-full">
      {/* Visual Bar Chart */}
      <div className="mb-8 pt-4">
        <div className="flex justify-between text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wider">
          <span>
            Gross Fee:{" "}
            <span className="font-mono font-bold text-foreground">{formatINR(collegeGross)}</span>
          </span>
        </div>
        <div className="h-6 w-full bg-secondary rounded-none overflow-hidden flex relative">
          <motion.div
            animate={{ width: `${netPercent}%` }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="h-full bg-primary"
          />
          <motion.div
            animate={{ width: `${savingsPercent}%` }}
            transition={{ duration: 0.5, ease: "easeOut", delay: 0.15 }}
            className="h-full bg-emerald-500"
          />
        </div>
        <div className="flex justify-between text-xs font-semibold mt-2">
          <span className="text-foreground">
            Net Cost: <span className="font-mono font-bold text-emerald-400">{formatINR(netOutOfPocket)}</span>
          </span>
          {totalSavings > 0 && (
            <span className="uppercase tracking-wider text-emerald-400">
              Savings: <span className="font-mono font-bold">{formatINR(totalSavings)}</span>
            </span>
          )}
        </div>
      </div>

      {/* Breakdown List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between p-4 rounded-none border border-border bg-background">
          <span className="text-sm text-muted-foreground font-medium">Annual Tuition (Gross)</span>
          <span className="font-mono font-bold text-foreground">
            {formatINR(collegeGross)}
          </span>
        </div>

        {netCost.appliedScholarships.length > 0 && (
          <div className="p-4 rounded-none border border-border bg-secondary/50 space-y-3">
            <p className="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-2">
              Scholarships — toggle to apply
            </p>
            {netCost.appliedScholarships.map((s, i) => {
              const isOn = enabled.has(i);
              return (
                <motion.div
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 + i * 0.08 }}
                  key={i}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <button
                    type="button"
                    onClick={() => toggle(i)}
                    aria-pressed={isOn}
                    className={`flex items-center gap-2 px-2 py-1 border font-mono text-xs transition-colors ${
                      isOn
                        ? "border-emerald-500/60 bg-emerald-500/10 text-emerald-400"
                        : "border-border bg-transparent text-muted-foreground hover:border-zinc-500 hover:text-zinc-300"
                    }`}
                  >
                    <span className="inline-flex w-4 h-4 items-center justify-center border border-current text-[10px] font-bold">
                      {isOn ? "✓" : ""}
                    </span>
                    {isOn ? "APPLIED" : "APPLY"}
                  </button>
                  <span className={`flex-1 font-medium ${isOn ? "text-foreground" : "text-muted-foreground"}`}>
                    {s.title}
                  </span>
                  <span className={`font-mono font-semibold ${isOn ? "text-emerald-400" : "text-muted-foreground"}`}>
                    -{formatINR(s.amount)}
                  </span>
                </motion.div>
              );
            })}
            <div className="pt-3 mt-3 border-t border-border flex justify-between text-sm font-bold">
              <span className="text-foreground">Total Applied Savings</span>
              <span className="font-mono font-bold text-emerald-400">-{formatINR(totalSavings)}</span>
            </div>
          </div>
        )}

        {netCost.appliedScholarships.length === 0 && (
          <div className="p-4 rounded-none border border-border border-dashed bg-secondary/30 flex justify-between text-sm text-muted-foreground italic">
            <span>No eligible scholarships found based on current profile</span>
            <span>-</span>
          </div>
        )}

        <div className="flex items-center justify-between p-5 rounded-none bg-primary text-primary-foreground premium-shadow">
          <span className="text-lg font-semibold">Net Out-of-Pocket Cost</span>
          <motion.span
            key={netOutOfPocket}
            initial={{ opacity: 0.4 }}
            animate={{ opacity: 1 }}
            className="text-2xl font-mono font-bold"
          >
            {formatINR(netOutOfPocket)}
          </motion.span>
        </div>
      </div>
    </div>
  );
}
