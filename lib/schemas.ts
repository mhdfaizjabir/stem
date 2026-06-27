import { z } from "zod";

/**
 * Zod schemas — runtime validation for API boundaries and the strict JSON
 * contract we ask the Fanar planning agent to return.
 */

export const skillLevelSchema = z.enum([
  "beginner",
  "intermediate",
  "advanced",
]);
export const userModeSchema = z.enum(["teacher", "student"]);
export const languageSchema = z.enum(["en", "ar", "bilingual"]);

const nullableStringSchema = z.preprocess((value) => {
  if (value == null) return null;
  return String(value);
}, z.string().nullable());

const nullableIntegerSchema = z.preprocess((value) => {
  if (value == null || value === "") return null;
  if (typeof value === "number") return value;
  if (typeof value === "string") {
    const match = value.match(/\d+/);
    return match ? Number(match[0]) : null;
  }
  return value;
}, z.number().int().nullable());

const nullableNumberSchema = z.preprocess((value) => {
  if (value == null || value === "") return null;
  if (typeof value === "number") return value;
  if (typeof value === "string") {
    const match = value.match(/\d+(?:\.\d+)?/);
    return match ? Number(match[0]) : null;
  }
  return value;
}, z.number().nullable());

const booleanLikeSchema = z.preprocess((value) => {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (["true", "yes", "y", "no soldering", "solder-free"].includes(normalized)) {
      return true;
    }
    if (["false", "no", "n"].includes(normalized)) return false;
  }
  return value;
}, z.boolean());

const nullableBooleanLikeSchema = z.preprocess((value) => {
  if (value == null || value === "") return null;
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (["true", "yes", "y"].includes(normalized)) return true;
    if (["false", "no", "n"].includes(normalized)) return false;
  }
  return value;
}, z.boolean().nullable());

/** Project brief form submission. */
export const projectBriefInputSchema = z.object({
  mode: userModeSchema,
  rawRequest: z.string().min(3, "Please describe what you want to build."),
  grade: z.string().optional(),
  age: z.number().int().min(4).max(99).optional(),
  skillLevel: skillLevelSchema,
  timeMinutes: z.number().int().min(5).max(600),
  budgetQar: z.number().min(0).max(100000).optional(),
  materialsAvailable: z.array(z.string()).default([]),
  noSoldering: z.boolean(),
  adultSupervisionAvailable: z.boolean(),
  arabicExplanations: z.boolean(),
  learningFocus: z.string().optional(),
});

/**
 * Strict structured output we require from the Fanar planning agent.
 * Unknown values must be `null`; materials must not be invented.
 */
export const extractedBriefSchema = z.object({
  mode: userModeSchema,
  grade: nullableStringSchema,
  age: nullableIntegerSchema.refine((value) => value == null || (value >= 3 && value <= 99)),
  skillLevel: skillLevelSchema,
  timeMinutes: nullableIntegerSchema.refine(
    (value) => value == null || (value >= 1 && value <= 600),
  ),
  budgetQar: nullableNumberSchema.refine(
    (value) => value == null || (value >= 0 && value <= 100000),
  ),
  materialsAvailable: z.array(z.string()),
  noSoldering: booleanLikeSchema,
  adultSupervisionAvailable: nullableBooleanLikeSchema,
  language: languageSchema,
  learningGoals: z.array(z.string()),
  normalizedTopic: z.string(),
  projectIntent: z.string(),
  missingInfo: z.array(z.string()),
});

export const tutorRequestSchema = z.object({
  sessionId: z.string(),
  blueprintId: z.string(),
  question: z.string().min(1),
  currentStep: z.number().int().min(0),
  completedSteps: z.array(z.number().int()),
  grade: z.string().nullable().optional(),
  skillLevel: skillLevelSchema,
  materialsAvailable: z.array(z.string()).default([]),
  arabic: z.boolean().default(false),
  projectTitle: z.string().optional(),
  projectSummary: z.string().optional(),
  materialNames: z.array(z.string()).optional(),
  pinMap: z
    .array(
      z.object({
        pin: z.string(),
        connectedTo: z.string(),
        mode: z.string().optional(),
      }),
    )
    .optional(),
  safetyNotes: z.array(z.string()).optional(),
  currentStepText: z.string().optional(),
});

