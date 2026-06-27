import "server-only";
import type { Blueprint, TutorResponse } from "@/lib/types";
import type { TutorRequestDTO } from "@/lib/schemas";
import { getBlueprint } from "@/data/blueprints";
import { fanarChat, isFanarConfigured } from "@/lib/fanar";

/** Build the grounded context the tutor is allowed to use. */
function buildContext(blueprint: Blueprint, req: TutorRequestDTO): string {
  const step = blueprint.steps[req.currentStep - 1];
  return [
    `PROJECT: ${blueprint.title} — ${blueprint.shortDescription}`,
    `MATERIALS: ${blueprint.materials.map((m) => m.name).join(", ")}`,
    `WIRING: ${blueprint.wiring.summary}`,
    `PIN MAP: ${blueprint.wiring.pinMap
      .map((p) => `${p.pin} → ${p.connectedTo}`)
      .join("; ")}`,
    `SAFETY: ${blueprint.safety.notes.join(" ")} ${blueprint.safety.hazards.join(" ")}`,
    `CURRENT STEP (${req.currentStep}): ${
      step ? `${step.title} — ${step.instruction}` : "n/a"
    }`,
    `COMPLETED STEPS: ${req.completedSteps.join(", ") || "none"}`,
    `LEARNER: ${req.grade ?? "middle school"}, ${req.skillLevel}.`,
  ].join("\n");
}

function nextStepText(blueprint: Blueprint, currentStep: number): string | null {
  const step = blueprint.steps[currentStep - 1];
  return step ? `${step.title}: ${step.instruction}` : null;
}

function dynamicContext(req: TutorRequestDTO): string | null {
  if (!req.projectTitle && !req.pinMap?.length) return null;
  return [
    `PROJECT: ${req.projectTitle ?? req.blueprintId}`,
    `SUMMARY: ${req.projectSummary ?? "Dynamic resolved build"}`,
    `MATERIALS: ${(req.materialNames ?? req.materialsAvailable).join(", ")}`,
    `PIN MAP: ${(req.pinMap ?? [])
      .map((p) => `${p.pin} -> ${p.connectedTo}`)
      .join("; ")}`,
    `SAFETY: ${(req.safetyNotes ?? []).join(" ")}`,
    `CURRENT STEP (${req.currentStep}): ${req.currentStepText ?? "n/a"}`,
    `COMPLETED STEPS: ${req.completedSteps.join(", ") || "none"}`,
    `LEARNER: ${req.grade ?? "unknown grade"}, ${req.skillLevel}.`,
  ].join("\n");
}

function fallbackDynamicTutor(req: TutorRequestDTO): TutorResponse {
  const q = req.question.toLowerCase();
  const pins = (req.pinMap ?? []).map((p) => `${p.pin} -> ${p.connectedTo}`).join("; ");
  const isFan = /fan|motor/i.test(`${req.projectTitle} ${req.projectSummary}`);
  let answer: string;

  if (isFan && q.includes("motor")) {
    answer =
      "Use the motor driver path, not a direct Arduino pin. The Arduino PWM pin only controls the transistor or MOSFET, while the motor current flows through the driver. Confirm the flyback diode and shared ground before powering it.";
  } else if (q.includes("pin") || q.includes("wire")) {
    answer = pins
      ? `Use the verified pin map for this build: ${pins}. Check one connection at a time before powering on.`
      : "Use the verified blueprint panel and check one connection at a time before powering on.";
  } else if (q.includes("resistor")) {
    answer =
      "The resistor limits current or sets a safe signal level. Keep the exact resistor shown in the blueprint because the code and wiring were validated with it.";
  } else {
    answer =
      req.currentStepText ??
      `This tutor is grounded in the active ${req.projectTitle ?? "resolved"} build. Ask about a specific part, pin, or step.`;
  }

  return {
    answer,
    nextStep: req.currentStepText ?? null,
    clarifyingQuestion: null,
    uncertainty: null,
    language: req.arabic ? "ar" : "en",
    source: "fallback",
  };
}

