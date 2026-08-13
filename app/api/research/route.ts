import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { researchColleges, toCollegeCourse } from "@/lib/research-fetch";
import { MaintenanceError } from "@/lib/ai-orchestrator";
import { checkRateLimit, getEndpointLimit } from "@/lib/rate-limit";
import { z } from "zod";

const ResearchRequestSchema = z.object({
  query: z.string().min(3).max(500),
  userId: z.string().uuid(),
});

export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = ResearchRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request", details: parsed.error.issues },
        { status: 400 }
      );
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

    // Load the full profile server-side so research is profile-aware (marks,
    // interests, location, confirmed stream/specialization) — the college
    // search must use the entire built profile, not just the typed query.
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

    const interests: string[] = Array.isArray(profileRow.qualitative_interests)
      ? profileRow.qualitative_interests
      : [];
    const hobbies: string[] = Array.isArray(profileRow.hobbies)
      ? profileRow.hobbies
      : [];
    const preferredCities: string[] = Array.isArray(profileRow.preferred_districts)
      ? profileRow.preferred_districts
      : [];

    const academicSummary = [
      profileRow.twelfth_agg ? `12th ${Number(profileRow.twelfth_agg)}%` : null,
      profileRow.tenth_pct ? `10th ${Number(profileRow.tenth_pct)}%` : null,
      profileRow.pcm_pct ? `PCM ${Number(profileRow.pcm_pct)}%` : null,
      profileRow.pcb_pct ? `PCB ${Number(profileRow.pcb_pct)}%` : null,
    ].filter(Boolean).join(", ") || "Not provided";

    const results = await researchColleges(
      {
        academicSummary,
        interests,
        hobbies,
        stateDomicile: profileRow.state_domicile || "",
        preferredCities,
        confirmedStream: (profileRow.confirmed_stream as string) ?? undefined,
        confirmedSpecialization: (profileRow.confirmed_specialization as string) ?? undefined,
        familyIncomeLpa: profileRow.family_income_lpa ? Number(profileRow.family_income_lpa) : undefined,
        category: profileRow.category || undefined,
        gender: profileRow.gender === "male" || profileRow.gender === "female"
          ? profileRow.gender
          : undefined,
        entranceExams: Array.isArray(profileRow.entrance_exams)
          ? (profileRow.entrance_exams as { exam: string; rank?: number; percentile?: number; stateCet?: string }[])
          : undefined,
      },
      parsed.data.query,
      user.id
    );

    // Map lenient research results into the strict engine types so the matching
    // route's CollegeCourseSchema validation passes downstream.
    const colleges = results.colleges.map(toCollegeCourse);

    return NextResponse.json({
      ...results,
      colleges,
    });
  } catch (error) {
    if (error instanceof MaintenanceError) {
      return NextResponse.json(
        { error: error.message, maintenance: true },
        { status: 503 }
      );
    }
    console.error("Research error:", error instanceof Error ? error.message : error);
    return NextResponse.json(
      { error: "Research service is temporarily unavailable. Please try again." },
      { status: 500 }
    );
  }
}
