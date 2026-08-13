import type { SignalCategory } from "./questionnaire-engine";
import { z } from "zod";

export interface QuestionTemplate {
  id: string;
  signal: string;
  categoryHints: string[];
  options: QuestionOption[];
}

export interface QuestionOption {
  id: string;
  label: string;
  signals: Partial<Record<SignalCategory, number>>;
}

/**
 * Deterministic question bank — 8 questions.
 * The AI (Claude) generates the *phrasing* of the question text and options.
 * The signal mappings for each option are deterministic — they never come from AI.
 */
export const QUESTION_BANK: QuestionTemplate[] = [
  {
    id: "q1",
    signal: "free_saturday",
    categoryHints: ["technical", "design", "management", "humanities"],
    options: [
      {
        id: "build_robot",
        label: "Building a small robot or fixing something broken",
        signals: { technical_engineering: 1.0 },
      },
      {
        id: "design_poster",
        label: "Designing a poster or creating visual artwork",
        signals: { humanities_creative: 0.7, applied_vocational: 0.3 },
      },
      {
        id: "organize_event",
        label: "Planning and organizing a get-together for friends",
        signals: { commerce_management: 0.8, humanities_creative: 0.2 },
      },
      {
        id: "write_story",
        label: "Writing a short story, poem, or personal blog",
        signals: { humanities_creative: 1.0 },
      },
    ],
  },
  {
    id: "q2",
    signal: "fixing_problem",
    categoryHints: ["analytical", "people_oriented"],
    options: [
      {
        id: "logic_steps",
        label: "Breaking their problem into steps and suggesting a clear plan",
        signals: { technical_engineering: 0.8, commerce_management: 0.2 },
      },
      {
        id: "understand_feelings",
        label: "Listening deeply and trying to understand what they're feeling first",
        signals: { humanities_creative: 0.6, healthcare: 0.4 },
      },
    ],
  },
  {
    id: "q3",
    signal: "hospital_vs_company",
    categoryHints: ["healthcare", "commerce"],
    options: [
      {
        id: "hospital",
        label: "Spending a day observing doctors, nurses, and seeing patients get better",
        signals: { healthcare: 1.0 },
      },
      {
        id: "company",
        label: "Spending a day seeing how a business launches products and manages teams",
        signals: { commerce_management: 1.0 },
      },
    ],
  },
  {
    id: "q4",
    signal: "broken_vs_convince",
    categoryHints: ["technical", "communication"],
    options: [
      {
        id: "fix_why",
        label: "Figuring out exactly why it broke and how to fix it",
        signals: { technical_engineering: 0.9, applied_vocational: 0.1 },
      },
      {
        id: "convince_idea",
        label: "Convincing a group of people to get behind a new idea you have",
        signals: { commerce_management: 0.7, humanities_creative: 0.3 },
      },
    ],
  },
  {
    id: "q5",
    signal: "presentation_style",
    categoryHints: ["stem", "humanities_communication"],
    options: [
      {
        id: "diagram",
        label: "Using clear diagrams, data points, and step-by-step logic",
        signals: { technical_engineering: 0.8, commerce_management: 0.2 },
      },
      {
        id: "story",
        label: "Starting with a compelling story that grabs attention and guides the audience",
        signals: { humanities_creative: 0.8, commerce_management: 0.2 },
      },
    ],
  },
  {
    id: "q6",
    signal: "work_environment",
    categoryHints: ["research", "operational", "people_facing"],
    options: [
      {
        id: "lab",
        label: "A quiet, precise space where you can focus deeply — like a lab or design room",
        signals: { technical_engineering: 0.6, healthcare: 0.4 },
      },
      {
        id: "people_facing",
        label: "A busy, people-facing place where you move from one task to another quickly",
        signals: { commerce_management: 0.6, healthcare: 0.4 },
      },
    ],
  },
  {
    id: "q7",
    signal: "curious_about",
    categoryHints: ["healthcare", "engineering", "commerce"],
    options: [
      {
        id: "human_body",
        label: "The human body — how it works, heals, and what happens when it doesn't",
        signals: { healthcare: 1.0 },
      },
      {
        id: "machines",
        label: "Machines, circuits, and how complex systems are built from the ground up",
        signals: { technical_engineering: 1.0 },
      },
      {
        id: "money_markets",
        label: "Money, markets, and what makes some businesses thrive while others fail",
        signals: { commerce_management: 1.0 },
      },
    ],
  },
  {
    id: "q8",
    signal: "workday_style",
    categoryHints: ["individual_technical", "collaborative", "public_facing"],
    options: [
      {
        id: "alone_screen",
        label: "Working alone on deep, focused tasks — mostly at a screen or bench",
        signals: { technical_engineering: 0.7, healthcare: 0.3 },
      },
      {
        id: "small_team",
        label: "Working closely with a few people you trust, collaborating on shared goals",
        signals: { commerce_management: 0.5, applied_vocational: 0.3, healthcare: 0.2 },
      },
      {
        id: "large_groups",
        label: "Engaging with many different people daily — presenting, negotiating, teaching",
        signals: { humanities_creative: 0.5, commerce_management: 0.5 },
      },
    ],
  },
];

