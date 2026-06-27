import "server-only";
import type {
  ExtractedBrief,
  ProjectBriefInput,
  ResolvedBrief,
} from "@/lib/types";
import { extractedBriefSchema } from "@/lib/schemas";
import { fanarChat, extractJson, isFanarConfigured } from "@/lib/fanar";
import { blueprints } from "@/data/blueprints";
import { parseGradeNumber } from "@/lib/utils";

export interface BriefExtractionResult {
  extracted: ExtractedBrief;
  /** Safe structured Fanar JSON after schema parsing, before app normalization. */
  rawExtracted?: ExtractedBrief | null;
  source: "fanar" | "fallback";
  model?: string;
  latencyMs: number;
  note?: string;
}

const SYSTEM_PROMPT = `You are GenBuilders' planning agent. You convert a teacher's or student's STEM build request into a STRICT JSON object describing their constraints.

RULES:
- Output ONLY a single JSON object. No prose, no markdown.
- Extract only constraints that are actually stated or clearly implied. Use null for unknown numeric/boolean values; use [] for unknown lists.
- NEVER invent available materials. Only list materials the user mentions.
- "normalizedTopic" is a short kebab-case topic, e.g. "water-conservation", "energy-automation", "alarm-logic", "general-stem".
- "projectIntent" is one short human sentence summarising what they want.
- "language" is "en" unless the user clearly wrote in Arabic ("ar") or asked for both ("bilingual").
- "missingInfo" lists anything important the user did not specify (e.g. "budget", "grade").

JSON shape:
{
  "mode": "teacher" | "student",
  "grade": string | null,
  "age": number | null,
  "skillLevel": "beginner" | "intermediate" | "advanced",
  "timeMinutes": number | null,
  "budgetQar": number | null,
  "materialsAvailable": string[],
  "noSoldering": boolean,
  "adultSupervisionAvailable": boolean | null,
  "language": "en" | "ar" | "bilingual",
  "learningGoals": string[],
  "normalizedTopic": string,
  "projectIntent": string,
  "missingInfo": string[]
}`;

function buildUserPrompt(input: ProjectBriefInput): string {
  return `Request (free text): "${input.rawRequest}"

Form hints (use these to fill the JSON; the free text may add detail):
- mode: ${input.mode}
- grade: ${input.grade ?? "null"}
- age: ${input.age ?? "null"}
- skillLevel: ${input.skillLevel}
- timeMinutes: ${input.timeMinutes}
- budgetQar: ${input.budgetQar ?? "null"}
- materialsAvailable: ${JSON.stringify(input.materialsAvailable)}
- noSoldering: ${input.noSoldering}
- adultSupervisionAvailable: ${input.adultSupervisionAvailable}
- arabicExplanations requested: ${input.arabicExplanations}
- learningFocus: ${input.learningFocus ?? "null"}

Return the JSON now.`;
}

function canonicalGrade(
  value: string | null | undefined,
  rawRequest: string,
): string | null {
  const combined = [value ?? "", rawRequest].join(" ");
  const match =
    combined.match(/\bgrade\s*(\d{1,2})\b/i) ??
    combined.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s*grade\b/i) ??
    combined.match(/\byear\s*(\d{1,2})\b/i) ??
    (value != null ? String(value).match(/\b(\d{1,2})\b/) : null);
  return match ? `Grade ${Number(match[1])}` : (value ?? null);
}

function normalizedDurationMinutes(
  value: number | null,
  rawRequest: string,
): number | null {
  const text = rawRequest.toLowerCase();
  const range = text.match(
    /\b(\d{1,3})\s*[-\u2013\u2014]\s*(\d{1,3})\s*(?:min|mins|minute|minutes)\b/,
  );
  if (range) return Number(range[2]);
  if (value != null) return value;
  const minutes = text.match(/\b(\d{1,3})\s*(?:min|mins|minute|minutes)\b/);
  if (minutes) return Number(minutes[1]);
  if (/\b(under|less than|within|max(?:imum)?)\s+(?:an|one|1)\s+hour\b/.test(text)) {
    return 60;
  }
  if (/\babout\s+(?:an|one|1)\s+hour\b/.test(text)) return 60;
  return null;
}

function normalizedBudgetQar(
  value: number | null,
  rawRequest: string,
): number | null {
  if (value != null) return value;
  const text = rawRequest.toLowerCase();
  const patterns = [
    /\bbudget(?: is| under| below| less than| up to)?\s*(?:qar|qr|riyal|riyals)?\s*(\d+(?:\.\d+)?)\b/,
    /\b(?:under|below|less than|up to)\s*(?:qar|qr|riyal|riyals)?\s*(\d+(?:\.\d+)?)\s*(?:qar|qr|riyal|riyals)\b/,
    /\b(?:qar|qr|riyal|riyals)\s*(\d+(?:\.\d+)?)\b/,
    /\b(\d+(?:\.\d+)?)\s*(?:qar|qr|riyal|riyals)\b/,
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) return Number(match[1]);
  }
  return null;
}

function normalizedNoSoldering(value: boolean, rawRequest: string): boolean {
  if (/\b(no soldering|without soldering|solder[- ]free|no-solder)\b/i.test(rawRequest)) {
    return true;
  }
  return value;
}

function hasWaterIntent(extracted: ExtractedBrief, rawRequest: string): boolean {
  return /\b(water|moisture|soil|plant|irrigation|sustainability|sustainable)\b/i.test(
    [
      rawRequest,
      extracted.normalizedTopic,
      extracted.projectIntent,
      extracted.learningGoals.join(" "),
    ].join(" "),
  );
}

/**
 * Canonicalize Fanar's valid structured output before deterministic matching.
 * Fanar still understands the brief; this maps equivalent wording into the
 * internal shape GenBuilders uses everywhere else.
 */
