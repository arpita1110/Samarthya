import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";

let client: Anthropic | null = null;

function getClient(): Anthropic {
  if (!client) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new Error("ANTHROPIC_API_KEY is not set");
    }
    client = new Anthropic({ apiKey });
  }
  return client;
}

// Retry transient upstream failures (Anthropic 429 / 5xx) with exponential
// backoff, respecting Retry-After when present. Surfaces the real error server-
// side; callers already return a generic 500/502 to the client. Takes a thunk
// so TypeScript keeps the narrowed return type of messages.create().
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
        console.error(`Anthropic call failed (status ${status}, attempt ${attempt}):`, msg);
        throw error;
      }
      const retryAfterHeader = (error as { headers?: Record<string, string | undefined> }).headers
        ?.["retry-after"];
      const retryAfterSec = retryAfterHeader ? Number(retryAfterHeader) : NaN;
      const delayMs = Number.isFinite(retryAfterSec)
        ? retryAfterSec * 1000
        : Math.min(8000, 500 * 2 ** (attempt - 1));
      console.warn(
        `Anthropic transient error (status ${status}); retrying in ${delayMs}ms (attempt ${attempt + 1}/${maxAttempts})`
      );
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
}

export async function claudeChat(
  systemPrompt: string,
  userMessage: string,
  options?: {
    maxTokens?: number;
    model?: string;
    // When true, enables Anthropic's server-side web_search tool so the model
    // can fetch real, current information from the live web before answering.
    // The API executes searches internally and returns a final text answer.
    webSearch?: boolean;
  }
): Promise<string> {
  const anthropic = getClient();
  const maxTokens = options?.maxTokens ?? 1024;
  const model = options?.model ?? "claude-sonnet-5";

  const response = await withRetry(() => anthropic.messages.create({
    model,
    max_tokens: maxTokens,
    system: systemPrompt,
    messages: [{ role: "user", content: userMessage }],
    ...(options?.webSearch
      ? {
          tools: [
            {
              type: "web_search_20250305" as const,
              name: "web_search",
              max_uses: 5,
            },
          ],
        }
      : {}),
  }));

  let text = "";
  if (Array.isArray(response.content)) {
    for (const block of response.content) {
      // Only text blocks carry the answer; server_tool_use /
      // web_search_tool_result blocks are search plumbing, skipped here.
      if (block.type === "text" || (block as { text?: unknown }).text) {
        text += (block as { text: string }).text + "\n";
      }
    }
  } else if (typeof response.content === "string") {
    text = response.content;
  } else if (response.content && (response.content as { text?: string }).text) {
    text = (response.content as { text: string }).text;
  }

  if (!text) {
    console.error("Failed to extract text from response:", JSON.stringify(response, null, 2));
    if (response.stop_reason === "max_tokens") {
      throw new Error("Claude ran out of tokens during its response (hit max_tokens). Consider increasing maxTokens.");
    }
    throw new Error("Claude returned an empty or malformed response");
  }

  if (response.stop_reason === "max_tokens") {
    console.warn("Claude API response reached max_tokens limit. Response may be truncated.");
  }

  return text.trim();
}

export async function claudeJSON<T>(
  systemPrompt: string,
  userMessage: string,
  outputSchema: z.ZodSchema<T>,
  options?: { maxTokens?: number; model?: string }
): Promise<T> {
  const maxTokens = options?.maxTokens ?? 8192;
  const model = options?.model ?? "claude-sonnet-5";

  for (let attempt = 0; attempt < 2; attempt++) {
    const rawResponse = await claudeChat(systemPrompt, userMessage, {
      maxTokens,
      model,
    });

    const jsonMatch = rawResponse.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
    if (!jsonMatch) {
      console.error(`Claude JSON extract failed on attempt ${attempt}. Raw response:`, rawResponse);
      if (attempt === 0) {
        userMessage = `${userMessage}\n\nYour previous response was invalid JSON. Please output ONLY valid JSON matching this structure: ${JSON.stringify(outputSchema)}`;
        continue;
      }
      throw new Error("Claude did not return valid JSON structure");
    }

    const parsed = outputSchema.safeParse(JSON.parse(jsonMatch[0]));
    if (parsed.success) {
      return parsed.data;
    }

    if (attempt === 0) {
      userMessage = `${userMessage}\n\nYour previous JSON failed validation. Please fix and output ONLY valid JSON matching this structure: ${JSON.stringify(outputSchema)}`;
      continue;
    }

    throw new Error(
      `Claude JSON validation failed after retry: ${parsed.error}`
    );
  }

  throw new Error("Unreachable");
}
