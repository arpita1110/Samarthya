import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { checkRateLimit, getEndpointLimit } from "@/lib/rate-limit";
import { orchestratorOCR, MaintenanceError } from "@/lib/ai-orchestrator";
import { z } from "zod";

const MarkSheetSchema = z.object({
  studentName: z.string().optional(),
  tenthPct: z.number().min(0).max(100).optional(),
  twelfthPct: z.number().min(0).max(100).optional(),
  pcmPct: z.number().min(0).max(100).optional(),
  pcbPct: z.number().min(0).max(100).optional(),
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
      "ocr",
      getEndpointLimit("ocr")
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

    const formData = await request.formData();
    const image = formData.get("image");

    if (!image || !(image instanceof File)) {
      return NextResponse.json(
        { error: "No image file provided" },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await image.arrayBuffer());
    const base64Image = buffer.toString("base64");
    const mimeType = image.type || "image/jpeg";

    const extractedText = await orchestratorOCR(mimeType, base64Image);

    let parsed: unknown;
    const jsonMatch = extractedText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        parsed = JSON.parse(jsonMatch[0]);
      } catch {
        parsed = {};
      }
    } else {
      parsed = {};
    }

    const validated = MarkSheetSchema.safeParse(parsed);

    if (validated.success) {
      return NextResponse.json({ extracted: validated.data });
    }

    // Zod validation failed: the AI output was not a well-formed marksheet
    // object. Never pass unvalidated AI output to the frontend/DB — return a
    // clean empty result and ask the user to enter marks manually.
    console.error("OCR Zod validation failed for extracted:", extractedText.slice(0, 200));
    return NextResponse.json({
      extracted: {},
      warning: "Could not reliably read the marksheet. Please enter your marks manually.",
    });
  } catch (error) {
    if (error instanceof MaintenanceError) {
      return NextResponse.json(
        { error: error.message, maintenance: true },
        { status: 503 }
      );
    }
    console.error("OCR processing error:", error instanceof Error ? error.message : error);
    return NextResponse.json(
      { error: "Unable to process marksheet image. Please enter marks manually." },
      { status: 500 }
    );
  }
}
