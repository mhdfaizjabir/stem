# GenBuilders — Imagine. Build. Understand.

> An agentic STEM build studio that turns a teacher's lesson goal or a student's
> idea into a **safe, verified, age-appropriate, guided engineering build** —
> powered by **Fanar**.

GenBuilders is an English-first agentic learning system for the Fanar Hackathon
2026 (Education track). It is **not** a generic chatbot or a "make any gadget"
generator. It understands a brief, extracts a design intent, maps it into
canonical engineering requirements, searches a verified module registry, runs
deterministic validation, composes a dynamic Build Pack, and then stays with the
learner as a tutor and troubleshooter.

---

## 1. Problem statement

Hands-on STEM is powerful but hard to run well. A teacher who wants one good
45-minute activity must find a suitable project, check age-appropriateness,
confirm available parts, ensure safety, prepare diagrams and code, help many
students debug, and judge whether anyone actually understood the concept.
Students hit the other side: tutorials assume parts they don't have,
explanations aren't pitched to their age, and learning stops at the first
broken wire.

> A student can *find* a project online. They cannot reliably get a **safe,
> suitable, interactive learning journey** around it.

## 2. Product overview

One prompt becomes a complete, verified **Build Pack** with a tutor,
troubleshooting, and learning evidence. The flagship demo:

> "Create a Grade 8 STEM project about saving water. Max 45 minutes,
> beginner-friendly, no soldering, under 90 QAR."

GenBuilders calls Fanar live to extract constraints, normalizes the request to
`soil_moisture_monitor`, composes a validated Soil Moisture Monitor from safe
modules, and renders a Build Pack. Then a learner can ask the tutor
"why do I need a resistor?" or
"اشرح لي ما هو المستشعر" and get a grounded answer.

## 3. Features

- **Polished landing page** — entry modes (Build from an Idea / Create a Class
  Project / Fix My Prototype) and three featured verified builds.
- **Dynamic brief form** — teacher/student mode, grade, skill, time, budget,
  materials, no-soldering, supervision, optional Arabic, learning focus.
- **Live Fanar planning agent** — strict structured-JSON extraction validated by
  Zod, with a visible 7-step workflow timeline and a "Fanar understood your
  learning brief" panel.
- **Dynamic project engine** — supported requests resolve to typed families
  (`low_voltage_motor_fan`, `temperature_monitor`, `beginner_melody_player`,
  `soil_moisture_monitor`, `automatic_streetlight`, `mini_alarm`) instead of a
  generic saved-project fallback.
- **Truthful result states** — every request ends as `supported_build`,
  `needs_clarification`, `research_backed_concept`, `not_yet_verified`, or
  `blocked`.
- **Module validation** — BOM, circuit graph, code, guide, quiz, visual
  primitives, and teacher report are rendered from the active `ResolvedBuild`.
- **Build Pack dashboard** — Overview, Materials, Build Guide, Wiring, Code,
  Tutor, Check My Build, Quiz, Teacher Report.
- **Guided Build Mode** — one step at a time, progress tracking, "Explain why",
  "Explain simply" and "Explain in Arabic" (live Fanar), persisted to
  localStorage.
- **Dynamic concept visual + technical blueprint** — component primitives come
  from the active BOM; exact pins and wiring come from the active circuit graph.
- **Live Fanar tutor** — grounded in the selected blueprint, bilingual, honest
  about uncertainty.
- **Check My Build** — cautious, grounded, rule-based troubleshooting with
  confidence levels and teacher-check recommendations (vision-ready structure).
- **Quiz + Teacher Report** — scored assessment and exportable learning evidence.
- **Honest fallbacks** — clearly labelled when Fanar is unavailable; never
  presented as Fanar output.

## 4. System architecture

```
Student / Teacher
        ↓
Next.js 16 App Router (landing · brief · Build Pack · tutor · report)
        ↓  POST /api/projects/create | /api/tutor | /api/diagnose | /api/assess
GenBuilders Orchestrator (lib/orchestrator.ts) — state machine + audit trail
        ↓
Fanar adapter        Module registry          Deterministic tools
(lib/fanar.ts)       (data/components.ts)     (safety · budget · circuit/code)
                    + build families
        ↓
Adapted Build Pack + Teacher Report  (persisted client-side in localStorage)
```

Key directories:

```
app/                  routes + API route handlers
components/           modular UI (landing, brief, workflow, buildpack/*, wiring, ui)
data/blueprints/      legacy verified fixtures for compatibility/evaluation
data/components.ts    approved reusable hardware modules and safe wiring facts
lib/build-families.ts canonical dynamic build families
data/safety-rules.ts  deterministic block / out-of-scope rules
lib/                  types, schemas, fanar, planner, validators, orchestrator…
tests/                vitest unit tests + evaluation-cases.json
scripts/eval.mjs      evaluation harness (records real results)
docs/                 architecture, evaluation, fanar-insights, demo-script
```