export const QuestionTemplateSchema = z.object({
  id: z.string(),
  signal: z.string(),
  categoryHints: z.array(z.string()),
  options: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      signals: z.record(z.string(), z.number()),
    })
  ),
});

export const GeneratedQuestionSchema = z.object({
  id: z.string(),
  questionText: z.string(),
  options: z.array(
    z.object({
      id: z.string(),
      text: z.string(),
    })
  ),
});

/**
 * Follow-up bank (round 2). Fixed templates with deterministic signals.
 * The AI SELECTS which of these are most relevant to the student's round-1
 * answers and rephrases them — it never invents options or signal weights,
 * keeping the scoring deterministic and auditable (per the project's hybrid-
 * engine rule).
 */
export const FOLLOWUP_BANK: QuestionTemplate[] = [
  {
    id: "f1",
    signal: "hands_on_building",
    categoryHints: ["technical", "applied"],
    options: [
      { id: "code_app", label: "Building a small app, website, or script just to see if I can", signals: { technical_engineering: 1.0 } },
      { id: "repair_device", label: "Taking apart a broken device and figuring out why it stopped working", signals: { technical_engineering: 0.7, applied_vocational: 0.3 } },
      { id: "neither_build", label: "Honestly, building things with my hands or code isn't really me", signals: { humanities_creative: 0.5, commerce_management: 0.5 } },
    ],
  },
  {
    id: "f2",
    signal: "people_care",
    categoryHints: ["healthcare", "humanities"],
    options: [
      { id: "help_recover", label: "Helping someone recover — being there through illness or a hard time", signals: { healthcare: 1.0 } },
      { id: "listen_understand", label: "Listening to people's struggles and helping them think clearly", signals: { humanities_creative: 0.7, healthcare: 0.3 } },
      { id: "not_frontline", label: "I care about people, but not in a frontline care role", signals: { commerce_management: 0.5, technical_engineering: 0.5 } },
    ],
  },
  {
    id: "f3",
    signal: "business_numbers",
    categoryHints: ["commerce", "management"],
    options: [
      { id: "start_sell", label: "Starting a small venture — sourcing, pricing, selling something", signals: { commerce_management: 1.0 } },
      { id: "analyze_numbers", label: "Digging into numbers to find what's working and what isn't", signals: { commerce_management: 0.8, technical_engineering: 0.2 } },
      { id: "not_business", label: "Running a business or crunching numbers doesn't excite me", signals: { humanities_creative: 0.6, healthcare: 0.4 } },
    ],
  },
  {
    id: "f4",
    signal: "creative_expression",
    categoryHints: ["humanities", "design"],
    options: [
      { id: "write_design", label: "Writing, designing, or making something that moves people", signals: { humanities_creative: 1.0 } },
      { id: "perform_teach", label: "Performing, presenting, or teaching an idea to a room", signals: { humanities_creative: 0.6, commerce_management: 0.4 } },
      { id: "not_creative", label: "I'd rather work with systems and facts than creative expression", signals: { technical_engineering: 0.6, commerce_management: 0.4 } },
    ],
  },
  {
    id: "f5",
    signal: "systems_machines",
    categoryHints: ["technical", "healthcare"],
    options: [
      { id: "understand_system", label: "Understanding how a whole system works — engines, circuits, or even the body", signals: { technical_engineering: 0.6, healthcare: 0.4 } },
      { id: "improve_process", label: "Making a process faster or more efficient", signals: { technical_engineering: 0.5, commerce_management: 0.5 } },
      { id: "work_with_people", label: "I'd rather work with people than machines or systems", signals: { humanities_creative: 0.5, healthcare: 0.5 } },
    ],
  },
  {
    id: "f6",
    signal: "leadership_communication",
    categoryHints: ["commerce", "humanities"],
    options: [
      { id: "lead_team", label: "Leading a team to pull off something difficult together", signals: { commerce_management: 0.8, humanities_creative: 0.2 } },
      { id: "persuade_audience", label: "Persuading an audience or negotiating a tricky situation", signals: { commerce_management: 0.6, humanities_creative: 0.4 } },
      { id: "individual_depth", label: "I'd rather go deep on my own work than lead or persuade", signals: { technical_engineering: 0.6, healthcare: 0.4 } },
    ],
  },
];
