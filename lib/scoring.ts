import type { AssessResponse, Blueprint, Session } from "@/lib/types";

/** Pure quiz scoring — no Fanar, safe to run on client or server. */
export function scoreQuiz(
  blueprint: Blueprint,
  answers: Record<string, number>,
): Omit<AssessResponse, "feedback" | "feedbackSource"> {
  const perQuestion = blueprint.quiz.map((q) => {
    const selectedIndex = answers[q.id];
    const correct = selectedIndex === q.correctIndex;
    return {
      id: q.id,
      correct,
      selectedIndex: selectedIndex ?? -1,
      correctIndex: q.correctIndex,
      explanation: q.explanation,
    };
  });
  const total = blueprint.quiz.length;
  const score = perQuestion.filter((p) => p.correct).length;
  const percent = total === 0 ? 0 : Math.round((score / total) * 100);
  return { score, total, percent, perQuestion };
}

export function deterministicFeedback(percent: number): string {
  if (percent >= 80)
    return "Excellent — you clearly understand how the sensor, logic, and output work together.";
  if (percent >= 50)
    return "Good progress. Review the questions you missed, especially the role of each component.";
  return "Keep going — revisit the Build Guide and the 'Why this matters' notes, then try again.";
}

export interface TeacherReport {
  project: string;
  blueprintId: string;
  generatedAt: number;
  brief: {
    mode: string;
    grade: string | null;
    skillLevel: string;
    timeMinutes: number;
    budgetQar: number | null;
    topic: string;
    request: string;
  };
  validation: {
    overall: string;
    estimatedCostQar: number;
    estimatedTimeMinutes: number;
    timeBudgetOk: boolean;
    missingMaterials: string[];
  };
  progress: {
    completedSteps: number;
    totalSteps: number;
    percentComplete: number;
  };
  quiz: {
    score: number | null;
    total: number;
    percent: number | null;
  };
  learningOutcomes: string[];
  issuesEncountered: string[];
  suggestedNextProject: string | null;
}

/** Assemble a teacher-facing evidence report from session + blueprint. */
export function buildTeacherReport(
  session: Session,
  blueprint: Blueprint,
): TeacherReport {
  const totalSteps = blueprint.steps.length;
  const completed = session.progress.completedSteps.length;
  const quizScore = session.quiz.score;
  const validation = session.validation;

  const timeBudgetOk =
    validation != null &&
    validation.checks.find((c) => c.check === "time")?.status !== "blocked" &&
    validation.checks.find((c) => c.check === "budget")?.status !== "blocked";

  const issues: string[] = [];
  if (validation) {
    for (const c of validation.checks) {
      if (c.status !== "pass") issues.push(`${c.check}: ${c.reasons[0]}`);
    }
  }

  const next = blueprint.teacherMeta.suggestedNextProjectId ?? null;

  return {
    project: blueprint.title,
    blueprintId: blueprint.id,
    generatedAt: Date.now(),
    brief: {
      mode: session.resolved.mode,
      grade: session.resolved.grade,
      skillLevel: session.resolved.skillLevel,
      timeMinutes: session.resolved.timeMinutes,
      budgetQar: session.resolved.budgetQar,
      topic: session.resolved.topic,
      request: session.resolved.rawRequest,
    },
    validation: {
      overall: validation?.overall ?? "n/a",
      estimatedCostQar: validation?.estimatedCostQar ?? blueprint.estimatedCostQar,
      estimatedTimeMinutes:
        validation?.estimatedTimeMinutes ?? blueprint.estimatedMinutes,
      timeBudgetOk: Boolean(timeBudgetOk),
      missingMaterials: validation?.missingMaterials ?? [],
    },
    progress: {
      completedSteps: completed,
      totalSteps,
      percentComplete:
        totalSteps === 0 ? 0 : Math.round((completed / totalSteps) * 100),
    },
    quiz: {
      score: quizScore,
      total: blueprint.quiz.length,
      percent:
        quizScore == null
          ? null
          : Math.round((quizScore / blueprint.quiz.length) * 100),
    },
    learningOutcomes: blueprint.learningOutcomes,
    issuesEncountered: issues,
    suggestedNextProject: next,
  };
}
