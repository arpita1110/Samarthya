# Samarthya — Post-12th Decision Copilot

A trusted guide for Indian students right after 12th — helping them decide **what to study, where to study it, and what it will really cost** once scholarships are accounted for. Built for both the student and the parent who actually says yes or no.

Samarthya is **not** another college directory. A student gets a shortlist built around who they actually are — their entrance-exam ranks, marks, interests, income, domicile, and gender eligibility — with plain-language reasoning a family can trust, and the feature that doesn't exist elsewhere in this space: **fit and real out-of-pocket cost shown together** for every college under consideration.

---

## Table of contents

1. [What Samarthya does](#what-samarthya-does)
2. [The core architecture principle](#the-core-architecture-principle)
3. [End-to-end user flow](#end-to-end-user-flow)
4. [The Dual-AI Engine](#the-dual-ai-engine)
5. [Tech stack](#tech-stack)
6. [Project structure](#project-structure)
7. [Environment setup](#environment-setup)
8. [⚠️ NODE_ENV gotcha (read this first)](#️-node_env-gotcha-read-this-first)
9. [Scripts & quality gates](#scripts--quality-gates)
10. [Database schema & RLS](#database-schema--rls)
11. [The matching engine](#the-matching-engine)
12. [Data sourcing: live vs curated](#data-sourcing-live-vs-curated)
13. [Security & hardening](#security--hardening)
14. [Error handling & fail-safe UX](#error-handling--fail-safe-ux)
15. [Caching & performance](#caching--performance)
16. [Design system](#design-system)
17. [Testing](#testing)
18. [Key product & technical decisions](#key-product--technical-decisions)
19. [Deployment](#deployment)
20. [What this version deliberately does not do](#what-this-version-deliberately-does-not-do)

---

## What Samarthya does

- **Rank-based admission matching** — real Indian admissions run on JEE Mains/Advanced, NEET, state CETs (KCET, MHT-CET…), and COMEDK ranks, not 12th percentages. The engine compares the student's rank against each college's closing rank and reports "likely admission" honestly. The 12th % is treated as the minimum-eligibility gate it actually is.
- **Gender & institution eligibility** — women-only colleges are excluded for male profiles (and men-only for female profiles) at three layers: the AI research prompt, the deterministic matching engine, and the API handlers.
- **Multi-specialization search** — "CSE, ECE" becomes one search that returns both departments.
- **Scholarship matching with interactive net-cost** — scholarships the student demonstrably qualifies for are listed with toggles. Selecting/deselecting recalculates gross fee, applied savings, and net out-of-pocket cost in real time.
- **Strict 3-slot recommendations** — Top Match, Best Alternative Value, and Best Fit Balance are always three *distinct* institutions (dedup enforced by collegeId).
- **A context-aware assistant** — available on every dashboard page, knows the student's full profile and the page they're on, and admits what it doesn't know instead of fabricating.
- **An admin curation loop** — research gaps and unresolved questions land in an admin worklist so the human team keeps the data honest.

---

## The core architecture principle

The single most important rule, and the foundation of family trust:

- **Quantitative data is deterministic code.** Marks cutoffs, income thresholds, fee structures, scholarship deductions, rank-vs-closing-rank comparisons, and net-cost calculations are computed using auditable, pure TypeScript in [`lib/matching-engine.ts`](lib/matching-engine.ts). They **never** come from an AI guess.
- **Qualitative data is AI + Zod validation.** Interest-to-stream alignment, natural-language "why" explanations, and live web research are powered by the Dual-AI Engine. Every AI response is strictly validated against a Zod schema before it reaches the frontend or the database.

The pure computation module imports only `zod` — no AI client, no network, no Supabase. It receives already-fetched data as plain arguments and returns plain results. This separation is the whole reason the numbers can be trusted, and it is enforced by tests.

---

## End-to-end user flow

1. **Landing → Google sign-in.** Google OAuth via Supabase Auth (PKCE). `proxy.ts` gates every protected route and validates the session server-side via `getUser()`.
2. **Profile (step 1).** Four segregated cards: Personal & Demographic (including **gender**, used for institution filtering), Academic Performance, Geographic Preferences, Interests. Plus Entrance Exam Scores (JEE Mains percentile/rank, JEE Advanced rank, NEET marks/rank, COMEDK rank, State CET rank) — the numbers that actually drive admissions. Optional marksheet photo → OCR pre-fills an **editable** form; nothing persists until "Confirm & Save".
3. **Two-round adaptive questionnaire (step 2).** Round 1: 4 broad, indirect, profile-aware scenario questions (AI rephrases; never names a stream directly). Round 2: 4 follow-ups selected from a fixed bank from the round-1 signal vector (the AI *selects + rephrases*; option weights stay deterministic).
4. **Stream guidance (step 3).** All five streams rated with animated fit-score rings and plain-language reasoning — **60% academic / 40% qualitative** blend.
5. **Stream narrowing (step 4).** Conversational tradeoff discussion with the assistant, "Help me decide" proposes one stream, and an **explicit confirm gate** locks the choice (select → confirm → save; never auto-locked). Then a 1–2 specialization picker, always with a fallback.
6. **College search (step 5).** Auto-searches from the confirmed specialization + preferred city; multi-specializations become "CSE and ECE" queries. Live-web research returns real colleges with admission criteria per exam, tuition, source URLs, and institution type. Students shortlist up to 3 with scholarship toggles.
7. **Final recommendations (step 6).** `/colleges/compare` computes Top Match / Best Alternative Value / Best Fit Balance — three distinct colleges, each with the net-cost breakdown the student explicitly configured.
8. **Scholarships + Assistant.** The scholarships page merges curated (verified) schemes with live-researched (unverified, honestly flagged) ones. The floating assistant is available everywhere.

**Progress tracking.** `current_step` (1–6) is persisted in PostgreSQL at every transition. A returning user lands on `/profile` and sees a "Progress saved — resume where you left off" banner with direct jump links. All expensive results are cached in sessionStorage so back-and-forth navigation never re-runs searches.

---

## The Dual-AI Engine

Samarthya runs on **two flagship AI providers** behind one orchestrator (`lib/ai-orchestrator.ts`), controlled by env flags:

| `CLAUDE` | `GEMINI` | Behavior |
|---|---|---|
| 0 | 0 | **Maintenance mode.** Static/landing pages stay up; dashboard AI features show the terminal maintenance card. |
| 1 | 0 | Claude only (`claude-sonnet-5`). |
| 0 | 1 | Gemini only (`gemini-3.6-flash` for OCR/questionnaire/chat; `gemini-3.1-pro-preview` for guidance + research). |
| 1 | 1 | **Parallel + auto-failover.** OCR/questionnaire/chat: Gemini primary → Claude fallback. Guidance: Gemini Pro primary → Claude fallback. Live research: **round-robin** between Gemini Pro (native Google Search grounding) and Claude (Anthropic `web_search`), with cross-failover. |

Provider-native configurations:

- **Gemini** — `systemInstruction` for personas (never prepended to user messages), `responseMimeType: "application/json"` for native raw JSON, and `googleSearch` grounding (the SDK's TS types in this version still name it `googleSearchRetrieval`, which the live API rejects — the client sends the correct tool name).
- **Claude** — the shared prompts are dispatched **byte-identical**; Gemini-side adaptation happens only at dispatch (stripping Claude-specific markdown/web_search instructions) so Claude's verified setup is untouched.

**Hardened for determinism.** Both the stream-guidance prompt (academic-average anchor bands, ±8/±4 movement rules, minimum spreads, no ties, fixed reasoning format) and the research prompt (exact-course-first searching, 3–6 results ordered by desirability, official-source preference, stable collegeId slugs) carry explicit protocols so the same profile + query converges to consistent results across calls.

Both providers share the same guards: 429/5xx exponential-backoff retry, `MAX_TOKENS`/`SAFETY`/`RECITATION` finish-reason handling, empty-response errors, and Zod validation at every boundary.

---

## Tech stack

- **Next.js 16** (App Router, Route Handlers; the middleware convention is renamed `proxy.ts` in this version)
- **React 19**, **TypeScript** (strict)
- **Tailwind CSS v4** — CSS-based config in `app/globals.css` (no tailwind.config file)
- **Supabase** — PostgreSQL, Auth (Google OAuth), Row-Level Security
- **Anthropic Claude** (`@anthropic-ai/sdk`) + **Google Gemini** (`@google/generative-ai`) behind the orchestrator
- **Upstash Redis** (optional) — distributed per-user rate limiting with in-memory fallback
- **Zod** — validation at every boundary (forms, DB payloads, AI responses, env)
- **next-themes** — theme provider (dark enforced by default)
- **Framer Motion** — the animation system
- **Vitest** — tests for pure-logic modules

---

## Project structure

```
app/
  (auth)/             login (Google OAuth), signup (redirect → /login)
  (dashboard)/        layout (sidebar shell + maintenance gate + floating
                      assistant) + profile, questionnaire, guidance (+
                      narrowing), colleges (+ compare), scholarships,
                      assistant, settings, admin (+ admin layout gate)
  about/ contact/ docs/ privacy/ terms/     static company pages
  api/                auth/callback, ocr, questionnaire, research,
                      scholarships-research, matching, chat,
                      admin/rls-verify, ai-status
  error.tsx           route-level error boundary (diagnostic terminal card)
  global-error.tsx    root error shell (self-contained inline styles)
  not-found.tsx       404 diagnostic terminal card
  layout.tsx          root layout (fonts, ThemeProvider, spring cursor)
  page.tsx            landing page (10 sections)
  globals.css         design tokens, light/dark palettes, sl-*/synklist-* classes
components/
  ui/                 token-based primitives (button, card, input, select, tabs…)
  sl-motifs.tsx       CornerAccents, ScanLine, PulsingDot, SectionBadge,
                      GradientHeading, StatusBar, DotPattern
  site-shell.tsx      landing/company page nav + footer
  site-page.tsx       company page wrapper
  maintenance-card.tsx + maintenance-gate.tsx
  cost-calculator-table.tsx    interactive scholarship toggles
  chip-input.tsx, error-boundary.tsx, floating-assistant.tsx,
  admin-worklist.tsx, spring-cursor.tsx, theme-toggle.tsx
lib/
  matching-engine.ts        PURE deterministic eligibility/rank/matching
  ai-orchestrator.ts        dual-provider dispatch + failover + maintenance
  claude-client.ts          Claude wrapper, web_search, retry
  gemini-client.ts          Gemini wrapper, native JSON/search/OCR
  research-fetch.ts         live college + scholarship research, dedupe, Zod
  rag-pipeline.ts           grounded assistant + unresolved-question logging
  question-bank.ts          fixed question templates (round 1 + follow-ups)
  questionnaire-engine.ts   deterministic signal-vector computation
  rate-limit.ts             Redis / in-memory rate limiting
  session-cache.ts          sessionStorage cache helpers
  env.ts                    Zod-validated env wrapper
  supabase/                 client.ts, server.ts, proxy.ts
  utils.ts
proxy.ts               Next 16 middleware — auth gate + session refresh
supabase/migrations/   001–017 (see Database schema)
vitest.config.mjs
```

---

## Environment setup

Copy `.env.example` to `.env` (and/or `.env.local`) and fill in:

| Variable | Required | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | yes | Supabase project URL (client-safe) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | yes | Supabase anon key (client-safe) |
| `SUPABASE_SERVICE_ROLE_KEY` | yes | Server-only; bypasses RLS for trusted writes. **Never** client-exposed. |
| `ANTHROPIC_API_KEY` | when `CLAUDE=1` | Claude API |
| `GEMINI_API_KEY` | when `GEMINI=1` | Gemini API |
| `CLAUDE` | flag | `0` or `1` (default `0`) |
| `GEMINI` | flag | `0` or `1` (default `0`) |
| `UPSTASH_REDIS_REST_URL` | optional | Distributed rate limiting |
| `UPSTASH_REDIS_REST_TOKEN` | optional | Paired with the above |

All env is read through the Zod-validated wrapper in `lib/env.ts`. Only `.env.example` is tracked.

**Supabase dashboard prerequisites (config, not code):**
- Enable the Google OAuth provider.
- Add `https://<your-origin>/api/auth/callback` to the Supabase Auth "Redirect URLs" allowlist.
- Promote one user to admin from the Supabase SQL editor: `update public.profiles set is_admin = true where id = '<user-id>';` (only the service role / an existing admin can do this — by design).

---

## ⚠️ NODE_ENV gotcha (read this first)

This machine's shell ships with `NODE_ENV=production`. Two consequences:

- **`npm install`** under `NODE_ENV=production` **skips devDependencies**. The repo's `.npmrc` sets `include=dev` to force them in regardless; if binaries ever go missing, run `NODE_ENV=development npm install`.
- **`npm run build`** must run under the default (production) `NODE_ENV`. `NODE_ENV=development npm run build` breaks the `/_global-error` static prerender. So: plain `npm run build`.

Dev-toolchain commands (typecheck / tests) should be prefixed with `NODE_ENV=development`.

---

## Scripts & quality gates

```bash
npm run dev          # dev server
npm run build        # production build (run under default NODE_ENV)
npm run start        # serve the production build
npm run lint         # eslint (currently 0 errors / 0 warnings)
npm test             # vitest (prefix with NODE_ENV=development)
npm run test:watch   # vitest watch
```

Every change is verified with: `NODE_ENV=development npx tsc --noEmit` (zero type errors), `npx eslint app components lib --max-warnings=0` (zero lint issues), `npm test` (26/26 passing), `npm run build` (clean compile).

---

## Database schema & RLS

All schema lives in committed migration files under `supabase/migrations/` — never ad-hoc.

| Migration | What it does |
|---|---|
| `001` | `profiles`, `colleges`, `scholarships`; RLS; seed data |
| `002` | `handle_new_user()` trigger — auto-creates a profile on signup |
| `003` | `research_gaps` + `unresolved_questions` (admin worklist) |
| `004` | Extended profile fields |
| `005` | `questionnaire_vector` JSONB |
| `006` | `confirmed_stream`, `confirmed_specialization` |
| `007` | Performance indexes |
| `008` | **is_admin escalation trigger** + logging-table INSERT scoping + column REVOKE |
| `009` | Revoke direct RPC execution of the trigger function |
| `010` | `check_rls()` via `pg_class.relrowsecurity` |
| `011` | Data provenance (`source_url`, `last_verified_at`, `verified`, `department`) |
| `012` | `shortlisted_colleges` JSONB on profile |
| `013` | Re-grant `check_rls` to service_role |
| `014` | `entrance_exams` JSONB (rank-based admissions data) |
| `015` | `scholarships_cache` JSONB (per-user researched scholarships) |
| `016` | `ON DELETE CASCADE` on logging-table FKs |
| `017` | `gender` on profiles + `institution_type` on colleges |

**RLS is enabled on every table.** Key policies:

- `profiles` — `auth.uid() = id` for both read and write; `is_admin` write-protected by trigger.
- `colleges` / `scholarships` — public SELECT; admin-only writes via `is_admin` subquery.
- `research_gaps` / `unresolved_questions` — admin SELECT/UPDATE; INSERT scoped to `student_id = auth.uid()`.

All FKs targeting `auth.users(id)` use `ON DELETE CASCADE`. The admin panel has a live "RLS verification" tab backed by the `check_rls` RPC.

---

## The matching engine

Pure, deterministic, zero AI/network imports (only `zod`). Functions:

- `evaluateScholarshipEligibility` — marks / income / domicile / category rules with `disqualificationReason`.
- `calculateNetCostMatrix` — applies eligible scholarships; gross / applied / savings / final net (clamped at 0).
- `calculateAcademicScore` — averages available subject percentages.
- `matchCollegesToProfile` — **rank-vs-closing-rank admission assessment** (per exam, category-aware), gender/institution filtering, net-cost; sorted likely-admission-first, unverified data honestly flagged rather than penalized.
- `getFinalRecommendations` — `topMatch`, `bestValue`, `bestFitBalance`, each **strictly distinct by collegeId**.

The 60/40 stream-fit blend is applied in `app/api/matching/route.ts` (the engine stays pure).

---

## Data sourcing: live vs curated

- **Colleges — live.** Fetched per search via the AI engines' native web-search grounding, with `sourceUrl`, admission criteria per exam, and institution type. The UI states cutoffs are approximate historical values and should be verified on official sites.
- **Scholarships — hybrid.** Curated admin-verified schemes (the source of truth for net cost) are merged with live-researched current schemes, flagged **Unverified** until an admin confirms them. The per-user `scholarships_cache` ensures the colleges page computes net-cost against scholarships that actually apply to *this* student.

---

## Security & hardening

- **Auth** — Google OAuth PKCE; `proxy.ts` calls `getUser()` (server-side JWT validation) on every matched request; protected routes redirect to `/login`; the session cookie is forced `httpOnly` (+ `secure` in production).
- **Open redirect** — the OAuth callback validates `next` as a `/`-prefixed, non-`//`, non-`/\` path.
- **Privilege escalation** — a DB trigger blocks non-admin `is_admin` writes; column-level REVOKE as defense-in-depth; the admin panel re-checks server-side regardless.
- **Secrets** — service-role and AI keys live only in server modules (no `NEXT_PUBLIC_`); Zod-validated via `lib/env.ts`.
- **Prompt injection** — user content and chat history are delimited (`<user_input>`, `<conversation>`, `<profile>`) and treated as data; history is length-capped; security rules embedded in every system prompt.
- **XSS** — no `dangerouslySetInnerHTML` anywhere; React auto-escaping; no user-controlled `href`/`src` sinks.
- **Rate limiting** — per-user (authenticated `user.id`, not IP), cost-proportional, Redis-backed with in-memory fail-open fallback:

  | Route | Limit |
  |---|---|
  | `/api/ocr` | 5 / hour |
  | `/api/questionnaire` | 6 / hour |
  | `/api/research` | 15 / hour |
  | `/api/matching` | 20 / hour |
  | `/api/chat` | 30 / hour |

  All return `429` with `Retry-After`.

---

## Error handling & fail-safe UX

- **ErrorBoundary** wraps all 10 dashboard routes — unexpected runtime errors render a dark-glass recovery card, never a blank screen or raw stack trace.
- **`not-found.tsx`** — 404 as a diagnostic terminal card (glitching 404, metadata grid, "RESOURCE NOT FOUND", system status bar).
- **`error.tsx` / `global-error.tsx`** — route-level and root-level recovery cards in the same language.
- **API failures** — clean JSON fallbacks everywhere; LLM timeouts/429s/malformed output never leak upstream errors to the client; maintenance mode returns a clean 503 with the terminal card on the dashboard while static pages stay up.
- **Fail-open rate limiting** — Redis down never locks users out; it logs and falls back to memory.

---

## Caching & performance

- **SessionStorage** caches every expensive result: ranked college lists by query, raw research by query, scholarships by profile key, stream guidance by profile signal, questionnaire round-1 by user. Back-and-forth navigation is instant and never re-runs a paid AI call.
- **PostgreSQL** persists everything durable: profile state, shortlists, scholarship caches, progress steps.
- **Race guards** — college searches are sequence-numbered; only the latest search renders, so slow responses can't flash partial lists.
- **Bundle** — no large static assets (all visuals are SVG/CSS), lazy dynamic import for the Redis client, and no unmemoized heavy computations in render paths.

---

## Design system

"Terminal-grade minimalism meets glass-morphism sophistication" (from the SynkList design handbook):

- Monochrome **zinc-only** palette in light + dark (dark enforced by default); green/red/amber are the only functional color intrusions.
- Signature motifs: 90° corner brackets on every container, scanning lines, pulsing status dots, glitching section badges, monospace uppercase labels, status-bar footers, gradient headings, animated fit-score rings.
- Square edges everywhere (zero border-radius) per the final design decision.
- Animated landing page (10 sections) with a live net-cost simulator, comparison matrix, security vault, and rotating hero words.
- Springy cursor follower (auto-disabled on touch), animated theme toggle, floating assistant console with pulsing "SYSTEM ONLINE" dot.

---

## Testing

The matching-engine suite (`lib/matching-engine.test.ts`, 26 tests) covers:

- Scholarship eligibility — all disqualification rules + the eligible case.
- Net-cost calculation — applied scholarships, 0-clamp, no-scholarship case.
- Academic scoring — with/without PCM/PCB.
- Rank-based college matching — likely/unlikely, category preference, unverified data.
- **Gender filtering** — male excludes women-only; female allows both; other filters nothing.
- **Recommendation dedup** — three distinct colleges, bestValue forced distinct even when topMatch is cheapest.

```bash
NODE_ENV=development npm test
```

---

## Key product & technical decisions

1. **Rank-based admissions, not 12th %.** JEE/NEET/CET/COMEDK ranks drive matching; 12th % is a minimum-eligibility gate only. (Direct user correction during development.)
2. **Hybrid data model.** Deterministic engine for money/eligibility; AI only for qualitative reasoning and live research; Zod at every boundary.
3. **Honest unverified states.** Missing cutoff data is flagged "not verified," never fabricated as 100% or penalized as below-cutoff. Stale data is worse than none.
4. **AI convergence + explicit confirm.** The AI proposes; only the user confirms streams/specializations. No auto-locking.
5. **Two-round adaptive questionnaire** — AI selects and rephrases; signal weights stay deterministic in code.
6. **Dual-AI orchestration** — two flagship providers with round-robin research, auto-failover, and a maintenance mode that keeps static pages alive when both providers are down.
7. **Session-first caching** — paid AI calls run at most once per session per input; everything rehydrates from sessionStorage/PostgreSQL.
8. **Per-user scholarships cache** — net-cost always computed against schemes that apply to *this* student, never a generic table.
9. **Deterministic prompt protocols** — scoring anchors, extraction rules, and stable IDs keep repeated queries consistent.
10. **Design-language error states** — even 404s and crashes speak the terminal aesthetic.

---

## Deployment

The easiest path is Vercel (Next.js's native host). Set the env vars above in the project's environment settings, ensure `UPSTASH_*` are set for multi-instance rate limiting, and deploy from `main`.

For self-hosting, `npm run build && npm run start` produces a production server. Remember: run the build under the default `NODE_ENV` (production), not `NODE_ENV=development` (see the gotcha above).

---

## What this version deliberately does not do

- **No payments, commissions, or fee structure.** No admission "locks," no university dashboards, no money changing hands.
- **No monetisation.** The goal right now is to build something genuinely useful, get it in front of real students and parents, and earn trust.
- **No lead-selling.** Student data never leaves the product; no college ever calls a student because of Samarthya.

The test for any new idea or decision: does it genuinely help the student and the parent, is it honest and easy to trust, and does it move us closer to showing fit and real cost together?
