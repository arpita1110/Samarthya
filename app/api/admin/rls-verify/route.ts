import { NextResponse } from "next/server";
import { createServerSupabase, createServiceSupabase } from "@/lib/supabase/server";

export async function POST() {
  try {
    // Server-side admin gate: mirror the admin/layout.tsx check so the
    // endpoint itself is not callable by an unauthenticated visitor. The
    // page-level guard alone is insufficient — the route uses the
    // service-role key and must defend itself.
    const authSupabase = await createServerSupabase();
    const {
      data: { user },
    } = await authSupabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: profile } = await authSupabase
      .from("profiles")
      .select("is_admin")
      .eq("id", user.id)
      .single();

    if (!profile?.is_admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const supabase = await createServiceSupabase();

    const tables = ["profiles", "colleges", "scholarships"] as const;
    const result: Record<string, boolean> = {};

    for (const table of tables) {
      // check_rls(table_name) reads pg_class.relrowsecurity directly — reliable,
      // no string-matching heuristics. Returns null if the table doesn't exist.
      const { data, error } = await supabase.rpc("check_rls", {
        table_name: table,
      });

      if (error) {
        console.error(`RLS check failed for ${table}:`, error.message);
        result[table] = false;
      } else {
        result[table] = data === true;
      }
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error(
      "RLS verification error:",
      error instanceof Error ? error.message : error
    );
    return NextResponse.json(
      { error: "RLS verification not available on this Supabase instance" },
      { status: 500 }
    );
  }
}
