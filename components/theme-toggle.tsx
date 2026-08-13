"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Sun, Moon } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

// Reports "mounted" without a setState-in-effect: the server snapshot is
// false (avoids hydration mismatch), the client snapshot flips to true via
// the subscription callback after mount.
function subscribeMounted(callback: () => void) {
  callback();
  return () => {};
}

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    subscribeMounted,
    () => true,
    () => false
  );

  if (!mounted) {
    return (
      <div
        className={cn(
          "h-9 w-16 rounded-none border border-zinc-200 dark:border-white/10 bg-zinc-100 dark:bg-white/5",
          className
        )}
      />
    );
  }

  const isDark = theme === "dark";

  return (
    <button
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className={cn(
        "relative h-9 w-16 rounded-none border transition-colors",
        "border-zinc-200 bg-zinc-100 dark:border-white/10 dark:bg-white/5",
        className
      )}
    >
      <motion.div
        className="absolute top-1 flex h-7 w-7 items-center justify-center bg-zinc-900 text-white shadow dark:bg-zinc-100 dark:text-zinc-900"
        animate={{ x: isDark ? 32 : 4 }}
        transition={{ type: "spring", stiffness: 400, damping: 25 }}
      >
        {isDark ? <Moon size={14} /> : <Sun size={14} />}
      </motion.div>
    </button>
  );
}
