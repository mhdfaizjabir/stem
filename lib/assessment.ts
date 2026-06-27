import "server-only";
import type { AssessResponse } from "@/lib/types";
import type { AssessRequestDTO } from "@/lib/schemas";
import { getBlueprint } from "@/data/blueprints";
import { scoreQuiz, deterministicFeedback } from "@/lib/scoring";
import { fanarChat, isFanarConfigured } from "@/lib/fanar";

/** Score a quiz and produce learning feedback (Fanar-adapted when available). */
export async function runAssessment(
  req: AssessRequestDTO,
): Promise<AssessResponse> {
  const blueprint = getBlueprint(req.blueprintId);
  if (!blueprint) {
    return {
      score: 0,
      total: 0,
      percent: 0,
      perQuestion: [],
      feedback: "Unknown project — cannot score.",
      feedbackSource: "fallback",
    };
  }

  const scored = scoreQuiz(blueprint, req.answers);
  const fallback = deterministicFeedback(scored.percent);

  if (!isFanarConfigured()) {
    return { ...scored, feedback: fallback, feedbackSource: "fallback" };
  }

  const missed = scored.perQuestion
    .filter((p) => !p.correct)
    .map((p) => blueprint.quiz.find((q) => q.id === p.id)?.question)
    .filter(Boolean);

  const res = await fanarChat(
    [
      {
        role: "system",
        content: `You are an encouraging STEM teacher. Write 2-3 short sentences of feedback for a learner${
          req.grade ? ` in ${req.grade}` : ""
        } based on their quiz result. Focus on the concepts, stay positive and specific. ${
          req.arabic ? "Write in simple Arabic." : "Write in simple English."
        } Plain text only.`,
      },
      {
        role: "user",
        content: `Project: ${blueprint.title}. Score: ${scored.score}/${scored.total} (${scored.percent}%). Topics missed: ${
          missed.length ? missed.join("; ") : "none"
        }.`,
      },
    ],
    { temperature: 0.5, maxTokens: 180 },
  );

  if (res.ok && res.content.trim().length > 0) {
    return {
      ...scored,
      feedback: res.content.trim(),
      feedbackSource: "fanar",
    };
  }

  return { ...scored, feedback: fallback, feedbackSource: "fallback" };
}
