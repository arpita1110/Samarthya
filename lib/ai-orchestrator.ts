import { z } from "zod";
import { env } from "./env";
import { claudeChat, claudeJSON } from "./claude-client";
import { geminiChat, generateGeminiJSON, extractMarksheetWithGemini, researchWithGemini } from "./gemini-client";

/**
 * Dual-AI orchestrator.
 *
 * All AI-touching API routes call through here. Behavior is driven by the
 * CLAUDE / GEMINI env flags:
 *   0/0 -> MaintenanceError (static/landing pages stay up; AI features down).
 *   1/0 -> Claude only (claude-sonnet-5).
 *   0/1 -> Gemini only.
 *   1/1 -> parallel + auto-failover:
 *          - OCR / questionnaire / chat: primary Gemini 3.6 Flash -> fallback Claude.
 *          - Stream guidance: primary Gemini 3.1 Pro -> fallback Claude.
 *          - Live web research: round-robin between Gemini 3.1 Pro (Google
 *            Search grounding) and Claude (Anthropic web_search), failing over
 *            to the other flagship on failure.
 */

export class MaintenanceError extends Error {
  constructor(message = "AI services are under maintenance") {
    super(message);
    this.name = "MaintenanceError";
  }
}

function claudeEnabled(): boolean {
  return env.CLAUDE === "1" && !!process.env.ANTHROPIC_API_KEY;
}

function geminiEnabled(): boolean {
  return env.GEMINI === "1" && !!process.env.GEMINI_API_KEY;
}

function assertProviders() {
  if (!claudeEnabled() && !geminiEnabled()) {
    throw new MaintenanceError();
  }
}

/** Round-robin counter for live research in dual mode. */
let researchToggle = false;

function nextResearchPrimary(): "gemini" | "claude" {
  researchToggle = !researchToggle;
  return researchToggle ? "gemini" : "claude";
}

/* ------------------------------------------------------------------ */
/* Gemini-side prompt adapters.                                        */
/*                                                                     */
/* The shared prompts (research-fetch, rag-pipeline, matching route)   */
/* are written for Claude and MUST stay untouched. Before dispatching   */
/* to Gemini we adapt at runtime:                                      */
/*  - strip Claude-style output-format instructions (markdown fences,  */
/*    "no prose", "inline citations") — Gemini's native                */
/*    responseMimeType guarantees raw JSON;                            */
/*  - strip "use the web_search tool" instructions — Google Search      */
/*    Grounding triggers automatically on factual queries;             */
/*  - re-state the factual target directly.                            */
/* Claude dispatch always receives the ORIGINAL strings unchanged.     */
/* ------------------------------------------------------------------ */

function adaptForGemini(text: string): string {
  const adapted = text
    .replace(/Use web_search to find/gi, "Find")
    .split("\n")
    .filter((line) => {
      const lower = line.trim().toLowerCase();
      if (lower.includes("web_search tool")) return false;
      if (lower.includes("web search tool")) return false;
      if (lower.includes("markdown")) return false;
      if (lower.includes("```")) return false;
      if (lower.startsWith("output format")) return false;
      if (lower.includes("no prose before or after")) return false;
      if (lower.includes("inline citations")) return false;
      if (lower.includes("code block")) return false;
      return true;
    })
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return adapted;
}

/* ------------------------------------------------------------------ */
/* Plain chat (questionnaire generation, assistant)                    */
/* ------------------------------------------------------------------ */

export async function orchestratorChat(
  systemPrompt: string,
  userMessage: string,
  options?: { maxTokens?: number }
): Promise<string> {
  assertProviders();

  const dual = claudeEnabled() && geminiEnabled();
  if (dual) {
    try {
      return await geminiChat(adaptForGemini(systemPrompt), userMessage, {
        model: "gemini-3.6-flash",
        maxTokens: options?.maxTokens ?? 4096,
      });
    } catch (error) {
      console.warn("Gemini primary failed, falling back to Claude:", error);
      return claudeChat(systemPrompt, userMessage, {
        maxTokens: options?.maxTokens ?? 4096,
      });
    }
  }

  if (claudeEnabled()) {
    return claudeChat(systemPrompt, userMessage, {
      maxTokens: options?.maxTokens ?? 4096,
    });
  }

  return geminiChat(adaptForGemini(systemPrompt), userMessage, {
    model: "gemini-3.6-flash",
    maxTokens: options?.maxTokens ?? 4096,
  });
}

/* ------------------------------------------------------------------ */
/* Structured JSON (stream guidance)                                   */
/* ------------------------------------------------------------------ */

