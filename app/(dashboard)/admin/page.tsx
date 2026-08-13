"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ErrorBoundary } from "@/components/error-boundary";
import { WorklistView } from "@/components/admin-worklist";
import {
  Loader2,
  Users,
  Building2,
  Gift,
  AlertTriangle,
  RefreshCw,
  CheckCircle2,
  Database,
} from "lucide-react";

export default function AdminPage() {
  return (
    <ErrorBoundary>
      <AdminContent />
    </ErrorBoundary>
  );
}

function AdminContent() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalColleges: 0,
    totalScholarships: 0,
    profilesWithoutMarks: 0,
    orphanScholarships: 0,
  });
  const [rlsStatus, setRlsStatus] = useState<{
    profiles: boolean | null;
    colleges: boolean | null;
    scholarships: boolean | null;
  }>({ profiles: null, colleges: null, scholarships: null });
  const [verifyingRls, setVerifyingRls] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [
        { count: userCount },
        { count: collegeCount },
        { count: scholarshipCount },
        { count: profilesNoMarks },
      ] = await Promise.all([
        supabase.from("profiles").select("*", { count: "exact", head: true }),
        supabase.from("colleges").select("*", { count: "exact", head: true }),
        supabase.from("scholarships").select("*", { count: "exact", head: true }),
        supabase
          .from("profiles")
          .select("*", { count: "exact", head: true })
          .or("tenth_pct.eq.0,twelfth_agg.eq.0"),
      ]);
      if (cancelled) return;
      setStats({
        totalUsers: userCount ?? 0,
        totalColleges: collegeCount ?? 0,
        totalScholarships: scholarshipCount ?? 0,
        profilesWithoutMarks: profilesNoMarks ?? 0,
        orphanScholarships: 0,
      });
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [supabase]);

  async function verifyRls() {
    setVerifyingRls(true);
    setRlsStatus({ profiles: null, colleges: null, scholarships: null });

    try {
      // Switch to service role to check RLS
      const res = await fetch("/api/admin/rls-verify", { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        setRlsStatus(data);
      }
    } catch {
      // Can't verify — show unknown
    } finally {
      setVerifyingRls(false);
    }
  }

  async function exportColleges() {
    const { data } = await supabase.from("colleges").select("*").order("name");
    if (!data) return;

    const csv = [
      "name,state,district,course_code,annual_tuition,historical_cutoff_pct",
      ...data.map(
        (c: { name: string; state: string; district: string; course_code: string; annual_tuition: number; historical_cutoff_pct: number }) =>
          `"${c.name}","${c.state}","${c.district}","${c.course_code}",${c.annual_tuition},${c.historical_cutoff_pct}`
      ),
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `samarthya-colleges-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function exportScholarships() {
    const { data } = await supabase.from("scholarships").select("*").order("title");
    if (!data) return;

    const csv = [
      "title,min_twelfth_pct,max_income_lpa,eligible_categories,eligible_states,annual_amount",
      ...data.map(
        (s: { title: string; min_twelfth_pct: number; max_income_lpa: number | null; eligible_categories: string[] | null; eligible_states: string[] | null; annual_amount: number }) =>
          `"${s.title}",${s.min_twelfth_pct},${s.max_income_lpa ?? ""},"${(s.eligible_categories ?? []).join("|")}","${(s.eligible_states ?? []).join("|")}",${s.annual_amount}`
      ),
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `samarthya-scholarships-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-8 w-8 animate-spin text-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Admin Panel</h1>
        <p className="text-muted-foreground mt-1">
          Manage data, verify security, and oversee platform activity.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Users className="h-5 w-5 text-foreground" />
              <div>
                <p className="text-2xl font-bold">{stats.totalUsers}</p>
                <p className="text-xs text-muted-foreground">Registered Users</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Building2 className="h-5 w-5 text-blue-500" />
              <div>
                <p className="text-2xl font-bold">{stats.totalColleges}</p>
                <p className="text-xs text-muted-foreground">Colleges Indexed</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Gift className="h-5 w-5 text-green-500" />
              <div>
                <p className="text-2xl font-bold">{stats.totalScholarships}</p>
                <p className="text-xs text-muted-foreground">Scholarships Listed</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              <div>
                <p className="text-2xl font-bold">{stats.profilesWithoutMarks}</p>
                <p className="text-xs text-muted-foreground">Incomplete Profiles</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="worklist" className="w-full">
        <TabsList>
          <TabsTrigger value="worklist">Curation Worklist</TabsTrigger>
          <TabsTrigger value="rls">RLS Verification</TabsTrigger>
          <TabsTrigger value="data">Data Management</TabsTrigger>
          <TabsTrigger value="actions">Bulk Actions</TabsTrigger>
        </TabsList>

        <TabsContent value="worklist" className="space-y-4">
          <WorklistView />
        </TabsContent>

        <TabsContent value="rls" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Database className="h-5 w-5" />
                Row-Level Security Status
              </CardTitle>
              <CardDescription>
                Verify that RLS is enabled on all tables. Run this check against the live database.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[
                  { key: "profiles", label: "Profiles (User-scoped)" },
                  { key: "colleges", label: "Colleges (Public read, Admin write)" },
                  { key: "scholarships", label: "Scholarships (Public read, Admin write)" },
                ].map(({ key, label }) => (
                  <div key={key} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                    <span className="text-sm text-foreground">{label}</span>
                    <span className="flex items-center gap-2">
                      {rlsStatus[key as keyof typeof rlsStatus] === undefined || rlsStatus[key as keyof typeof rlsStatus] === null ? (
                        <span className="text-xs text-muted-foreground">Not verified</span>
                      ) : rlsStatus[key as keyof typeof rlsStatus] ? (
                        <span className="flex items-center gap-1 text-xs text-green-700">
                          <CheckCircle2 className="h-3 w-3" />
                          Enabled
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-xs text-red-600">
                          <AlertTriangle className="h-3 w-3" />
                          Disabled
                        </span>
                      )}
                    </span>
                  </div>
                ))}

                <Button
                  variant="outline"
                  size="sm"
                  onClick={verifyRls}
                  disabled={verifyingRls}
                  className="mt-4"
                >
                  <RefreshCw className={`h-4 w-4 mr-2 ${verifyingRls ? "animate-spin" : ""}`} />
                  {verifyingRls ? "Verifying..." : "Run RLS Verification"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="data" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Database Overview</CardTitle>
              <CardDescription>
                Current state of your live data. Add or update entries via the Supabase dashboard or SQL editor.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="p-4 rounded-none bg-secondary/60">
                  <h4 className="font-medium text-sm text-foreground">Colleges ({stats.totalColleges})</h4>
                  <p className="text-xs text-muted-foreground mt-1">
                    Schema: <code className="text-xs bg-secondary px-1 rounded">public.colleges</code> — name, state, district, course_code, annual_tuition, historical_cutoff_pct
                  </p>
                </div>
                <div className="p-4 rounded-none bg-secondary/60">
                  <h4 className="font-medium text-sm text-foreground">Scholarships ({stats.totalScholarships})</h4>
                  <p className="text-xs text-muted-foreground mt-1">
                    Schema: <code className="text-xs bg-secondary px-1 rounded">public.scholarships</code> — title, min_twelfth_pct, max_income_lpa, eligible_categories, eligible_states, annual_amount
                  </p>
                </div>
                <div className="p-4 rounded-none bg-secondary/60">
                  <h4 className="font-medium text-sm text-foreground">Profiles ({stats.totalUsers})</h4>
                  <p className="text-xs text-muted-foreground mt-1">
                    Schema: <code className="text-xs bg-secondary px-1 rounded">public.profiles</code> — linked to auth.users via UUID, user-scoped RLS
                  </p>
                  {stats.profilesWithoutMarks > 0 && (
                    <p className="text-xs text-amber-600 mt-2">
                      {stats.profilesWithoutMarks} profile(s) have incomplete mark data.
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="actions" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Bulk Operations</CardTitle>
              <CardDescription>
                Export data for backup, audit, or import into another system.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button variant="outline" onClick={exportColleges}>
                Export Colleges (CSV)
              </Button>
              <Button variant="outline" onClick={exportScholarships} className="ml-3">
                Export Scholarships (CSV)
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Migration Status</CardTitle>
              <CardDescription>
                Run the migrations in <code className="text-xs bg-secondary px-1 rounded">supabase/migrations/</code> against your Supabase project.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-none bg-green-500" />
                  <span className="text-foreground">001_initial_schema.sql — Core tables, RLS, seed data</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
