import { GoogleGenerativeAI } from "@google/generative-ai";
import { z } from "zod";

let genAI: GoogleGenerativeAI | null = null;

function getGenAI(): GoogleGenerativeAI {
  if (!genAI) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not set");
    }
    genAI = new GoogleGenerativeAI(apiKey);
  }
  return genAI;
}

// Retry transient upstream failures (429 / 5xx) with exponential backoff,
// mirroring lib/claude-client's withRetry so both providers behave the same
// under the orchestrator.
async function withRetry<T>(fn: () => Promise<T>): Promise<T> {
  const maxAttempts = 3;
  let attempt = 0;
  for (;;) {
    try {
      return await fn();
    } catch (error) {
      const status =
        (error as { status?: number; statusCode?: number }).status ??
        (error as { statusCode?: number }).statusCode ??
        0;
      const isTransient = status === 429 || (status >= 500 && status < 600);
      attempt++;
      if (!isTransient || attempt >= maxAttempts) {
        const msg = error instanceof Error ? error.message : String(error);
        console.error(`Gemini call failed (status ${status}, attempt ${attempt}):`, msg);
        throw error;
      }
      const delayMs = Math.min(8000, 500 * 2 ** (attempt - 1));
      console.warn(
        `Gemini transient error (status ${status}); retrying in ${delayMs}ms (attempt ${attempt + 1}/${maxAttempts})`
      );
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
}

export interface GeminiOptions {
  model?: string;
  maxTokens?: number;
  jsonMode?: boolean;
}

interface GenerateParams {
  model: string;
  system?: string;
  contents: unknown[];
  maxTokens?: number;
  jsonMode?: boolean;
  tools?: unknown[];
}

/**
 * Single dispatch path. System persona is passed via `systemInstruction` at
 * model initialization (SDK-native), never prepended to the user message.
 * Native JSON enforcement via responseMimeType when jsonMode is on.
 */
async function generate(params: GenerateParams): Promise<string> {
  const gm = getGenAI().getGenerativeModel({
    model: params.model,
    ...(params.system ? { systemInstruction: params.system } : {}),
  });

  const generationConfig = {
    maxOutputTokens: params.maxTokens ?? 1024,
    ...(params.jsonMode ? { responseMimeType: "application/json" as const } : {}),
  };

  const request = {
    contents: params.contents,
    generationConfig,
    ...(params.tools && params.tools.length > 0 ? { tools: params.tools } : {}),
  };

  const result = await withRetry(() =>
    gm.generateContent(request as Parameters<typeof gm.generateContent>[0])
  );

  const candidate = result.response?.candidates?.[0];
  const finishReason = (candidate as { finishReason?: string } | undefined)?.finishReason;

  // Hard blocks: content filtered by safety or recitation policy. These are
  // not retryable — surface a clear server-side error; routes return generic
  // user-safe messages.
  if (finishReason === "SAFETY" || finishReason === "RECITATION") {
    throw new Error(`Gemini blocked the response (finishReason: ${finishReason})`);
  }

  // Native search grounding answers can be interleaved with grounding
  // metadata parts; the first text part carries the model's answer.
  const parts = candidate?.content?.parts ?? [];
  const textPart = parts.find(
    (p: unknown) => typeof (p as { text?: unknown }).text === "string"
  );
  const rawText = textPart
    ? (textPart as { text: string }).text
    : result.response.text();
  const text = rawText ?? "";

  if (!text.trim()) {
    if (finishReason === "MAX_TOKENS") {
      throw new Error("Gemini ran out of tokens during its response (hit MAX_TOKENS). Consider increasing maxTokens.");
    }
    throw new Error("Gemini returned an empty or malformed response");
  }

  if (finishReason === "MAX_TOKENS") {
    console.warn("Gemini API response reached MAX_TOKENS. Response may be truncated.");
  }

  return text.trim();
}

/**
 * Plain-text completion (conversational — assistant chat).
 */
export async function geminiChat(
  systemPrompt: string,
  userMessage: string,
  options?: GeminiOptions
): Promise<string> {
  return generate({
    model: options?.model ?? "gemini-3.6-flash",
    system: systemPrompt,
    contents: [{ role: "user", parts: [{ text: userMessage }] }],
    maxTokens: options?.maxTokens ?? 1024,
    jsonMode: options?.jsonMode ?? false,
  });
}

/**
 * Structured JSON completion. Uses native responseMimeType application/json
 * (Gemini guarantees raw valid JSON — no markdown-fence instructions are
 * appended to prompts) and validates with the caller's Zod schema, with one
 * repair retry — mirroring claudeJSON so both providers enforce the same Zod
 * boundary.
 */
export async function generateGeminiJSON<T>(
  systemPrompt: string,
  userMessage: string,
  outputSchema: z.ZodSchema<T>,
  options?: { model?: string; maxTokens?: number }
): Promise<T> {
  const modelName = options?.model ?? "gemini-3.6-flash";
  const maxTokens = options?.maxTokens ?? 8192;

  for (let attempt = 0; attempt < 2; attempt++) {
    const raw = await geminiChat(systemPrompt, userMessage, {
      model: modelName,
      maxTokens,
      jsonMode: true,
    });

    try {
      const parsed = JSON.parse(raw);
      const validated = outputSchema.safeParse(parsed);
      if (validated.success) {
        return validated.data;
      }
      if (attempt === 0) {
        userMessage = `${userMessage}\n\nYour previous JSON failed validation. Please fix and output JSON matching this structure: ${JSON.stringify(outputSchema)}`;
        continue;
      }
      throw new Error(`Gemini JSON validation failed after retry: ${validated.error}`);
    } catch (error) {
      if (error instanceof SyntaxError) {
        if (attempt === 0) {
          userMessage = `${userMessage}\n\nYour previous response was not valid JSON. Please output valid JSON matching this structure: ${JSON.stringify(outputSchema)}`;
          continue;
        }
        throw new Error("Gemini did not return valid JSON");
      }
      throw error;
    }
  }

  throw new Error("Unreachable");
}

const OCR_SYSTEM_INSTRUCTION = `You are an OCR system that extracts Indian 12th marksheet data.
Return a JSON object with these fields, omitting any value you cannot read:
studentName (string), tenthPct (number 0-100), twelfthPct (number 0-100), pcmPct (number 0-100), pcbPct (number 0-100).`;

/**
 * Multimodal marksheet extraction on gemini-3.6-flash with native JSON mode.
 * The persona lives in systemInstruction; the user turn carries only the
 * image and a direct extraction request. The caller (OCR route) still runs
 * its own Zod validation so unvalidated AI output never reaches the DB.
 */
export async function extractMarksheetWithGemini(
  mimeType: string,
  base64Image: string
): Promise<string> {
  return generate({
    model: "gemini-3.6-flash",
    system: OCR_SYSTEM_INSTRUCTION,
    contents: [
      {
        role: "user",
        parts: [
          { inlineData: { mimeType, data: base64Image } },
          {
            text: "Extract 10th percentage, 12th aggregate percentage, PCM %, and PCB % from this marksheet. Return valid JSON.",
          },
        ],
      },
    ],
    maxTokens: 1024,
    jsonMode: true,
  });
}

/**
 * Live web research on gemini-3.1-pro-preview with native Google Search grounding.
 * The system prompt carries the persona + output contract via
 * systemInstruction; grounding is enabled with the SDK's native search tool
 * and is triggered automatically for factual queries — we never instruct the
 * model to "call a web_search tool". Returns raw text; the caller
 * (research-fetch) extracts + validates JSON behind Zod so failed parsing
 * never pollutes the deterministic engine.
 */
export async function researchWithGemini(
  systemPrompt: string,
  userMessage: string,
  options?: { maxTokens?: number; jsonMode?: boolean }
): Promise<string> {
  return generate({
    model: "gemini-3.1-pro-preview",
    system: systemPrompt,
    contents: [{ role: "user", parts: [{ text: userMessage }] }],
    maxTokens: options?.maxTokens ?? 16000,
    jsonMode: options?.jsonMode ?? false,
    // The live API accepts the native `googleSearch` tool (the SDK's TS type
    // defs in this version still name it `googleSearchRetrieval`, which the
    // API rejects) — cast through the generic request shape.
    tools: [{ googleSearch: {} }],
  });
}
