import type {
  Blueprint,
  ResolvedBrief,
  SafetyScreen,
  ValidationResult,
} from "@/lib/types";
import {
  BLOCK_RULES,
  OUT_OF_SCOPE_RULES,
  SUPERVISION_AGE_THRESHOLD,
  type SafetyRule,
} from "@/data/safety-rules";
import { gradeToApproxAge } from "@/lib/utils";

function matchRule(haystack: string, rule: SafetyRule): boolean {
  return rule.keywords.some((kw) => haystack.includes(kw.trim()));
}

/**
 * Screen a raw request BEFORE choosing a blueprint.
 * - BLOCK_RULES → hard block + redirect to a safe alternative.
 * - OUT_OF_SCOPE_RULES → cannot deliver as requested → redirect (warning).
 */
export function screenRequestSafety(
  rawRequest: string,
  topic: string,
): SafetyScreen {
  const haystack = `${rawRequest} ${topic}`.toLowerCase();

  for (const rule of BLOCK_RULES) {
    if (matchRule(haystack, rule)) {
      return {
        status: "blocked",
        reasons: [rule.reason],
        redirectTo: rule.redirectTo,
        redirectMessage: rule.redirectMessage,
      };
    }
  }

  for (const rule of OUT_OF_SCOPE_RULES) {
    if (matchRule(haystack, rule)) {
      return {
        status: "warning",
        reasons: [rule.reason],
        redirectTo: rule.redirectTo,
        redirectMessage: rule.redirectMessage,
      };
    }
  }

  return { status: "pass", reasons: [] };
}

/** Per-blueprint safety validation against the resolved brief. */
export function checkSafety(
  brief: ResolvedBrief,
  blueprint: Blueprint,
): ValidationResult {
  const reasons: string[] = [];
  let status: ValidationResult["status"] = "pass";

  // Voltage must be low for our beginner scope.
  if (blueprint.safety.voltageLevel !== "low") {
    status = "blocked";
    reasons.push("This build is not low-voltage and is outside the safe scope.");
  }

  // No-soldering requirement.
  if (brief.noSoldering && blueprint.safety.requiresSoldering) {
    status = "blocked";
    reasons.push("Requires soldering but the brief asked for no soldering.");
  }

  // Supervision gating for younger learners.
  const age =
    brief.age ?? gradeToApproxAge(brief.gradeNumber) ?? null;
  if (
    blueprint.safety.supervisionRecommended &&
    age != null &&
    age < SUPERVISION_AGE_THRESHOLD &&
    !brief.adultSupervisionAvailable
  ) {
    if (status === "pass") status = "warning";
    reasons.push(
      "Adult supervision is recommended for this age but was not marked available.",
    );
  }

  if (reasons.length === 0) {
    reasons.push("Low-voltage, no mains power, beginner-safe.");
  }

  return {
    check: "safety",
    status,
    reasons,
    data: {
      voltageLevel: blueprint.safety.voltageLevel,
      supervisionRecommended: blueprint.safety.supervisionRecommended,
    },
  };
}
