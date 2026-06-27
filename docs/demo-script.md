# GenBuilders — 2-minute demo script

**Prep:** `FANAR_API_KEY` set in `.env.local`; `npm run dev`; open
`http://localhost:3000`. Optional: pre-run the flagship brief so a session is
cached (a backup if the network is slow).

## Spoken script

> "Teachers want hands-on STEM, but every activity needs parts research, safety
> checks, code, explanations, and individual troubleshooting. Students can watch
> tutorials, but when one wire fails, the learning stops.
>
> GenBuilders changes that. A teacher enters one request: **Grade 8, saving
> water, 45 minutes, beginner-friendly, no soldering, under 90 QAR.**
>
> Our planning agent calls **Fanar live** to extract the constraints — you can
> see them here in 'Fanar understood your learning brief'. The system screens for
> safety, retrieves a **verified blueprint**, and runs deterministic safety,
> time, budget, and material checks. It selects the **Smart Water Saver**.
>
> Here's the Build Pack: a wiring diagram, tested Arduino code with plain-language
> explanations, and a step-by-step guide. The key difference is that GenBuilders
> **stays with the learner**. Ask the tutor 'why do I need a resistor?' — Fanar
> answers in simple language, grounded in this exact build. Toggle Arabic and ask
> again — same grounding, in Arabic.
>
> If the LED won't light, **Check My Build** gives cautious, grounded steps with a
> confidence level and a 'ask your teacher' flag. At the end, the **Teacher
> Report** shows progress, the quiz score, and learning outcomes.
>
> And it's honest about limits: ask for a **flying drone** and it explains it
> can't safely build that from the approved kit — then offers the closest safe
> learning alternative. GenBuilders doesn't just help students build a prototype.
> It helps them become builders. **Imagine. Build. Understand.**"

## Click path

1. Landing → **Try the flagship demo** (or **Start a build**).
2. The brief is pre-filled → **Generate my Build Pack**. Watch the 7-step
   timeline, then the "Fanar understood" panel → **Open the Build Pack**.
3. **Overview** → why it was chosen + constraints satisfied.
4. **Wiring** and **Code** → grounded, verified, copyable.
5. **Build Guide** → complete a step; click **Explain in Arabic**.
6. **Tutor** → "Why do I need a resistor?" → show the *Powered by Fanar* pill.
7. **Check My Build** → "LED does not turn on" → grounded checks + confidence.
8. **Quiz** → answer + submit → score + Fanar feedback.
9. **Teacher Report** → progress + outcomes; **Print / PDF**.
10. **Edge case:** new build → "Build a drone using cardboard and LEDs" → show the
    honest redirect.

## Backup plan

- If Fanar is slow/unavailable, the flow still completes with clearly-labelled
  **offline fallback** pills — call this out as a deliberate reliability feature.
- Keep one completed session in the browser (localStorage) so `/project` renders
  instantly without a network call.
