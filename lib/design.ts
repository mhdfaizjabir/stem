import "server-only";
import type { DesignIntent, ResolvedBrief } from "@/lib/types";
import { designIntentSchema } from "@/lib/schemas";
import { fanarChat, extractJson, isFanarConfigured } from "@/lib/fanar";
import { components } from "@/data/components";

export interface DesignResult {
  intent: DesignIntent;
  source: "fanar" | "deterministic";
  model?: string;
  latencyMs: number;
  note?: string;
}

const INPUT_TAGS = [
  "moisture",
  "light",
  "button",
  "distance",
  "temperature",
];
const OUTPUT_TAGS = ["led", "buzzer", "servo"];

const SYSTEM_PROMPT = `You are GenBuilders' hardware DESIGN agent. You turn a STEM build request into a high-level, SAFE design intent for a beginner Arduino project.

You DO NOT choose pins, wiring, resistor values, or write code — deterministic tools do that. You only describe behaviour and which component CATEGORIES are needed, using ONLY these tags:

INPUT tags: ${INPUT_TAGS.join(", ")}
OUTPUT tags: ${OUTPUT_TAGS.join(", ")}

Rules:
- Output ONLY one JSON object, no prose/markdown.
- Pick the smallest set of inputs/outputs that achieves the behaviour.
- If the request needs hardware outside these tags (motors for flight, mains power, etc.), choose the closest SAFE subset and explain in "safeSimplification".
- preferredBoard: "arduino-uno", "arduino-nano", or null.
- Keep it beginner-safe and low-voltage.

JSON shape:
{
  "title": string,
  "deviceBehavior": string,
  "inputs": string[],   // from INPUT tags
  "outputs": string[],  // from OUTPUT tags
  "preferredBoard": "arduino-uno" | "arduino-nano" | null,
  "triggerDescription": string,
  "learningOutcomes": string[],
  "complexity": "simple" | "moderate",
  "safeSimplification": string | null
}`;

/** Deterministic intent from keyword scan over component behaviour tags. */
export function fallbackDesign(brief: ResolvedBrief): DesignIntent {
  const text = `${brief.rawRequest} ${brief.topic} ${brief.projectIntent}`.toLowerCase();

  const inputs = new Set<string>();
  const outputs = new Set<string>();
  for (const c of components) {
    if (c.role === "input" && c.behaviorTags.some((t) => text.includes(t))) {
      inputs.add(c.behaviorTags[0]);
    }
    if (c.role === "output" && c.behaviorTags.some((t) => text.includes(t))) {
      outputs.add(c.behaviorTags[0]);
    }
  }
  // Sensible defaults so we always produce a buildable project.
  if (inputs.size === 0) inputs.add(text.includes("light") ? "light" : "moisture");
  if (outputs.size === 0) outputs.add("led");

  return {
    title: brief.projectIntent.slice(0, 60) || "Custom Sensor Build",
    deviceBehavior: brief.projectIntent || brief.rawRequest.slice(0, 140),
    inputs: [...inputs],
    outputs: [...outputs],
    preferredBoard: text.includes("nano") ? "arduino-nano" : null,
    triggerDescription: "Activate the output when the sensor crosses a threshold.",
    learningOutcomes: brief.learningGoals.slice(0, 3),
    complexity: inputs.size + outputs.size > 2 ? "moderate" : "simple",
    safeSimplification: null,
  };
}

export async function designIntent(brief: ResolvedBrief): Promise<DesignResult> {
  if (!isFanarConfigured()) {
    return {
      intent: fallbackDesign(brief),
      source: "deterministic",
      latencyMs: 0,
      note: "FANAR_API_KEY not set — deterministic design.",
    };
  }

  const res = await fanarChat(
    [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: `Request: "${brief.rawRequest}"\nGrade: ${brief.grade ?? "n/a"} · skill: ${brief.skillLevel} · budget: ${
          brief.budgetQar ?? "n/a"
        } QAR.\nReturn the design intent JSON.`,
      },
    ],
    { temperature: 0.2, maxTokens: 400 },
  );

  if (!res.ok) {
    return {
      intent: fallbackDesign(brief),
      source: "deterministic",
      latencyMs: res.latencyMs,
      note: res.error,
    };
  }

  const parsed = designIntentSchema.safeParse(extractJson(res.content));
  if (!parsed.success) {
    return {
      intent: fallbackDesign(brief),
      source: "deterministic",
      latencyMs: res.latencyMs,
      note: "Design response failed schema — used deterministic fallback.",
    };
  }

  // Keep only tags we actually support; fall back if Fanar drifted.
  const intent = parsed.data;
  intent.inputs = intent.inputs.filter((t) => INPUT_TAGS.includes(t));
  intent.outputs = intent.outputs.filter((t) => OUTPUT_TAGS.includes(t));
  if (intent.inputs.length === 0 && intent.outputs.length === 0) {
    return {
      intent: fallbackDesign(brief),
      source: "deterministic",
      latencyMs: res.latencyMs,
      note: "Design produced no supported components — used fallback.",
    };
  }
  if (intent.outputs.length === 0) intent.outputs = ["led"];

  return {
    intent,
    source: "fanar",
    model: res.model,
    latencyMs: res.latencyMs,
  };
}
