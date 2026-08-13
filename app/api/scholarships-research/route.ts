import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { researchScholarships } from "@/lib/research-fetch";
import { MaintenanceError } from "@/lib/ai-orchestrator";
import { checkRateLimit, getEndpointLimit } from "@/lib/rate-limit";

// Live scholarship research via Claude web_search. Shares the "research"
// rate-limit bucket with college research (both are web_search calls).
export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rateCheck = await checkRateLimit(
      user.id,
      "research",
      getEndpointLimit("research")
    );

    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: rateCheck.message },
        {
          status: 429,
          headers: { "Retry-After": String(Math.ceil(rateCheck.retryAfterMs / 1000)) },
        }
      );
    }

    const body = await request.json().catch(() => ({}));
    const requestedCategory =
      typeof body === "object" && body !== null && "category" in body
        ? String((body as { category: unknown }).category)
        : undefined;

    const { data: profileRow, error: profileError } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();

    if (profileError || !profileRow) {
      return NextResponse.json(
        { error: "Profile not found. Please complete your profile first." },
        { status: 400 }
      );
    }

    const academicSummary = [
      profileRow.twelfth_agg ? `12th ${Number(profileRow.twelfth_agg)}%` : null,
      profileRow.tenth_pct ? `10th ${Number(profileRow.tenth_pct)}%` : null,
    ].filter(Boolean).join(", ") || "Not provided";

    const results = await researchScholarships(
      {
        academicSummary,
        interests: [],
        hobbies: [],
        stateDomicile: profileRow.state_domicile || "",
        preferredCities: [],
        confirmedStream: (profileRow.confirmed_stream as string) ?? undefined,
        confirmedSpecialization: (profileRow.confirmed_specialization as string) ?? undefined,
        familyIncomeLpa: profileRow.family_income_lpa ? Number(profileRow.family_income_lpa) : undefined,
        category: requestedCategory || (profileRow.category as string) || undefined,
      },
      user.id
    );

    // Persist the live-researched scholarships to the per-user cache so the
    // colleges + compare pages compute net-cost against scholarships that
    // actually apply to this student (refreshed on each research run).
    if (results.scholarships.length > 0) {
      await supabase
        .from("profiles")
        .update({ scholarships_cache: results.scholarships })
        .eq("id", user.id);
    }

    return NextResponse.json(results);
  } catch (error) {
    if (error instanceof MaintenanceError) {
      return NextResponse.json(
        { error: error.message, maintenance: true },
        { status: 503 }
      );
    }
    console.error("Scholarship research error:", error instanceof Error ? error.message : error);
    return NextResponse.json(
      { error: "Scholarship research is temporarily unavailable. Please try again." },
      { status: 500 }
    );
  }
}