## 5. Agentic workflow

Each agent has a defined input, a real output, an effect on the result, and a
visible audit entry (`session.audit`). The orchestrator runs:

| Stage | Component | Type | Output |
|------|-----------|------|--------|
| Understand | orchestrator | local | brief received |
| Extract | `lib/planner.ts` | **Fanar** | structured `ExtractedBrief` (Zod-validated) |
| Requirements | `lib/build-families.ts` | rules | canonical intent + result state |
| Safety screen | `lib/safety.ts` | deterministic | pass / warning / **blocked** |
| Capability search | `lib/build-families.ts` | local | ranked supported module families |
| Engineer | `lib/circuit.ts`,`lib/code-composer.ts` | deterministic | circuit graph, BOM, code |
| Feasibility | orchestrator | deterministic | time / budget / module validation |
| Compose | orchestrator + UI adapter | local | dynamic Build Pack from `ResolvedBuild` |
| Tutor / Diagnose / Assess | `lib/tutor`,`diagnosis`,`assessment` | **Fanar** / rules | live help, grounded checks, scoring |

The 7-step timeline is shown to the user during `/api/projects/create`, then
replaced by the real audit trail with per-step source labels (Fanar / Tool).

## 6. Fanar integration

- **Endpoint:** OpenAI-compatible chat completions at
  `https://api.fanar.qa/v1/chat/completions` (model `Fanar`, which currently
  resolves to `Fanar-C-2-27B`).
- **Adapter:** `lib/fanar.ts` (server-only). Single gateway; 30s timeout; never
  throws — failures return `ok: false` so callers fall back gracefully.
- **Where Fanar is used:** brief extraction (`lib/planner.ts`), Build Pack intro
  adaptation (`lib/build-pack.ts`), tutoring incl. Arabic (`lib/tutor.ts`), and
  quiz feedback (`lib/assessment.ts`).
- **Strict output:** the planner asks for a single JSON object and validates it
  with `extractedBriefSchema` (Zod). Invalid/empty responses fall back to
  deterministic extraction.
- **Provenance:** every Fanar-backed response carries a `source`/`used` flag and
  the UI renders an honest "Powered by Fanar" or "Offline fallback" pill.

See `docs/fanar-insights.md` for observed strengths and limitations.

## 7. External tools & grounding

| Need | Approach |
|------|----------|
| Project storage | Local typed blueprints (`data/blueprints/*`) |
| Budget calculation | Deterministic TS (`lib/budget.ts`) |
| Safety validation | Deterministic rules (`lib/safety.ts`, `data/safety-rules.ts`) |
| Wiring diagrams | Static verified SVG (`components/wiring/*`) |
| Arduino compilation | Optional `arduino-cli` adapter (`lib/arduino-cli.ts`, `/api/compile`) |
| Wokwi artifacts/simulation | `lib/wokwi.ts`, `/api/simulate`; pass only when CLI actually succeeds |
| Live Qatar parts sourcing | Optional search provider (`lib/parts-sourcing.ts`, `/api/parts/search`) |
| Persistence | `localStorage` (Supabase planned, P1) |
| Photo troubleshooting | Structure ready; vision model is a later task |

**Grounding design:** Fanar adapts *prose only*. Wiring, pins, code, prices, and
safety come exclusively from verified blueprints. The safety screen blocks
mains/high-voltage/fire/weapons/chemicals/battery-mod and redirects out-of-scope
asks (e.g. a flying drone) to the closest safe build — it never fabricates an
unsafe or impossible project.

## 8. Setup

Requirements: Node 20.9+ (developed on Node 24), npm.

```bash
npm install
cp .env.example .env.local   # then add your Fanar key
npm run dev                  # http://localhost:3000
```

### Environment variables

Set these in `.env.local` (never committed — `.gitignore` ignores `.env*`):

