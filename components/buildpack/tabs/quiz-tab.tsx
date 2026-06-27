"use client";

import * as React from "react";
import { Check, X, Loader2, RotateCcw, Award } from "lucide-react";
import type { AssessResponse, Blueprint, Session } from "@/lib/types";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FanarPill } from "@/components/fanar-pill";
import { cn } from "@/lib/utils";

export function QuizTab({
  session,
  blueprint,
  update,
}: {
  session: Session;
  blueprint: Blueprint;
  update: (patch: (s: Session) => Session) => void;
}) {
  const [answers, setAnswers] = React.useState<Record<string, number>>(
    session.quiz.answers ?? {},
  );
  const [result, setResult] = React.useState<AssessResponse | null>(null);
  const [loading, setLoading] = React.useState(false);

  const allAnswered = blueprint.quiz.every((q) => q.id in answers);

  async function submit() {
    if (session.generatedSpec) {
      const perQuestion = blueprint.quiz.map((q) => {
        const selectedIndex = answers[q.id] ?? -1;
        return {
          id: q.id,
          correct: selectedIndex === q.correctIndex,
          selectedIndex,
          correctIndex: q.correctIndex,
          explanation: q.explanation,
        };
      });
      const score = perQuestion.filter((q) => q.correct).length;
      const data: AssessResponse = {
        score,
        total: blueprint.quiz.length,
        percent:
          blueprint.quiz.length === 0
            ? 0
            : Math.round((score / blueprint.quiz.length) * 100),
        perQuestion,
        feedback:
          score === blueprint.quiz.length
            ? "Strong work. Your answers match the active resolved build."
            : "Review the current wiring, code, and safety notes, then try again.",
        feedbackSource: "fallback",
      };
      setResult(data);
      update((s) => ({
        ...s,
        quiz: { answers, score: data.score, completedAt: Date.now() },
      }));
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/assess", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          blueprintId: blueprint.id,
          answers,
          grade: session.resolved.grade,
          arabic: session.resolved.arabicExplanations,
        }),
      });
      const data = (await res.json()) as AssessResponse;
      setResult(data);
      update((s) => ({
        ...s,
        quiz: { answers, score: data.score, completedAt: Date.now() },
      }));
    } catch {
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setAnswers({});
    setResult(null);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {result && (
        <Card>
          <div className="flex flex-col items-center gap-3 p-6 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-gradient text-white">
              <Award className="h-7 w-7" />
            </span>
            <div>
              <p className="text-3xl font-bold">
                {result.score}/{result.total}
              </p>
              <p className="text-sm text-slate-500">{result.percent}% correct</p>
            </div>
            <div className="flex items-center gap-2">
              <p className="max-w-md text-sm text-slate-600">{result.feedback}</p>
            </div>
            <FanarPill mode={result.feedbackSource === "fanar" ? "fanar" : "fallback"} />
          </div>
        </Card>
      )}

      {blueprint.quiz.map((q, qi) => {
        const selected = answers[q.id];
        const graded = result?.perQuestion.find((p) => p.id === q.id);
        return (
          <Card key={q.id}>
            <div className="p-5 sm:p-6">
              <p className="font-medium text-slate-800">
                {qi + 1}. {q.question}
              </p>
              <div className="mt-3 space-y-2">
                {q.options.map((opt, oi) => {
                  const isSelected = selected === oi;
                  const isCorrect = graded && oi === graded.correctIndex;
                  const isWrongPick =
                    graded && isSelected && oi !== graded.correctIndex;
                  return (
                    <button
                      key={oi}
                      disabled={Boolean(result)}
                      onClick={() => setAnswers((a) => ({ ...a, [q.id]: oi }))}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors",
                        isCorrect
                          ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                          : isWrongPick
                            ? "border-rose-300 bg-rose-50 text-rose-700"
                            : isSelected
                              ? "border-brand-300 bg-brand-50 text-brand-700"
                              : "border-border text-slate-600 hover:border-brand-200",
                      )}
                    >
                      {opt}
                      {isCorrect && <Check className="h-4 w-4" />}
                      {isWrongPick && <X className="h-4 w-4" />}
                    </button>
                  );
                })}
              </div>
              {graded && (
                <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-600">
                  {q.explanation}
                </p>
              )}
            </div>
          </Card>
        );
      })}

      <div className="flex justify-end gap-2">
        {result ? (
          <Button variant="outline" onClick={reset}>
            <RotateCcw className="h-4 w-4" /> Try again
          </Button>
        ) : (
          <Button onClick={submit} disabled={!allAnswered || loading}>
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Scoring…
              </>
            ) : (
              "Submit answers"
            )}
          </Button>
        )}
      </div>
    </div>
  );
}