export function normalizeExtractedBrief(
  extracted: ExtractedBrief,
  input: ProjectBriefInput,
): ExtractedBrief {
  const topicGuess = deterministicTopic(input.rawRequest);
  const topic =
    extracted.normalizedTopic && extracted.normalizedTopic !== "general-stem"
      ? extracted.normalizedTopic
      : topicGuess.topic;
  const learningGoals = Array.from(
    new Set([
      ...extracted.learningGoals.filter(Boolean),
      ...(hasWaterIntent(extracted, input.rawRequest)
        ? ["water conservation", "sustainability"]
        : []),
      ...(topic === "general-stem" ? [] : topicGuess.goals),
    ]),
  );

  return {
    ...extracted,
    grade: canonicalGrade(extracted.grade, input.rawRequest),
    timeMinutes: normalizedDurationMinutes(
      extracted.timeMinutes,
      input.rawRequest,
    ),
    budgetQar: normalizedBudgetQar(extracted.budgetQar, input.rawRequest),
    noSoldering: normalizedNoSoldering(
      extracted.noSoldering,
      input.rawRequest,
    ),
    normalizedTopic: topic,
    projectIntent:
      extracted.projectIntent.trim() ||
      topicGuess.goals[0] ||
      input.rawRequest.slice(0, 160),
    learningGoals,
  };
}

/** Deterministic topic guess from the request text using blueprint keywords. */
export function deterministicTopic(rawRequest: string): {
  topic: string;
  goals: string[];
} {
  const text = rawRequest.toLowerCase();
  let best = { topic: "general-stem", hits: 0, goals: [] as string[] };
  for (const bp of blueprints) {
    const hits = bp.topicKeywords.filter((k) =>
      text.includes(k.toLowerCase()),
    ).length;
    if (hits > best.hits) {
      best = { topic: bp.topic, hits, goals: bp.learningOutcomes.slice(0, 2) };
    }
  }
  return { topic: best.topic, goals: best.goals };
}

/** Build a deterministic ExtractedBrief from the form input (used as fallback). */
export function fallbackExtract(input: ProjectBriefInput): ExtractedBrief {
  const { topic, goals } = deterministicTopic(input.rawRequest);
  const isArabic = /[\u0600-\u06ff]/.test(input.rawRequest);
  return normalizeExtractedBrief({
    mode: input.mode,
    grade: input.grade ?? null,
    age: input.age ?? null,
    skillLevel: input.skillLevel,
    timeMinutes: input.timeMinutes,
    budgetQar: input.budgetQar ?? null,
    materialsAvailable: input.materialsAvailable,
    noSoldering: input.noSoldering,
    adultSupervisionAvailable: input.adultSupervisionAvailable,
    language: input.arabicExplanations
      ? "bilingual"
      : isArabic
        ? "ar"
        : "en",
    learningGoals: input.learningFocus ? [input.learningFocus, ...goals] : goals,
    normalizedTopic: topic,
    projectIntent: input.rawRequest.slice(0, 160),
    missingInfo: [
      ...(input.budgetQar == null ? ["budget"] : []),
      ...(input.grade == null && input.age == null ? ["grade or age"] : []),
    ],
  }, input);
}

/** Live Fanar brief extraction with a graceful deterministic fallback. */
export async function extractBrief(
  input: ProjectBriefInput,
): Promise<BriefExtractionResult> {
  if (!isFanarConfigured()) {
    return {
      extracted: fallbackExtract(input),
      source: "fallback",
      latencyMs: 0,
      note: "FANAR_API_KEY not set — using deterministic extraction.",
    };
  }

  const res = await fanarChat(
    [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: buildUserPrompt(input) },
    ],
    { temperature: 0, maxTokens: 600 },
  );

  if (!res.ok) {
    return {
      extracted: fallbackExtract(input),
      source: "fallback",
      latencyMs: res.latencyMs,
      note: res.error,
    };
  }

  const parsed = extractJson(res.content);
  const validated = extractedBriefSchema.safeParse(parsed);
  if (!validated.success) {
    return {
      extracted: fallbackExtract(input),
      source: "fallback",
      latencyMs: res.latencyMs,
      note: "Fanar response did not match the schema — used fallback.",
    };
  }

  return {
    extracted: normalizeExtractedBrief(validated.data, input),
    rawExtracted: validated.data,
    source: "fanar",
    model: res.model,
    latencyMs: res.latencyMs,
  };
}

/**
 * Reconcile the Fanar-extracted brief with the explicit form input.
 * Form fields are authoritative for numbers/booleans; topic & goals come from
 * the extraction. Materials are the union of both (never invented).
 */
export function reconcileBrief(
  input: ProjectBriefInput,
  extracted: ExtractedBrief,
): ResolvedBrief {
  const materials = Array.from(
    new Set(
      [...input.materialsAvailable, ...extracted.materialsAvailable]
        .map((m) => m.trim())
        .filter(Boolean),
    ),
  );

  const grade = input.grade ?? extracted.grade ?? null;

  return {
    mode: input.mode,
    rawRequest: input.rawRequest,
    grade,
    gradeNumber: parseGradeNumber(grade),
    age: input.age ?? extracted.age ?? null,
    skillLevel: input.skillLevel,
    timeMinutes: input.timeMinutes,
    budgetQar: input.budgetQar ?? extracted.budgetQar ?? null,
    materialsAvailable: materials,
    noSoldering: input.noSoldering,
    adultSupervisionAvailable: input.adultSupervisionAvailable,
    language: input.arabicExplanations ? "bilingual" : extracted.language,
    arabicExplanations: input.arabicExplanations,
    learningGoals: extracted.learningGoals,
    topic: extracted.normalizedTopic,
    projectIntent: extracted.projectIntent,
  };
}
