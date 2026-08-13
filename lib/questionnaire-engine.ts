import { z } from "zod";

/**
 * Signal categories for stream recommendation.
 * Each question answer maps to one or more of these weighted categories.
 */
export const SIGNAL_CATEGORIES = [
  "technical_engineering",
  "healthcare",
  "commerce_management",
  "humanities_creative",
  "applied_vocational",
] as const;

export type SignalCategory = (typeof SIGNAL_CATEGORIES)[number];

export const QuestionnaireAnswerSchema = z.object({
  questionId: z.string(),
  selectedOption: z.string(),
  signalWeights: z.record(z.enum(SIGNAL_CATEGORIES), z.number().min(0).max(1)),
});

export const QuestionnaireResponseSchema = z.object({
  answers: z.array(QuestionnaireAnswerSchema).min(1),
});

export const QuestionnaireVectorSchema = z.record(
  z.enum(SIGNAL_CATEGORIES),
  z.number().min(0)
);

export type QuestionnaireVector = z.infer<typeof QuestionnaireVectorSchema>;
export type QuestionnaireAnswer = z.infer<typeof QuestionnaireAnswerSchema>;
export type QuestionnaireResponse = z.infer<typeof QuestionnaireResponseSchema>;

/**
 * Deterministic signal vector from answers.
 * Sums weights per category, normalizes to [0, 1] range.
 */
export function computeSignalVector(
  answers: QuestionnaireAnswer[]
): QuestionnaireVector {
  const raw: Record<SignalCategory, number> = {
    technical_engineering: 0,
    healthcare: 0,
    commerce_management: 0,
    humanities_creative: 0,
    applied_vocational: 0,
  };

  for (const answer of answers) {
    for (const [category, weight] of Object.entries(answer.signalWeights)) {
      if (category in raw) {
        raw[category as SignalCategory] += weight;
      }
    }
  }

  const max = Math.max(...Object.values(raw), 1);
  const normalized: QuestionnaireVector = {} as QuestionnaireVector;
  for (const [key, val] of Object.entries(raw)) {
    normalized[key as SignalCategory] = Math.round((val / max) * 100) / 100;
  }

  return normalized;
}

/**
 * Maps signal vector to the top stream recommendations.
 */
export function topStreamsFromVector(
  vector: QuestionnaireVector,
  topN: number = 2
): { category: SignalCategory; score: number }[] {
  return (Object.entries(vector) as [SignalCategory, number][])
    .sort((a, b) => b[1] - a[1])
    .slice(0, topN)
    .filter(([, score]) => score > 0)
    .map(([category, score]) => ({ category, score }));
}
