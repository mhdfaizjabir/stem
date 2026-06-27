# AGENTS.md — GenBuilders

Guidance for any AI agent (or human) working in this repository.

## Read first

- **Read `plan.md` before any major change.** It is the product and architecture
  source of truth. This file is the operational complement.
- GenBuilders is an **agentic STEM build studio**: a teacher/student brief →
  Fanar planning → verified blueprint retrieval → deterministic validation →
  adapted Build Pack → live tutoring, troubleshooting, quiz, and teacher report.

## Non-negotiable rules

1. **Hardware facts are grounded in verified local blueprints.** Wiring, pin
   maps, tested code, required materials, prices, and safety restrictions come
   ONLY from `data/blueprints/*`. Never invent or let a model invent them.
2. **Never invent unsafe electronic instructions.** Mains/high-voltage, fire,
   weapons, chemicals, and battery modification are blocked in
   `data/safety-rules.ts`. Keep the safety screen conservative.
3. **Fanar may only adapt prose** — intros, explanations, tutoring, quiz
   feedback, Arabic. Fanar must never change pins, code behaviour, prices, or
   safety rules. See `lib/build-pack.ts` and `lib/tutor.ts`.
4. **Honest provenance.** Only show "Powered by Fanar" when a genuine live Fanar
   response was received (`session.fanar.used`, `response.source === "fanar"`).
   Label deterministic/offline content as fallback. See `components/fanar-pill.tsx`.
5. **No secrets in the browser.** `FANAR_API_KEY` is used only in server code
   (`lib/fanar.ts` imports `server-only`). Never expose it via a client bundle,
   API response, or log.

## Architecture map

- `lib/fanar.ts` — the only gateway to the Fanar API (server-only).
- `lib/planner.ts` — Fanar brief extraction + deterministic fallback + reconcile.
- `lib/safety.ts` `lib/budget.ts` `lib/feasibility.ts` — deterministic validators.
- `lib/retrieval.ts` — blueprint ranking (folds validators into the score).
- `lib/orchestrator.ts` — the visible, auditable state machine (server-only).
- `lib/build-pack.ts` `lib/tutor.ts` `lib/assessment.ts` — Fanar + templates.
- `lib/diagnosis.ts` `lib/scoring.ts` — pure deterministic logic.
- `lib/storage.ts` — client localStorage session persistence.
- `app/api/*` — thin route handlers that validate input (Zod) and call `lib/*`.
- `components/*` — modular, focused UI. Keep components small.

## Conventions

- Next.js 16 (App Router, Turbopack, **async** dynamic params), React 19,
  Tailwind v4, TypeScript strict, Zod at all API boundaries.
- Keep components modular — no giant single-file components.
- Server-only modules must `import "server-only"`. Do not import them from client
  components or pure test targets.

## Before declaring work complete

Run all of these and fix every error:

```bash
npm run lint        # eslint — must pass
npm run typecheck   # tsc --noEmit — must pass
npm run build       # next build — must pass
npm test            # vitest — deterministic rules must pass
```

For end-to-end Fanar checks: `npm run dev` then `npm run eval` (records ACTUAL
results — never fabricate evaluation numbers).

<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->
