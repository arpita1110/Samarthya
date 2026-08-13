"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ErrorBoundary } from "@/components/error-boundary";
import { Loader2, LogOut, User, MapPin, Building2, ArrowRight, Trash2, AlertTriangle } from "lucide-react";
import { motion } from "framer-motion";
import Link from "next/link";

export default function SettingsPage() {
  return (
    <ErrorBoundary>
      <SettingsContent />
    </ErrorBoundary>
  );
}

function SettingsContent() {
  const router = useRouter();
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [preferredEducationCity, setPreferredEducationCity] = useState("");
  const [currentLocation, setCurrentLocation] = useState("");
  // Account deletion state — two-step confirm (type the email) to prevent
  // accidental irreversible deletion.
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [confirmText, setConfirmText] = useState("");

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }
      setEmail(user.email ?? "");
      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name, preferred_education_city, current_location")
        .eq("id", user.id)
        .single();
      if (profile) {
        setName(profile.full_name || "");
        setPreferredEducationCity(profile.preferred_education_city || "");
        setCurrentLocation(profile.current_location || "");
      }
      setLoading(false);
    }
    load();
  }, [supabase]);

  async function handleSavePreferences() {
    setSaving(true);
    setError(null);
    setSaved(false);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setError("You must be signed in.");
      setSaving(false);
      return;
    }
    const { error: upsertError } = await supabase
      .from("profiles")
      .upsert({
        id: user.id,
        preferred_education_city: preferredEducationCity || null,
        current_location: currentLocation || null,
      });
    if (upsertError) {
      setError("Could not save preferences. Please try again.");
      setSaving(false);
      return;
    }
    setSaved(true);
    setSaving(false);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/login");
  }

  async function handleDeleteAccount() {
    if (confirmText.trim() !== email) {
      setDeleteError("Type your email exactly to confirm deletion.");
      return;
    }
    setDeleting(true);
    setDeleteError(null);
    try {
      const res = await fetch("/api/account/delete", { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setDeleteError(data.error || "Could not delete your account. Please try again.");
        setDeleting(false);
        return;
      }
      // Auth row + profile are gone; clear the local session and leave.
      await supabase.auth.signOut();
      router.push("/");
    } catch {
      setDeleteError("Could not delete your account. Please try again.");
      setDeleting(false);
    }
  }

  const canDelete = confirmText.trim() === email && email.length > 0;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="text-sm font-medium text-muted-foreground uppercase tracking-widest">
          Loading settings...
        </p>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-3xl space-y-8 pb-12"
    >
      <div>
        <h1 className="text-3xl font-sans font-bold text-foreground tracking-tight">Settings & Preferences</h1>
        <p className="text-lg text-muted-foreground mt-2 font-light">
          Manage your account and how Samarthya works for you.
        </p>
      </div>

      {/* Account */}
      <div className="sl-card p-6 md:p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-none bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
            <User size={18} />
          </div>
          <h2 className="text-xl font-sans font-semibold text-foreground">Account</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">Name</p>
            <p className="text-foreground font-medium">{name || "Not set"}</p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">Email</p>
            <p className="text-foreground font-medium break-all">{email}</p>
          </div>
        </div>
        <Link
          href="/profile"
          className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
        >
          Edit full profile <ArrowRight size={16} />
        </Link>
      </div>

      {/* Preferences */}
      <div className="sl-card p-6 md:p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-none bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
            <MapPin size={18} />
          </div>
          <h2 className="text-xl font-sans font-semibold text-foreground">Preferences</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-muted-foreground mb-1 block flex items-center gap-1">
              <Building2 size={14} /> Preferred Education City
            </label>
            <input
              className="sl-input w-full px-4 py-3"
              value={preferredEducationCity}
              onChange={(e) => setPreferredEducationCity(e.target.value)}
              placeholder="e.g. Bangalore"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-muted-foreground mb-1 block">Current City/District</label>
            <input
              className="sl-input w-full px-4 py-3"
              value={currentLocation}
              onChange={(e) => setCurrentLocation(e.target.value)}
              placeholder="e.g. Mysore"
            />
          </div>
        </div>

        {error && <p className="text-sm text-destructive mt-4">{error}</p>}
        {saved && <p className="text-sm text-green-500 mt-4">Preferences saved.</p>}

        <div className="flex justify-end mt-6">
          <button
            onClick={handleSavePreferences}
            disabled={saving}
            className="sl-btn-primary flex items-center gap-2 px-6 py-3 text-sm"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Save Preferences
          </button>
        </div>
      </div>

      {/* Danger zone */}
      <div className="sl-card p-6 md:p-8 border border-destructive/20">
        <h2 className="text-xl font-sans font-semibold text-foreground mb-2">Sign out</h2>
        <p className="text-sm text-muted-foreground mb-4">
          You can sign back in any time with your Google account.
        </p>
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 px-5 py-2.5 rounded-none border border-destructive/30 text-destructive hover:bg-destructive/10 text-sm font-medium transition-colors"
        >
          <LogOut size={16} />
          Sign Out
        </button>
      </div>

      {/* Delete account */}
      <div className="sl-card p-6 md:p-8 border border-destructive/40">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-none bg-destructive/10 border border-destructive/30 flex items-center justify-center text-destructive">
            <Trash2 size={18} />
          </div>
          <h2 className="text-xl font-sans font-semibold text-destructive">Delete account</h2>
        </div>
        <p className="text-sm text-muted-foreground mb-4 leading-relaxed">
          This permanently deletes your account, profile, marks, shortlists, and all
          associated data. This action cannot be undone.
        </p>
        <div className="space-y-2 mb-4">
          <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block">
            Type <span className="font-mono text-destructive">{email}</span> to confirm
          </label>
          <input
            className="sl-input w-full"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder="Your email address"
            disabled={deleting}
          />
        </div>
        {deleteError && (
          <p className="flex items-center gap-2 text-sm text-destructive mb-4">
            <AlertTriangle size={14} /> {deleteError}
          </p>
        )}
        <button
          onClick={handleDeleteAccount}
          disabled={deleting || !canDelete}
          className="flex items-center gap-2 px-5 py-2.5 rounded-none border border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive/20 text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {deleting ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
          {deleting ? "Deleting…" : "Permanently delete my account"}
        </button>
      </div>
    </motion.div>
  );
}
