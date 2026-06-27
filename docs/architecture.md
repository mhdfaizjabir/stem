# GenBuilders — Architecture

## Layers

1. **UI (Next.js App Router, client components)** — landing, brief form, workflow
   timeline, Build Pack dashboard. State lives in React + `localStorage`
   (`lib/storage.ts`).
2. **API route handlers (`app/api/*`)** — thin: validate input with Zod, call a
   `lib` function, return JSON. All `runtime = "nodejs"`, `dynamic = "force-dynamic"`.
3. **Orchestrator (`lib/orchestrator.ts`)** — the agentic state machine. Produces
   a `Session` with `audit: AgentEvent[]` so every step is visible and labelled
   by source (Fanar / deterministic / local).
4. **Reasoning + tools** — Fanar adapter (`lib/fanar.ts`) for prose/JSON; pure
   deterministic validators for safety/budget/feasibility; verified blueprint
   data for all hardware facts.

## Request lifecycle — `/api/projects/create`

```
ProjectBriefInput (Zod)
  → extractBrief()           Fanar → ExtractedBrief (Zod) | deterministic fallback
  → reconcileBrief()         form fields authoritative; topic/goals from Fanar
  → screenRequestSafety()    block / out-of-scope → redirect to safe build
  → rankBlueprints()         score × validators (safety, age, time, budget, materials)
  → validateBlueprint()      detailed verdict for the selected build
  → composeBuildPack()       Fanar adapts the intro (prose only) | blueprint fallback
  → Session { audit, fanar, validation, candidates, buildPack, safetyScreen }
```

The client saves the `Session` to `localStorage` and renders the Build Pack from
it. Subsequent tutor/diagnose/assess calls are stateless POSTs that re-supply the
needed context (blueprint id, current step, grade, etc.).

## Data model (selected types — see `lib/types.ts`)

- `ProjectBriefInput` → `ExtractedBrief` → `ResolvedBrief`
- `Blueprint` (materials, wiring `pinMap`/`connections`, `code`, `steps`, `quiz`,
  `teacherMeta`)
- `BlueprintValidation` (per-check `ValidationResult[]`, `overall`, missing
  materials)
- `Session` (input, extracted, resolved, selected build, validation, candidates,
  `audit`, `fanar`, `safetyScreen`, `progress`, `quiz`)

## Why this shape

- **Determinism where safety matters.** Anything that could harm a learner or
  break a build (pins, code, prices, materials, safety) is data + pure functions,
  unit-tested, and never model-generated.
- **Fanar where judgement helps.** Understanding messy human requests, pitching
  explanations to a grade, bilingual tutoring, and warm feedback.
- **Visible agency.** The audit trail makes the "agentic" claim concrete and
  debuggable rather than decorative.
- **Graceful degradation.** Every Fanar call has a labelled fallback so a demo
  survives an outage without misleading the user.

## External Tool Adapters

- `lib/arduino-cli.ts` backs `POST /api/compile`. It allowlists board targets
  (`arduino:avr:uno`, `arduino:avr:nano`), writes a temporary `.ino`, and runs
  `arduino-cli compile` with `execFile`. It reports `passed`, `failed`, or
  `unavailable` with provenance and memory usage when available.
- `lib/wokwi.ts` backs `POST /api/simulate`. It writes a per-session Wokwi
  artifact folder containing `diagram.json` and `sketch.ino`. It reports a
  simulation pass only when Wokwi CLI actually runs successfully.
- `lib/parts-sourcing.ts` backs `POST /api/parts/search`. It calls a configured
  search provider server-side (`brave`, `serper`, or `tavily`) and labels prices
  live only when an explicit QAR/QR price appears in the result.
- `scripts/smoke-tools.mjs` safely reports Arduino CLI, installed cores, Wokwi
  CLI, Wokwi token presence, and search-provider configuration without printing
  secrets.
