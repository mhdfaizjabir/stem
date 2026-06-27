import "server-only";
import type {
  Blueprint,
  BlueprintValidation,
  BuildPack,
  RankedCandidate,
  ResolvedBrief,
  SatisfiedConstraint,
} from "@/lib/types";
import { fanarChat, isFanarConfigured } from "@/lib/fanar";

function labelForCheck(check: string): string {
  const map: Record<string, string> = {
    safety: "Safety",
    age: "Age / grade",
    time: "Time",
    budget: "Budget",
    materials: "Materials",
    "no-soldering": "No soldering",
    supervision: "Supervision",
    feasibility: "Feasibility",
  };
  return map[check] ?? check;
}

export function satisfiedConstraints(
  validation: BlueprintValidation,
): SatisfiedConstraint[] {
  return validation.checks.map((c) => ({
    label: labelForCheck(c.check),
    value: c.reasons[0] ?? "",
    status: c.status,
  }));
}

export function whyChosen(
  candidate: RankedCandidate,
  brief: ResolvedBrief,
): string[] {
  const reasons = [...candidate.matchReasons];
  if (reasons.length === 0) {
    reasons.push("Closest verified match to your request.");
  }
  if (brief.topic && brief.topic !== "general-stem") {
    reasons.unshift(
      `Aligned with your learning topic: ${brief.topic.replace(/-/g, " ")}.`,
    );
  }
  reasons.push(
    `Verified blueprint — wiring, code and safety are tested, not generated.`,
  );
  return Array.from(new Set(reasons));
}

function deterministicIntro(
  blueprint: Blueprint,
  brief: ResolvedBrief,
): string {
  const who = brief.grade ? `For ${brief.grade} learners` : "For your learners";
  return `${who}: ${blueprint.shortDescription} It takes about ${blueprint.estimatedMinutes} minutes, needs no soldering, and runs on safe low voltage.`;
}

/** Best-effort Fanar adaptation of the intro paragraph (prose only). */
async function adaptIntro(
  blueprint: Blueprint,
  brief: ResolvedBrief,
): Promise<{ intro: string; source: "fanar" | "blueprint" }> {
  const fallback = deterministicIntro(blueprint, brief);
  if (!isFanarConfigured()) return { intro: fallback, source: "blueprint" };

  const gradeText = brief.grade ?? "middle school";
  const res = await fanarChat(
    [
      {
        role: "system",
        content:
          "You write a short, warm 2-sentence project introduction for a STEM build. Do NOT mention specific pins, wiring, or code. Keep it age-appropriate and motivating. Output plain text only.",
      },
      {
        role: "user",
        content: `Project: ${blueprint.title} — ${blueprint.shortDescription}\nLearner: ${gradeText}, ${brief.skillLevel}.\nLearning goals: ${brief.learningGoals.join(", ") || "general STEM"}.\nWrite the intro.`,
      },
    ],
    { temperature: 0.5, maxTokens: 160 },
  );

  if (res.ok && res.content.trim().length > 0) {
    return { intro: res.content.trim(), source: "fanar" };
  }
  return { intro: fallback, source: "blueprint" };
}

export async function composeBuildPack(
  candidate: RankedCandidate,
  brief: ResolvedBrief,
  extra?: { selectionReason?: string; adaptations?: string[] },
): Promise<BuildPack> {
  const { blueprint, validation } = candidate;
  const { intro, source } = await adaptIntro(blueprint, brief);

  return {
    blueprintId: blueprint.id,
    title: blueprint.title,
    tagline: blueprint.tagline,
    intro,
    introSource: source,
    whyChosen: whyChosen(candidate, brief),
    satisfiedConstraints: satisfiedConstraints(validation),
    selectionReason: extra?.selectionReason ?? whyChosen(candidate, brief)[0],
    adaptations: extra?.adaptations ?? [],
  };
}