export const diagnoseRequestSchema = z.object({
  blueprintId: z.string(),
  issueId: z
    .enum([
      "led-off",
      "sensor-static",
      "upload-fail",
      "wire-unknown",
      "other",
    ])
    .default("other"),
  description: z.string().default(""),
  arabic: z.boolean().default(false),
  projectTitle: z.string().optional(),
  pinMap: z
    .array(
      z.object({
        pin: z.string(),
        connectedTo: z.string(),
        mode: z.string().optional(),
      }),
    )
    .optional(),
  safetyNotes: z.array(z.string()).optional(),
});

export const assessRequestSchema = z.object({
  blueprintId: z.string(),
  answers: z.record(z.string(), z.number().int().min(0)),
  grade: z.string().nullable().optional(),
  arabic: z.boolean().default(false),
});

const toolCodeSchema = z.object({
  filename: z.string().min(1).default("generated_build.ino"),
  source: z.string().min(1),
});

const toolBoardSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  fqbn: z.string().min(1),
});

const wokwiPartSchema = z.object({
  type: z.string(),
  id: z.string(),
  top: z.number(),
  left: z.number(),
  attrs: z.record(z.string(), z.string()),
});

const wokwiConnectionSchema = z.tuple([
  z.string(),
  z.string(),
  z.string(),
  z.array(z.string()),
]);

const wokwiDiagramSchema = z.object({
  version: z.number(),
  author: z.string(),
  editor: z.string(),
  parts: z.array(wokwiPartSchema),
  connections: z.array(wokwiConnectionSchema),
});

const pricedComponentSchema = z.object({
  componentId: z.string(),
  name: z.string(),
  quantity: z.number().int().min(1),
  unitPriceQar: z.number().min(0),
  source: z.enum(["demo-catalog", "cached", "live"]),
  retailer: z.string().nullable(),
  productUrl: z.string().nullable(),
  fetchedAt: z.number().nullable(),
  substitutes: z.array(z.string()),
});

export const compileRequestSchema = z.object({
  spec: z.object({
    board: toolBoardSchema,
    code: toolCodeSchema,
  }),
});

export const simulateRequestSchema = z.object({
  action: z.enum(["prepare", "run"]).default("prepare"),
  sessionId: z.string().min(1),
  spec: z.object({
    code: toolCodeSchema,
    wokwiDiagram: wokwiDiagramSchema,
  }),
});

export const partsSearchRequestSchema = z.object({
  bom: z.array(pricedComponentSchema).min(1),
});

/**
 * Strict structured output for the Fanar DESIGN agent. Fanar proposes the
 * device behaviour and the component CATEGORIES (as behaviour tags) only — it
 * never chooses pins, wiring, or final code. Those are produced deterministically.
 */
export const designIntentSchema = z.object({
  title: z.string(),
  deviceBehavior: z.string(),
  inputs: z.array(z.string()),
  outputs: z.array(z.string()),
  preferredBoard: z.string().nullable(),
  triggerDescription: z.string(),
  learningOutcomes: z.array(z.string()),
  complexity: z.enum(["simple", "moderate"]),
  safeSimplification: z.string().nullable(),
});

export type DesignIntentDTO = z.infer<typeof designIntentSchema>;

export type ProjectBriefInputDTO = z.infer<typeof projectBriefInputSchema>;
export type ExtractedBriefDTO = z.infer<typeof extractedBriefSchema>;
export type TutorRequestDTO = z.infer<typeof tutorRequestSchema>;
export type DiagnoseRequestDTO = z.infer<typeof diagnoseRequestSchema>;
export type AssessRequestDTO = z.infer<typeof assessRequestSchema>;
export type CompileRequestDTO = z.infer<typeof compileRequestSchema>;
export type SimulateRequestDTO = z.infer<typeof simulateRequestSchema>;
export type PartsSearchRequestDTO = z.infer<typeof partsSearchRequestSchema>;
