"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  GraduationCap,
  Compass,
  Building2,
  Gift,
  Shield,
  LogOut,
  User,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { FloatingAssistant } from "@/components/floating-assistant";
import { MaintenanceGate } from "@/components/maintenance-gate";
import { CornerAccents, PulsingDot, ScanLine } from "@/components/sl-motifs";
import { motion, AnimatePresence } from "framer-motion";

const navItems = [
  { href: "/profile", label: "Profile", icon: User },
  { href: "/guidance", label: "Guidance", icon: Compass },
  { href: "/colleges", label: "Colleges", icon: Building2 },
  { href: "/scholarships", label: "Scholarships", icon: Gift },
  { href: "/admin", label: "Admin", icon: Shield },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();
  const [profileName, setProfileName] = useState<string>("");

  useEffect(() => {
    async function loadName() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", user.id)
        .single();
      if (data?.full_name) setProfileName(data.full_name);
    }
    loadName();
  }, [supabase, pathname]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar - hidden on mobile, visible on desktop */}
      <aside className="hidden lg:flex lg:w-72 lg:flex-col lg:fixed lg:inset-y-0 z-40">
        <div className="relative flex flex-col flex-grow bg-background border-r border-border pt-8 pb-6 overflow-y-auto">
          <ScanLine duration={6} />
          <div className="flex items-center flex-shrink-0 px-8 mb-10">
            <Link href="/profile" className="flex items-center gap-3">
              <div className="relative w-10 h-10 bg-secondary text-foreground rounded-none flex items-center justify-center border border-border">
                <CornerAccents size="xs" inset={4} tone="faint" />
                <GraduationCap className="h-6 w-6" strokeWidth={2} />
              </div>
              <div>
                <span className="text-xl font-sans font-bold tracking-tight">Samarthya</span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <PulsingDot live />
                  <span className="text-[9px] font-mono uppercase tracking-widest text-muted-foreground">
                    System Online
                  </span>
                </div>
              </div>
            </Link>
          </div>

          <nav className="flex-1 flex flex-col px-4 space-y-1">
            <div className="px-4 mb-3 text-[11px] font-mono font-semibold text-muted-foreground uppercase tracking-widest">
              Menu
            </div>
            {navItems.map((item) => {
              const isActive = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative flex items-center gap-4 px-4 py-3 rounded-none text-sm font-medium transition-colors group",
                    isActive
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {isActive && (
                    <motion.div
                      layoutId="sidebar-active"
                      className="absolute inset-0 bg-zinc-800/80 border-l-2 border-l-emerald-500 z-0"
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    />
                  )}
                  <span className={cn(
                    "relative z-10 flex items-center gap-4 font-medium",
                    isActive ? "text-zinc-100" : ""
                  )}>
                    <item.icon className={cn("h-5 w-5", isActive ? "text-zinc-100" : "text-muted-foreground group-hover:text-foreground transition-colors")} />
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </nav>

          <div className="px-6 mt-auto">
            <Link href="/settings" className="block mb-2">
              <div className="flex items-center gap-3 p-4 rounded-none bg-secondary border border-border transition-colors hover:border-muted-foreground/40">
                <Avatar className="h-10 w-10 border border-border">
                  <AvatarFallback className="bg-card text-foreground font-medium">
                    {profileName ? profileName.charAt(0).toUpperCase() : "U"}
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col min-w-0">
                  <span className="text-sm font-semibold text-foreground truncate">
                    {profileName || "Student"}
                  </span>
                  <span className="text-xs text-muted-foreground truncate">Settings &amp; Preferences</span>
                </div>
              </div>
            </Link>

            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 p-3 text-sm font-medium text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-none transition-colors"
            >
              <LogOut size={16} />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile top bar & bottom nav */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-40 bg-background/80 backdrop-blur-md border-b border-border px-4 py-3 flex items-center justify-between">
        <Link href="/profile" className="flex items-center gap-2">
          <div className="w-8 h-8 bg-secondary text-foreground rounded-none flex items-center justify-center border border-border">
            <GraduationCap className="h-5 w-5" strokeWidth={2} />
          </div>
          <span className="text-xl font-sans font-bold tracking-tight">Samarthya</span>
        </Link>
      </div>

      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-background/80 backdrop-blur-md border-t border-border px-2 py-2">
        <div className="flex justify-around items-end">
          {navItems.slice(0, 5).map((item) => {
            const isActive = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className="relative flex flex-col items-center justify-center w-16 h-12"
              >
                {isActive && (
                  <motion.div
                    layoutId="mobile-nav-active"
                    className="absolute -top-3 w-10 h-1 bg-foreground rounded-none"
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  />
                )}
                <item.icon
                  className={cn("h-5 w-5 mb-1 transition-colors", isActive ? "text-foreground" : "text-muted-foreground")}
                  strokeWidth={isActive ? 2.5 : 2}
                />
                <span className={cn(
                  "text-[10px] font-medium transition-colors",
                  isActive ? "text-foreground" : "text-muted-foreground"
                )}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Main content */}
      <main className="flex-1 lg:pl-72 pt-16 lg:pt-0 pb-20 lg:pb-0 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-8 lg:py-12">
          <AnimatePresence mode="wait">
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
            >
              <MaintenanceGate>{children}</MaintenanceGate>
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      <FloatingAssistant />
    </div>
  );
}
