# Fanar — Insights & Honest Limitations

Observations from integrating Fanar into GenBuilders. Update this as you gather
more evidence from `npm run eval` runs and live demos.

## How we use Fanar

- **Constraint extraction** (`lib/planner.ts`) — strict single-JSON output at
  `temperature: 0`, validated by a Zod schema.
- **Build Pack intro adaptation** (`lib/build-pack.ts`) — short, warm,
  grade-aware prose; no technical facts.
- **Tutoring incl. Arabic** (`lib/tutor.ts`) — grounded answers constrained to
  the verified blueprint context.
- **Quiz feedback** (`lib/assessment.ts`) — encouraging, concept-focused.

Endpoint: OpenAI-compatible `POST https://api.fanar.qa/v1/chat/completions`,
model `Fanar` (currently resolves to `Fanar-C-2-27B`).

## Strengths observed

- **Reliable structured JSON.** At `temperature: 0` the planner returned
  schema-valid JSON for every create case in our recorded run; `extractJson()`
  tolerates occasional fences/prose.
- **Good age-appropriate explanations.** e.g. the resistor explained with a
  "sunscreen for the LED" style analogy for a young learner.
- **Solid Arabic.** Arabic tutoring answers were fluent and stayed grounded in
  the supplied wiring context (rendered RTL in the UI).
- **Bilingual switching.** Honors the requested language without leaking the
  other language.

## Limitations & how we mitigate them

- **It will answer confidently outside scope if asked.** → We never let Fanar
  supply hardware facts; wiring/pins/code/prices/safety are deterministic data.
  The system prompt forbids inventing components and asks it to defer to a
  teacher when unsure.
- **Latency.** Multi-second responses; the create flow makes two calls. → We show
  a live workflow timeline, and tutor/diagnose are single, faster calls.
- **Occasional formatting drift in JSON.** → Robust extraction + Zod validation
  + deterministic fallback so a bad response never breaks the flow.
- **No guarantee of availability during judging.** → Every Fanar path has a
  clearly-labelled offline fallback; provenance pills never misrepresent
  fallback text as Fanar output.

## Judge-facing summary

> Fanar is the educational reasoning and bilingual tutoring core. We pair it with
> verified blueprints and deterministic safety, budget, and feasibility tools so
> the system stays genuinely useful **without ever inventing unsafe hardware
> instructions.**

## To extend

- Record fresh `npm run eval` latency/accuracy after each demo.
- Try `Fanar-C-1-8.7B` for lower latency on the intro-adaptation call and compare
  quality.
- Add a small eval for Arabic answer quality (native-speaker rating).
