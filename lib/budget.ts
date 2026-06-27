import type { Blueprint, ResolvedBrief, ValidationResult } from "@/lib/types";
import { normaliseMaterial } from "@/lib/utils";

/** Sum the estimated cost of all REQUIRED materials in QAR. */
export function estimateBlueprintCost(blueprint: Blueprint): number {
  return blueprint.materials
    .filter((m) => m.required)
    .reduce((sum, m) => sum + m.estimatedCostQar, 0);
}

/**
 * Cost the build against the learner's available materials: items they already
 * have are not counted toward the budget.
 */
export function estimateNetCost(
  blueprint: Blueprint,
  brief: ResolvedBrief,
): { gross: number; net: number; alreadyHave: string[] } {
  const owned = brief.materialsAvailable.map(normaliseMaterial);
  let net = 0;
  let gross = 0;
  const alreadyHave: string[] = [];

  for (const m of blueprint.materials) {
    if (!m.required) continue;
    gross += m.estimatedCostQar;
    const mn = normaliseMaterial(m.name);
    const have = owned.some(
      (o) => o.length > 0 && (mn.includes(o) || o.includes(mn)),
    );
    if (have) {
      alreadyHave.push(m.name);
    } else {
      net += m.estimatedCostQar;
    }
  }

  return { gross, net, alreadyHave };
}

export function checkBudget(
  brief: ResolvedBrief,
  blueprint: Blueprint,
): ValidationResult {
  const { gross, net, alreadyHave } = estimateNetCost(blueprint, brief);
  const budget = brief.budgetQar;

  if (budget == null) {
    return {
      check: "budget",
      status: "pass",
      reasons: [`Estimated cost ${gross} QAR (no budget limit set).`],
      data: { gross, net, alreadyHave, budget: null },
    };
  }

  // Compare the net cost (after owned items) to the budget.
  if (net <= budget) {
    return {
      check: "budget",
      status: "pass",
      reasons: [
        `Estimated cost ${net} QAR is within the ${budget} QAR budget.`,
      ],
      data: { gross, net, alreadyHave, budget },
    };
  }

  // Within 20% over → warning, otherwise blocked.
  if (net <= budget * 1.2) {
    return {
      check: "budget",
      status: "warning",
      reasons: [
        `Estimated cost ${net} QAR is slightly over the ${budget} QAR budget.`,
      ],
      data: { gross, net, alreadyHave, budget },
    };
  }

  return {
    check: "budget",
    status: "blocked",
    reasons: [
      `Estimated cost ${net} QAR exceeds the ${budget} QAR budget.`,
    ],
    data: { gross, net, alreadyHave, budget },
  };
}