/** Deterministic, grounded fallback when Fanar is unavailable. */
function fallbackTutor(
  blueprint: Blueprint,
  req: TutorRequestDTO,
): TutorResponse {
  const q = req.question.toLowerCase();
  let answer = "";

  if (q.includes("resistor")) {
    answer =
      "A resistor limits how much electric current flows. In this build the 220 Ω resistor protects the LED — without it, too much current could flow and burn the LED out.";
  } else if (q.includes("sensor") || q.includes("ldr") || q.includes("soil")) {
    answer = `The sensor turns a real-world condition into a number the Arduino can read. ${blueprint.wiring.summary}`;
  } else if (
    q.includes("led") &&
    (q.includes("not") || q.includes("off") || q.includes("won't") || q.includes("isn"))
  ) {
    answer =
      "If the LED is not lighting, check three grounded things first: the long leg (anode) faces the resistor/signal side, the 220 Ω resistor is in place, and the short leg goes to GND. Use the Check My Build tab for a guided check.";
  } else if (q.includes("arduino") || q.includes("upload")) {
    answer =
      "The Arduino runs the program that reads inputs and controls outputs. Before uploading, confirm Board = Arduino Uno and the correct Port in the Arduino IDE.";
  } else {
    const step = blueprint.steps[req.currentStep - 1];
    answer = step
      ? `Right now you're on: ${step.title}. ${step.instruction} Why it matters: ${step.why}`
      : `This project: ${blueprint.shortDescription}`;
  }

  if (req.arabic) {
    answer =
      "(الوضع غير المتصل — Fanar غير متاح، هذه إجابة إنجليزية مبنية على المخطط المعتمد.) " +
      answer;
  }

  return {
    answer,
    nextStep: nextStepText(blueprint, req.currentStep),
    clarifyingQuestion: null,
    uncertainty: null,
    language: req.arabic ? "ar" : "en",
    source: "fallback",
  };
}

export async function runTutor(req: TutorRequestDTO): Promise<TutorResponse> {
  const blueprint = getBlueprint(req.blueprintId);
  if (!blueprint) {
    const context = dynamicContext(req);
    if (!context) {
      return {
        answer: "I could not find grounded build context for that project.",
        nextStep: null,
        clarifyingQuestion: null,
        uncertainty: "Unknown project id and no dynamic context supplied.",
        language: req.arabic ? "ar" : "en",
        source: "fallback",
      };
    }

    if (!isFanarConfigured()) return fallbackDynamicTutor(req);

    const system = `You are GenBuilders' build tutor for ONE resolved STEM build.
Use only the facts in the context. Never invent components, pin numbers, wiring, code, prices, or safety steps.
Give exactly one clear next action. Keep the answer under 130 words.
${req.arabic ? "Answer in clear, simple Modern Standard Arabic." : "Answer in clear, simple English."}`;
    const res = await fanarChat(
      [
        { role: "system", content: system },
        { role: "user", content: `${context}\n\nSTUDENT QUESTION: "${req.question}"` },
      ],
      { temperature: 0.4, maxTokens: 400 },
    );
    if (!res.ok || res.content.trim().length === 0)
      return fallbackDynamicTutor(req);
    return {
      answer: res.content.trim(),
      nextStep: req.currentStepText ?? null,
      clarifyingQuestion: null,
      uncertainty: null,
      language: req.arabic ? "ar" : "en",
      source: "fanar",
    };
  }

  if (!isFanarConfigured()) {
    return fallbackTutor(blueprint, req);
  }

  const system = `You are GenBuilders' build tutor for ONE verified STEM project.
You may ONLY use the verified facts in the context below.
NEVER invent components, pin numbers, wiring, code, prices, or safety steps beyond what is given.
If a question goes beyond the verified facts, say so honestly and suggest checking with a teacher.
Explain simply and encouragingly for the learner's grade.
Give exactly one clear, actionable next action.
If the question is ambiguous, ask one short clarifying question.
${req.arabic ? "Answer in clear, simple Modern Standard Arabic." : "Answer in clear, simple English."}
Keep the answer under 130 words.`;

  const user = `${buildContext(blueprint, req)}\n\nSTUDENT QUESTION: "${req.question}"`;

  const res = await fanarChat(
    [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    { temperature: 0.4, maxTokens: 400 },
  );

  if (!res.ok || res.content.trim().length === 0) {
    return fallbackTutor(blueprint, req);
  }

  return {
    answer: res.content.trim(),
    nextStep: nextStepText(blueprint, req.currentStep),
    clarifyingQuestion: null,
    uncertainty: null,
    language: req.arabic ? "ar" : "en",
    source: "fanar",
  };
}
