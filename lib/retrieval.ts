import type { Blueprint, RankedCandidate, ResolvedBrief } from "@/lib/types";
import { blueprints, getBlueprint } from "@/data/blueprints";
import { validateBlueprint } from "@/lib/feasibility";

export { getBlueprint };

interface ScoreBreakdown {
  score: number;
  reasons: string[];
}

function scoreBlueprint(
  brief: ResolvedBrief,
  blueprint: Blueprint,
): ScoreBreakdown {
  let score = 0;
  const reasons: string[] = [];

  const text = [
    brief.rawRequest,
    brief.topic,
    brief.projectIntent,
    brief.learningGoals.join(" "),
  ]
    .join(" ")
    .toLowerCase();

  // Topic keyword overlap (the primary signal).
  let keywordHits = 0;
  for (const kw of blueprint.topicKeywords) {
    if (text.includes(kw.toLowerCase())) keywordHits += 1;
  }
  if (keywordHits > 0) {
    const kwScore = Math.min(keywordHits * 9, 45);
    score += kwScore;
    reasons.push(
      `Matches your topic (${keywordHits} keyword${keywordHits > 1 ? "s" : ""}).`,
    );
  }

  // Normalised topic match.
  if (brief.topic && blueprint.topic.includes(brief.topic.split("-")[0])) {
    score += 8;
  }

  // Grade fit.
  const grade = brief.gradeNumber ?? (brief.age != null ? brief.age - 5 : null);
  if (grade != null) {
    if (grade >= blueprint.gradeMin && grade <= blueprint.gradeMax) {
      score += 15;
      reasons.push(`Right level for grade ${grade}.`);
    } else if (
      grade >= blueprint.gradeMin - 1 &&
      grade <= blueprint.gradeMax + 1
    ) {
      score += 5;
    } else {
      score -= 18;
    }
  }

  // Skill level.
  if (blueprint.skillLevel === brief.skillLevel) {
    score += 8;
    reasons.push(`Suits a ${brief.skillLevel} skill level.`);
  } else if (brief.skillLevel === "beginner" && blueprint.skillLevel !== "beginner") {
    score -= 6;
  }

  // Time fit.
  if (blueprint.estimatedMinutes <= brief.timeMinutes) {
    score += 10;
    reasons.push(`Fits in ${brief.timeMinutes} minutes.`);
  } else {
    score -= 12;
  }

  // No-soldering preference.
  if (brief.noSoldering && blueprint.noSolderingCompatible) {
    score += 5;
    reasons.push("No soldering needed.");
  }

  return { score, reasons };
}

/**
 * Rank every blueprint for a resolved brief. Validation results are folded into
 * the score so safe, feasible builds rise to the top. Returns a sorted list.
 */
export function rankBlueprints(brief: ResolvedBrief): RankedCandidate[] {
  const candidates: RankedCandidate[] = blueprints.map((blueprint) => {
    const { score, reasons } = scoreBlueprint(brief, blueprint);
    const validation = validateBlueprint(brief, blueprint);

    // Validation shapes the final score.
    let adjusted = score;
    if (validation.overall === "blocked") adjusted -= 60;
    if (validation.overall === "warning") adjusted -= 12;

    return {
      blueprint,
      score: adjusted,
      matchReasons: reasons,
      validation,
    };
  });

  return candidates.sort((a, b) => b.score - a.score);
}

/** Map blueprint ids to short titles for alternative suggestions. */
export function alternativesExcept(
  excludeId: string,
  limit = 2,
): { blueprintId: string; title: string }[] {
  return blueprints
    .filter((b) => b.id !== excludeId)
    .slice(0, limit)
    .map((b) => ({ blueprintId: b.id, title: b.title }));
}