| Variable | Required | Default | Notes |
|----------|----------|---------|-------|
| `FANAR_API_KEY` | yes (for live Fanar) | — | **server-only**; never sent to the browser |
| `FANAR_BASE_URL` | no | `https://api.fanar.qa/v1` | OpenAI-compatible base URL |
| `FANAR_MODEL` | no | `Fanar` | e.g. `Fanar`, `Fanar-C-2-27B` |
| `ARDUINO_CLI_PATH` | no | `arduino-cli` | optional path override for local compile checks |
| `WOKWI_CLI_PATH` | no | `wokwi-cli` | optional path override for Wokwi CLI |
| `WOKWI_CLI_TOKEN` | no | - | required only for live Wokwi CLI simulation |
| `SEARCH_PROVIDER` | no | - | `brave`, `serper`, or `tavily` |
| `SEARCH_API_KEY` | no | - | server-only key for the selected search provider |
| `VISION_API_KEY` / `VISION_MODEL` | no | — | reserved for future photo troubleshooting |
| `NEXT_PUBLIC_SUPABASE_*` | no | — | reserved for P1 persistence |

> **Where to put the Fanar key:** `.env.local` → `FANAR_API_KEY=...`. Without it,
> the app still runs fully using clearly-labelled deterministic fallbacks.

## 9. Running locally

```bash
npm run dev        # dev server (Turbopack)
npm run build      # production build
npm start          # serve the production build
```

### Optional tool setup

Arduino CLI compile verification:

```powershell
winget install ArduinoSA.CLI
arduino-cli core update-index
arduino-cli core install arduino:avr
arduino-cli board listall uno
```

Wokwi artifact generation works without a token. A live simulation run needs the
Wokwi CLI installed and `WOKWI_CLI_TOKEN` set in `.env.local`.

Live Qatar parts search needs one configured provider:

```env
SEARCH_PROVIDER=brave
SEARCH_API_KEY=your_server_side_key
```

## 10. Testing & evaluation

```bash
npm run lint       # eslint (flat config)
npm run typecheck  # tsc --noEmit
npm test           # vitest — deterministic unit tests
npm run build      # next build
npm run smoke:fanar # live Fanar smoke test (requires dev server + FANAR_API_KEY)
npm run smoke:tools # safe local tool availability report, no secrets printed
npm run smoke:hardware # real compile/simulation smoke via the running local API
npm run compile:check # Arduino CLI/core availability only

# end-to-end evaluation (needs `npm run dev` running):
npm run eval       # legacy 12-case smoke evaluation
npm run eval:fixtures # validates the 30-case benchmark fixture
npm run eval:live     # runs data/evaluation-cases.v1.json through the live API
npm run eval:report   # writes docs/evaluation/latest-live-run.md from real artifacts
```

Unit tests cover safety screening, budget, feasibility, blueprint selection,
circuit composition, tool adapters, sourcing provenance, cache expiry, and quiz scoring. The evaluation harness runs the 12 plan prompts end-to-end and
prints real outcomes + latency. **Recorded results live in `docs/evaluation.md`.**

### Live Fanar smoke test

Terminal 1:

```bash
npm run dev
```

Terminal 2:

```bash
npm run smoke:fanar
npm run smoke:hardware
npm run eval:fixtures
npm run eval:live
npm run eval:report
```

The smoke test calls the running local API, verifies planner + English tutor +
Arabic tutor all used live Fanar, prints only safe provenance/latency output,
and exits non-zero if Fanar is absent, unavailable, or any fallback path was
used.

`/evaluation` shows the latest generated evaluation artifact and local-only
human feedback forms. It never displays invented metrics or pre-filled ratings.

## 11. Current limitations

- **No real photo/vision troubleshooting yet** — Check My Build is grounded and
  rule-based; the request structure is vision-ready but a vision model is a
  later task.
- **Arduino compile checks depend on local tools** - the UI only shows a green
  compile result after `arduino-cli compile` actually passes.
- **Wokwi simulation is artifact-first** - the app generates `diagram.json` and
  `sketch.ino`; a passed simulation is shown only when Wokwi CLI runs and exits
  successfully.
- **Live parts prices require a configured search provider** - otherwise the
  app shows demo catalog estimates and never labels them live.- **Persistence is `localStorage`** — single-device; Supabase is planned (P1).
- **Three verified blueprints** — all Arduino-based; there is no non-Arduino
  build, so "I have no Arduino" is answered honestly (missing materials +
  redirect) rather than faked.
- **Latency** — the create flow makes two Fanar calls (extract + intro), so it
  typically takes several seconds; the tutor/diagnose calls are faster.
- **Build Pack intro adaptation** adds a Fanar call; if it fails the intro falls
  back to the blueprint description (labelled accordingly).

## 12. Fanar insights (summary)

See **`docs/fanar-insights.md`** for the full write-up. In short: Fanar reliably
returns clean structured JSON for constraint extraction at `temperature: 0`,
gives warm age-appropriate explanations, and handles Arabic tutoring well. We
deliberately keep all hardware facts deterministic so Fanar's reasoning never
becomes a safety risk.

---

Built for the Fanar Hackathon 2026. **Imagine. Build. Understand.**
