import type {
  Blueprint,
  BlueprintValidation,
  ResolvedBrief,
  ValidationResult,
  ValidationStatus,
} from "@/lib/types";
import { gradeToApproxAge, normaliseMaterial } from "@/lib/utils";
import { checkSafety } from "@/lib/safety";
import { checkBudget, estimateNetCost } from "@/lib/budget";

/* ----------------------------- time ----------------------------- */

export function checkTime(
  brief: ResolvedBrief,
  blueprint: Blueprint,
): ValidationResult {
  const need = blueprint.estimatedMinutes;
  const have = brief.timeMinutes;

  if (need <= have) {
    return {
      check: "time",
      status: "pass",
      reasons: [`Needs about ${need} min; ${have} min available.`],
      data: { need, have },
    };
  }
  if (need <= have * 1.15) {
    return {
      check: "time",
      status: "warning",
      reasons: [
        `Needs about ${need} min, a little more than the ${have} min available — work briskly.`,
      ],
      data: { need, have },
    };
  }
  return {
    check: "time",
    status: "blocked",
    reasons: [`Needs about ${need} min but only ${have} min available.`],
    data: { need, have },
  };
}

/* ----------------------------- age ------------------------------ */

export function checkAge(
  brief: ResolvedBrief,
  blueprint: Blueprint,
): ValidationResult {
  let grade = brief.gradeNumber;
  if (grade == null && brief.age != null) grade = brief.age - 5;

  if (grade == null) {
    return {
      check: "age",
      status: "pass",
      reasons: ["No grade/age given; suitable for most middle-school learners."],
      data: { grade: null, range: [blueprint.gradeMin, blueprint.gradeMax] },
    };
  }

  const { gradeMin, gradeMax } = blueprint;
  if (grade >= gradeMin && grade <= gradeMax) {
    return {
      check: "age",
      status: "pass",
      reasons: [`Grade ${grade} fits the ${gradeMin}–${gradeMax} range.`],
      data: { grade, range: [gradeMin, gradeMax] },
    };
  }
  if (grade < gradeMin - 1) {
    return {
      check: "age",
      status: "blocked",
      reasons: [
        `Designed for grades ${gradeMin}–${gradeMax}; likely too advanced for grade ${grade}.`,
      ],
      data: { grade, range: [gradeMin, gradeMax] },
    };
  }
  if (grade > gradeMax + 1) {
    return {
      check: "age",
      status: "warning",
      reasons: [
        `Aimed at grades ${gradeMin}–${gradeMax}; may be easy for grade ${grade}.`,
      ],
      data: { grade, range: [gradeMin, gradeMax] },
    };
  }
  return {
    check: "age",
    status: "warning",
    reasons: [
      `Grade ${grade} is just outside the ${gradeMin}–${gradeMax} target range.`,
    ],
    data: { grade, range: [gradeMin, gradeMax] },
  };
}

/* --------------------------- materials -------------------------- */

export function checkMaterials(
  brief: ResolvedBrief,
  blueprint: Blueprint,
): ValidationResult {
  // If the learner did not enumerate materials, assume a standard kit.
  if (brief.materialsAvailable.length === 0) {
    return {
      check: "materials",
      status: "pass",
      reasons: [
        "No materials listed — assuming a standard Arduino starter kit. Confirm parts before starting.",
      ],
      data: { missing: [], assumedKit: true },
    };
  }

  const owned = brief.materialsAvailable
    .map(normaliseMaterial)
    .filter((o) => o.length > 1);

  const missing: string[] = [];
  for (const token of blueprint.requiredMaterials) {
    const t = token.toLowerCase();
    const have = owned.some((o) => o.includes(t) || t.includes(o));
    if (!have) {
      // map token to a friendly material name where possible
      const friendly =
        blueprint.materials.find((m) =>
          normaliseMaterial(m.name).includes(t),
        )?.name ?? token;
      missing.push(friendly);
    }
  }

  let status: ValidationStatus = "pass";
  if (missing.length === 1) status = "warning";
  if (missing.length >= 2) status = "blocked";

  const reasons =
    missing.length === 0
      ? ["All required materials appear to be available."]
      : [`Missing required material(s): ${missing.join(", ")}.`];

  return { check: "materials", status, reasons, data: { missing } };
}

/* -------------------------- no-soldering ------------------------ */

export function checkNoSoldering(
  brief: ResolvedBrief,
  blueprint: Blueprint,
): ValidationResult {
  if (brief.noSoldering && !blueprint.noSolderingCompatible) {
    return {
      check: "no-soldering",
      status: "blocked",
      reasons: ["This build needs soldering, but the brief requires none."],
    };
  }
  return {
    check: "no-soldering",
    status: "pass",
    reasons: [
      brief.noSoldering
        ? "No soldering required — uses a breadboard."
        : "Soldering is optional; a breadboard works fine.",
    ],
  };
}

/* ----------------------- supervision ---------------------------- */

export function checkSupervision(
  brief: ResolvedBrief,
  blueprint: Blueprint,
): ValidationResult {
  const age = brief.age ?? gradeToApproxAge(brief.gradeNumber);
  const youngAndUnsupervised =
    blueprint.safety.supervisionRecommended &&
    age != null &&
    age < 11 &&
    !brief.adultSupervisionAvailable;

  if (youngAndUnsupervised) {
    return {
      check: "supervision",
      status: "warning",
      reasons: [
        "Adult supervision is recommended for this age but is not marked available.",
      ],
    };
  }
  return {
    check: "supervision",
    status: "pass",
    reasons: [
      blueprint.safety.supervisionRecommended
        ? "Supervision recommended and acceptable for the stated setup."
        : "No special supervision required.",
    ],
  };
}

/* ----------------------- aggregate ------------------------------ */

function worst(statuses: ValidationStatus[]): ValidationStatus {
  if (statuses.includes("blocked")) return "blocked";
  if (statuses.includes("warning")) return "warning";
  return "pass";
}

/** Run every deterministic check and roll them up into one verdict. */
export function validateBlueprint(
  brief: ResolvedBrief,
  blueprint: Blueprint,
): BlueprintValidation {
  const checks: ValidationResult[] = [
    checkSafety(brief, blueprint),
    checkAge(brief, blueprint),
    checkTime(brief, blueprint),
    checkBudget(brief, blueprint),
    checkMaterials(brief, blueprint),
    checkNoSoldering(brief, blueprint),
    checkSupervision(brief, blueprint),
  ];

  const overall = worst(checks.map((c) => c.status));
  const { net } = estimateNetCost(blueprint, brief);
  const materialsCheck = checks.find((c) => c.check === "materials");
  const missingMaterials =
    (materialsCheck?.data?.missing as string[] | undefined) ?? [];

  return {
    blueprintId: blueprint.id,
    overall,
    checks,
    estimatedCostQar: net,
    estimatedTimeMinutes: blueprint.estimatedMinutes,
    missingMaterials,
    suggestedAlternatives: [],
  };
}
