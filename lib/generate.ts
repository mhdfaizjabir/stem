import "server-only";
import type {
  GeneratedProjectSpec,
  GeneratedValidationCheck,
  ResolvedBrief,
  ValidationStatus,
} from "@/lib/types";
import { designIntent } from "@/lib/design";
import { composeCircuit } from "@/lib/circuit";
import { composeCode } from "@/lib/code-composer";
import { buildWokwiDiagram, initialSimulationStatus } from "@/lib/wokwi";
import { priceParts, totalCost } from "@/lib/pricing";
import { compileStatus } from "@/lib/compile";
import { getDesignSeed } from "@/lib/blueprint-design";
import { designIntentForFamily } from "@/lib/build-families";
import type { BuildFamilyId } from "@/lib/types";

export interface GenerationResult {
  spec: GeneratedProjectSpec;
  designSource: "fanar" | "deterministic";
  model?: string;
  latencyMs: number;
}

export interface GenerateOptions {
  /**
   * Anchor the generated engineering spec to a selected verified blueprint.
   * Fanar still designs the prose/intent, but the component family, board, and
   * canonical pins come from the blueprint so every tab stays coherent.
   */
  anchorBlueprintId?: string;
  familyId?: BuildFamilyId;
}

function worst(a: ValidationStatus, b: ValidationStatus): ValidationStatus {
  if (a === "blocked" || b === "blocked") return "blocked";
  if (a === "warning" || b === "warning") return "warning";
  return "pass";
}

/**
 * Run the dynamic engineering pipeline:
 *   Fanar design intent -> deterministic circuit -> code -> wokwi -> pricing -> spec.
 * Never throws; on any issue the deterministic fallbacks still yield a spec.
 */
export async function generateProjectSpec(
  brief: ResolvedBrief,
  options?: GenerateOptions,
): Promise<GenerationResult> {
  const design = await designIntent(brief);
  let intent = design.intent;
  let preferredPins: Record<string, string[]> | undefined;

  if (options?.familyId) {
    intent = designIntentForFamily(options.familyId, brief);
  }

  // Anchor to the selected blueprint: keep Fanar's prose, but force the
  // component family, board, and canonical pins so the spec can never describe
  // a different project than the one the Build Pack selected.
  const seed = options?.anchorBlueprintId
    ? getDesignSeed(options.anchorBlueprintId)
    : undefined;
  if (seed) {
    intent = {
      ...intent,
      inputs: seed.inputs,
      outputs: seed.outputs,
      preferredBoard: seed.defaultBoard,
    };
    preferredPins = seed.preferredPins;
  }

  const circuit = composeCircuit(intent, brief, { preferredPins });
  const code = composeCode(circuit, intent);
  const wokwiDiagram = buildWokwiDiagram(circuit);
  const bom = priceParts(circuit, "demo-catalog");
  const budget = totalCost(bom);

  const checks: GeneratedValidationCheck[] = [...circuit.validation.checks];
  let status = circuit.validation.status;
  if (brief.budgetQar != null) {
    if (budget <= brief.budgetQar) {
      checks.push({
        name: "budget",
        status: "pass",
        detail: `Estimated ${budget} QAR within ${brief.budgetQar} QAR budget.`,
      });
    } else {
      status = worst(status, "warning");
      checks.push({
        name: "budget",
        status: "warning",
        detail: `Estimated ${budget} QAR is over the ${brief.budgetQar} QAR budget - consider substitutes.`,
      });
    }
  }

  const safetyRequirements = Array.from(
    new Set([
      "Low-voltage only (USB or 9V) - no mains power.",
      "No soldering - everything mounts on a breadboard.",
      ...circuit.placed.flatMap((p) => p.component.safeWiring),
    ]),
  );

  const compatibilityWarnings = [...circuit.warnings];
  if (intent.safeSimplification)
    compatibilityWarnings.push(intent.safeSimplification);

  const spec: GeneratedProjectSpec = {
    title: intent.title || "Custom GenBuilders Build",
    learningGoal:
      brief.learningGoals[0] ?? intent.deviceBehavior ?? "Hands-on STEM build",
    grade: brief.grade,
    skillLevel: brief.skillLevel,
    board: {
      id: circuit.board.id,
      name: circuit.board.name,
      fqbn: circuit.board.fqbn,
    },
    deviceBehavior: intent.deviceBehavior,
    circuit: circuit.graph,
    code,
    bom,
    estimatedBudgetQar: budget,
    estimatedMinutes: circuit.estimatedMinutes,
    safetyRequirements,
    compatibilityWarnings,
    validation: { status, checks },
    compile: compileStatus(circuit.board.fqbn),
    simulation: initialSimulationStatus(),
    wokwiDiagram,
    provenance: {
      design: design.source,
      circuit: "deterministic",
      code: "deterministic",
      pricing: "demo-catalog",
    },
  };

  return {
    spec,
    designSource: design.source,
    model: design.model,
    latencyMs: design.latencyMs,
  };
}
