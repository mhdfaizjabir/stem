"use client";

import * as React from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Lightbulb,
  Languages,
  ShieldAlert,
  Loader2,
  CircuitBoard,
  Package,
} from "lucide-react";
import type { Blueprint, Session, TutorResponse } from "@/lib/types";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { FanarPill } from "@/components/fanar-pill";
import { cn } from "@/lib/utils";

export function BuildGuideTab({
  session,
  blueprint,
  update,
  onStuck,
}: {
  session: Session;
  blueprint: Blueprint;
  update: (patch: (s: Session) => Session) => void;
  onStuck: () => void;
}) {
  const total = blueprint.steps.length;
  const current = Math.min(
    Math.max(session.progress.currentStep, 1),
    total,
  );
  const step = blueprint.steps[current - 1];
  const completed = session.progress.completedSteps;
  const isDone = completed.includes(current);
  const spec = session.generatedSpec;

  const [showWhy, setShowWhy] = React.useState(false);
  const [explanation, setExplanation] = React.useState<
    (TutorResponse & { lang: string }) | null
  >(null);
  const [loading, setLoading] = React.useState<"en" | "ar" | null>(null);

  function resetStepHelpers() {
    setShowWhy(false);
    setExplanation(null);
  }

  function goto(stepNo: number) {
    resetStepHelpers();
    update((s) => ({
      ...s,
      progress: { ...s.progress, currentStep: stepNo },
    }));
  }

  function completeStep() {
    resetStepHelpers();
    update((s) => {
      const set = new Set(s.progress.completedSteps);
      set.add(current);
      const next = Math.min(current + 1, total);
      return {
        ...s,
        progress: {
          currentStep: next,
          completedSteps: Array.from(set).sort((a, b) => a - b),
        },
      };
    });
  }

  async function explain(arabic: boolean) {
    setLoading(arabic ? "ar" : "en");
    setExplanation(null);
    try {
      const res = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: session.sessionId,
          blueprintId: blueprint.id,
          question: arabic
            ? "اشرح هذه الخطوة ببساطة من فضلك"
            : "Explain this step simply for me.",
          currentStep: current,
          completedSteps: completed,
          grade: session.resolved.grade,
          skillLevel: session.resolved.skillLevel,
          materialsAvailable: session.resolved.materialsAvailable,
          arabic,
          projectTitle: blueprint.title,
          projectSummary: blueprint.shortDescription,
          materialNames: blueprint.materials.map((m) => m.name),
          pinMap: blueprint.wiring.pinMap,
          safetyNotes: [...blueprint.safety.notes, ...blueprint.safety.hazards],
          currentStepText: step.instruction,
        }),
      });
      const data = (await res.json()) as TutorResponse;
      setExplanation({ ...data, lang: arabic ? "ar" : "en" });
    } catch {
      setExplanation(null);
    } finally {
      setLoading(null);
    }
  }

  if (!step) return null;

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      {/* step list */}
      <div className="space-y-5 lg:col-span-1">
        <Card>
          <div className="p-5">
            <div className="mb-3 flex items-center justify-between text-sm">
              <span className="font-semibold text-slate-700">Steps</span>
              <span className="text-slate-400">
                {completed.length}/{total} done
              </span>
            </div>
            <Progress value={Math.round((completed.length / total) * 100)} />
            <ol className="mt-4 space-y-1.5">
              {blueprint.steps.map((s) => {
                const done = completed.includes(s.index);
                const active = s.index === current;
                return (
                  <li key={s.index}>
                    <button
                      onClick={() => goto(s.index)}
                      className={cn(
                        "flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm transition-colors",
                        active
                          ? "bg-brand-50 text-brand-700"
                          : "text-slate-600 hover:bg-slate-50",
                      )}
                    >
                      <span
                        className={cn(
                          "grid h-6 w-6 flex-shrink-0 place-items-center rounded-full text-xs",
                          done
                            ? "bg-emerald-500 text-white"
                            : active
                              ? "bg-brand-600 text-white"
                              : "border border-slate-300 text-slate-400",
                        )}
                      >
                        {done ? <Check className="h-3.5 w-3.5" /> : s.index}
                      </span>
                      <span className="truncate">{s.title}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        </Card>

        {spec && (
          <Card>
            <div className="space-y-4 p-5">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
                  <CircuitBoard className="h-4 w-4" />
                  Resolved circuit
                </h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Badge tone="brand">{spec.board.name}</Badge>
                  {spec.circuit.pinMap.map((pin) => (
                    <Badge key={`${pin.pin}-${pin.connectedTo}`} tone="neutral">
                      {pin.pin}
                    </Badge>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
                  <Package className="h-4 w-4" />
                  Quick parts check
                </h3>
                <ul className="mt-2 space-y-1.5 text-sm text-slate-600">
                  {spec.bom.map((item) => (
                    <li
                      key={item.componentId}
                      className="flex items-start justify-between gap-2"
                    >
                      <span className="min-w-0">{item.name}</span>
                      <span className="flex-shrink-0 text-xs text-slate-400">
                        x{item.quantity}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Card>
        )}
      </div>

      {/* current step */}
      <Card className="lg:col-span-2">
        <div className="p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-brand-500">
              Step {current} of {total} · ~{step.estimatedMinutes} min
            </span>
            {isDone && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
                <Check className="h-3.5 w-3.5" /> Completed
              </span>
            )}
          </div>
          <h3 className="mt-2 text-xl font-semibold">{step.title}</h3>
          <p className="mt-2 text-slate-700">{step.instruction}</p>

          {step.safetyNote && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              <ShieldAlert className="mt-0.5 h-4 w-4 flex-shrink-0" />
              {step.safetyNote}
            </div>
          )}

          {showWhy && (
            <div className="mt-4 rounded-xl border border-brand-100 bg-brand-50/60 p-3 text-sm text-slate-700">
              <span className="font-medium text-brand-700">Why this matters: </span>
              {step.why}
            </div>
          )}

          {explanation && (
            <div
              className="mt-4 rounded-xl border border-border bg-slate-50 p-3 text-sm text-slate-700"
              dir={explanation.lang === "ar" ? "rtl" : "ltr"}
            >
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  {explanation.lang === "ar" ? "شرح بالعربية" : "Explanation"}
                </span>
                <FanarPill
                  mode={explanation.source === "fanar" ? "fanar" : "fallback"}
                />
              </div>
              {explanation.answer}
            </div>
          )}

          <div className="mt-5 flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => setShowWhy((v) => !v)}>
              <Lightbulb className="h-4 w-4" /> Explain why
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => explain(false)}
              disabled={loading !== null}
            >
              {loading === "en" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <HelpCircle className="h-4 w-4" />
              )}
              Explain simply
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => explain(true)}
              disabled={loading !== null}
            >
              {loading === "ar" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Languages className="h-4 w-4" />
              )}
              Explain in Arabic
            </Button>
            <Button variant="ghost" size="sm" onClick={onStuck}>
              I&apos;m stuck
            </Button>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => goto(Math.max(1, current - 1))}
              disabled={current === 1}
            >
              <ChevronLeft className="h-4 w-4" /> Previous
            </Button>
            {current < total ? (
              <Button onClick={completeStep}>
                {isDone ? "Next step" : "I completed this"}
                <ChevronRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button onClick={completeStep} disabled={isDone}>
                <Check className="h-4 w-4" /> Finish build
              </Button>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
