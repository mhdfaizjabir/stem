import type { Blueprint, ResolvedBrief, SafetyScreen } from "@/lib/types";
import { getBlueprint } from "@/data/blueprints";
import { BLUEPRINT_DESIGN } from "@/lib/blueprint-design";
import { rankBlueprints } from "@/lib/retrieval";

/**
 * Topic-dominant base-blueprint selection.
 *
 * The explicit topic a user asks for MUST win. Previously a "streetlight"
 * request could be silently swapped for the Mini Smart Alarm because the
 * streetlight blueprint lost feasibility points on time. That produced an
 * incoherent Build Pack. Here, a strong keyword-family match decides the base
 * build; constraint failures become warnings (surfaced by the validators), not
 * a different project. Safety redirects still dominate everything.
 */

export interface BaseSelection {
  blueprint: Blueprint;
  reason: string;
  /** True when chosen by a strong topic-keyword family (not a fallback rank). */
  matchedFamily: boolean;
}

export interface TopicClassification {
  blueprintId: string | null;
  hits: number;
}

function searchText(brief: ResolvedBrief): string {
  return [
    brief.rawRequest,
    brief.topic,
    brief.projectIntent,
    brief.learningGoals.join(" "),
  ]
    .join(" ")
    .toLowerCase();
}

/** Classify a brief into the best-matching base blueprint by keyword family. */
export function classifyBaseBlueprint(brief: ResolvedBrief): TopicClassification {
  const text = searchText(brief);
  let best: TopicClassification = { blueprintId: null, hits: 0 };
  for (const seed of Object.values(BLUEPRINT_DESIGN)) {
    let hits = 0;
    for (const kw of seed.matchKeywords) {
      if (text.includes(kw)) hits += 1;
    }
    if (hits > best.hits) best = { blueprintId: seed.blueprintId, hits };
  }
  return best;
}

/**
 * Pick the single verified base blueprint for this brief.
 * Safety screen (block/redirect) > strong topic family > feasibility ranking.
 */
export function selectBaseBlueprint(
  brief: ResolvedBrief,
  screen: SafetyScreen,
): BaseSelection {
  if (screen.status !== "pass" && screen.redirectTo) {
    const redirect = getBlueprint(screen.redirectTo);
    if (redirect) {
      return {
        blueprint: redirect,
        reason:
          screen.redirectMessage ??
          "Redirected to the closest safe verified build.",
        matchedFamily: false,
      };
    }
  }

  const { blueprintId, hits } = classifyBaseBlueprint(brief);
  if (blueprintId && hits > 0) {
    const blueprint = getBlueprint(blueprintId);
    if (blueprint) {
      return {
        blueprint,
        reason: `Matched your topic with ${hits} strong keyword${
          hits > 1 ? "s" : ""
        } → the verified ${blueprint.title}.`,
        matchedFamily: true,
      };
    }
  }

  const ranked = rankBlueprints(brief);
  return {
    blueprint: ranked[0].blueprint,
    reason: `No single topic dominated, so the closest verified match (${ranked[0].blueprint.title}) was chosen by feasibility ranking.`,
    matchedFamily: false,
  };
}