export async function orchestratorJSON<T>(
  systemPrompt: string,
  userMessage: string,
  outputSchema: z.ZodSchema<T>,
  options?: { maxTokens?: number }
): Promise<T> {
  assertProviders();

  const dual = claudeEnabled() && geminiEnabled();
  if (dual) {
    try {
      return await generateGeminiJSON(adaptForGemini(systemPrompt), userMessage, outputSchema, {
        model: "gemini-3.1-pro-preview",
        maxTokens: options?.maxTokens ?? 8192,
      });
    } catch (error) {
      console.warn("Gemini stream guidance failed, falling back to Claude:", error);
      return claudeJSON(systemPrompt, userMessage, outputSchema, {
        maxTokens: options?.maxTokens ?? 8192,
      });
    }
  }

  if (claudeEnabled()) {
    return claudeJSON(systemPrompt, userMessage, outputSchema, {
      maxTokens: options?.maxTokens ?? 8192,
    });
  }

  return generateGeminiJSON(adaptForGemini(systemPrompt), userMessage, outputSchema, {
    model: "gemini-3.1-pro-preview",
    maxTokens: options?.maxTokens ?? 8192,
  });
}

/* ------------------------------------------------------------------ */
/* OCR (multimodal)                                                    */
/* ------------------------------------------------------------------ */

/**
 * OCR via Claude directly (image-aware). Kept in the orchestrator so the OCR
 * route has a single AI entry point regardless of provider.
 */
export async function claudeOCR(
  mimeType: string,
  base64Image: string
): Promise<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY is not set");
  }
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-sonnet-5",
      max_tokens: 1024,
      system:
        "You are an OCR system that extracts marksheet data. Respond ONLY with a JSON object containing these fields (omit any you cannot read): studentName (string), tenthPct (number 0-100), twelfthPct (number 0-100), pcmPct (number 0-100), pcbPct (number 0-100). If you cannot read a value, omit the field entirely.",
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: { type: "base64", media_type: mimeType, data: base64Image },
            },
            { type: "text", text: "Extract all marksheet data from this image. Return ONLY valid JSON." },
          ],
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`Claude OCR upstream error: ${response.status}`);
  }

  const data = await response.json();
  const blocks = Array.isArray(data.content) ? data.content : [];
  const text = blocks
    .filter((b: { type?: string; text?: string }) => b.type === "text" || b.text)
    .map((b: { text?: string }) => b.text ?? "")
    .join("\n");
  if (!text.trim()) {
    throw new Error("Claude OCR returned an empty response");
  }
  return text.trim();
}

export async function orchestratorOCR(
  mimeType: string,
  base64Image: string
): Promise<string> {
  assertProviders();

  const dual = claudeEnabled() && geminiEnabled();
  if (dual) {
    try {
      return await extractMarksheetWithGemini(mimeType, base64Image);
    } catch (error) {
      console.warn("Gemini OCR failed, falling back to Claude:", error);
      return claudeOCR(mimeType, base64Image);
    }
  }

  if (claudeEnabled()) {
    return claudeOCR(mimeType, base64Image);
  }

  return extractMarksheetWithGemini(mimeType, base64Image);
}

/* ------------------------------------------------------------------ */
/* Live web research (round-robin in dual mode)                        */
/* ------------------------------------------------------------------ */

export async function orchestratorResearch(
  systemPrompt: string,
  userMessage: string,
  options?: { maxTokens?: number }
): Promise<string> {
  assertProviders();

  const dual = claudeEnabled() && geminiEnabled();
  if (dual) {
    const primary = nextResearchPrimary();
    try {
      if (primary === "gemini") {
        return await researchWithGemini(adaptForGemini(systemPrompt), userMessage, { ...options, jsonMode: true });
      }
      return await claudeChat(systemPrompt, userMessage, {
        maxTokens: options?.maxTokens ?? 16000,
        webSearch: true,
      });
    } catch (error) {
      console.warn(`Research primary (${primary}) failed, failing over:`, error);
      try {
        if (primary === "gemini") {
          return await claudeChat(systemPrompt, userMessage, {
            maxTokens: options?.maxTokens ?? 16000,
            webSearch: true,
          });
        }
        return await researchWithGemini(adaptForGemini(systemPrompt), userMessage, { ...options, jsonMode: true });
      } catch (fallbackError) {
        console.error("Both research providers failed:", fallbackError);
        throw fallbackError;
      }
    }
  }

  if (claudeEnabled()) {
    return claudeChat(systemPrompt, userMessage, {
      maxTokens: options?.maxTokens ?? 16000,
      webSearch: true,
    });
  }

  return researchWithGemini(adaptForGemini(systemPrompt), userMessage, { ...options, jsonMode: true });
}

/** Exposed for route-level provider checks. */
export const aiStatus = {
  claude: claudeEnabled(),
  gemini: geminiEnabled(),
  maintenance: !claudeEnabled() && !geminiEnabled(),
};
