import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { chatWithAssistant } from "@/lib/rag-pipeline";
import { MaintenanceError } from "@/lib/ai-orchestrator";
import { checkRateLimit, getEndpointLimit } from "@/lib/rate-limit";
import type { StudentProfile } from "@/lib/matching-engine";
import { z } from "zod";

const ChatRequestSchema = z.object({
  message: z.string().min(1).max(2000),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(4000),
      })
    )
    .max(20)
    .default([]),
  pageContext: z.string().max(200).optional(),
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

    const rateCheck = await checkRateLimit(
      user.id,
      "chat",
      getEndpointLimit("chat")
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

    const body = await request.json();
    const parsed = ChatRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { data: profileRow } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();

    if (!profileRow) {
      return NextResponse.json(
        { error: "Profile not found. Please complete your profile first." },
        { status: 400 }
      );
    }

    const studentProfile: StudentProfile = {
      studentId: profileRow.id,
      academicMarks: {
        tenthPercentage: Number(profileRow.tenth_pct),
        twelfthAggregate: Number(profileRow.twelfth_agg),
        pcmPercentage: profileRow.pcm_pct ? Number(profileRow.pcm_pct) : undefined,
        pcbPercentage: profileRow.pcb_pct ? Number(profileRow.pcb_pct) : undefined,
      },
      qualitativeInterests: profileRow.qualitative_interests || [],
      hobbies: profileRow.hobbies || [],
      category: profileRow.category || "General",
      gender: profileRow.gender === "male" || profileRow.gender === "female"
        ? profileRow.gender
        : "other",
      annualFamilyIncomeLpa: Number(profileRow.family_income_lpa),
      stateDomicile: profileRow.state_domicile,
      preferredDistricts: profileRow.preferred_districts || [],
      passingYear: profileRow.passing_year ?? undefined,
      currentLocation: profileRow.current_location ?? undefined,
      preferredEducationCity: profileRow.preferred_education_city ?? undefined,
      questionnaireVector: profileRow.questionnaire_vector ?? undefined,
      confirmedStream: (profileRow.confirmed_stream as string) ?? undefined,
      confirmedSpecialization: (profileRow.confirmed_specialization as string) ?? undefined,
      entranceExams: Array.isArray(profileRow.entrance_exams)
        ? (profileRow.entrance_exams as { exam: string; percentile?: number; score?: number; rank?: number; stateCet?: string }[])
        : [],
    };

    const response = await chatWithAssistant(
      studentProfile,
      parsed.data.message,
      parsed.data.history,
      parsed.data.pageContext
    );

    return NextResponse.json({ response });
  } catch (error) {
    if (error instanceof MaintenanceError) {
      return NextResponse.json(
        { error: error.message, maintenance: true },
        { status: 503 }
      );
    }
    console.error("Chat error:", error instanceof Error ? error.message : error);
    return NextResponse.json(
      { error: "Unable to respond right now. Please try again." },
      { status: 500 }
    );
  }
}
