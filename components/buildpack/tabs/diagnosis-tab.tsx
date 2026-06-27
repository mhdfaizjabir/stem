"use client";

import * as React from "react";
import {
  Lightbulb,
  Activity,
  Upload,
  Cable,
  Loader2,
  ShieldCheck,
  Camera,
} from "lucide-react";
import type { Blueprint, DiagnosisResponse } from "@/lib/types";
import type { DiagnoseRequestDTO } from "@/lib/schemas";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/field";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type IssueId = DiagnoseRequestDTO["issueId"];

const ISSUES: { id: IssueId; label: string; icon: typeof Lightbulb }[] = [
  { id: "led-off", label: "LED does not turn on", icon: Lightbulb },
  { id: "sensor-static", label: "Sensor values do not change", icon: Activity },
  { id: "upload-fail", label: "Code does not upload", icon: Upload },
  { id: "wire-unknown", label: "I don't know where this wire goes", icon: Cable },
];

const confidenceTone = {
  low: "warn",
  medium: "brand",
  high: "safe",
} as const;

export function DiagnosisTab({ blueprint }: { blueprint: Blueprint }) {
  const [selected, setSelected] = React.useState<IssueId | null>(null);
  const [description, setDescription] = React.useState("");
  const [result, setResult] = React.useState<DiagnosisResponse | null>(null);
  const [loading, setLoading] = React.useState(false);

  async function diagnose(issueId: IssueId) {
    setSelected(issueId);
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/diagnose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          blueprintId: blueprint.id,
          issueId,
          description,
          projectTitle: blueprint.title,
          pinMap: blueprint.wiring.pinMap,
          safetyNotes: [...blueprint.safety.notes, ...blueprint.safety.hazards],
        }),
      });
      setResult((await res.json()) as DiagnosisResponse);
    } catch {
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-1">
        <Card>
          <div className="p-5">
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
              What&apos;s going wrong?
            </h3>
            <div className="space-y-2">
              {ISSUES.map((iss) => (
                <button
                  key={iss.id}
                  onClick={() => diagnose(iss.id)}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors",
                    selected === iss.id
                      ? "border-brand-300 bg-brand-50 text-brand-700"
                      : "border-border text-slate-600 hover:border-brand-200",
                  )}
                >
                  <iss.icon className="h-4 w-4 flex-shrink-0" />
                  {iss.label}
                </button>
              ))}
            </div>
            <div className="mt-4">
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional: describe what you see…"
                rows={2}
              />
              <Button
                variant="secondary"
                size="sm"
                className="mt-2 w-full"
                onClick={() => diagnose(selected ?? "other")}
                disabled={loading}
              >
                Get grounded help
              </Button>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-start gap-2.5 p-4 text-xs text-slate-500">
            <Camera className="mt-0.5 h-4 w-4 flex-shrink-0 text-slate-400" />
            Photo troubleshooting (vision) is planned — the structure is ready,
            but guidance today is rule-based and grounded for safety.
          </div>
        </Card>
      </div>

      <div className="lg:col-span-2">
        <Card className="min-h-[260px]">
          <div className="p-5 sm:p-6">
            {loading ? (
              <div className="flex items-center gap-2 text-sm text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin" /> Checking the verified
                wiring…
              </div>
            ) : result ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={confidenceTone[result.confidence]}>
                    Confidence: {result.confidence}
                  </Badge>
                  {result.teacherCheckRecommended && (
                    <Badge tone="warn">Ask a teacher to confirm</Badge>
                  )}
                  <Badge tone="neutral">Grounded · rule-based</Badge>
                </div>

                <div>
                  <h4 className="text-sm font-semibold text-slate-500">
                    Likely cause
                  </h4>
                  <p className="mt-1 text-slate-700">{result.likelyCause}</p>
                </div>

                <div>
                  <h4 className="mb-2 text-sm font-semibold text-slate-500">
                    Safe next checks
                  </h4>
                  <ol className="space-y-2">
                    {result.safeNextChecks.map((c, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2.5 rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-700"
                      >
                        <span className="grid h-5 w-5 flex-shrink-0 place-items-center rounded-full bg-brand-600 text-xs text-white">
                          {i + 1}
                        </span>
                        {c}
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
                  <ShieldCheck className="mt-0.5 h-4 w-4 flex-shrink-0" />
                  {result.groundedNote}
                </div>
              </div>
            ) : (
              <div className="grid h-full place-items-center py-10 text-center text-sm text-slate-400">
                Pick an issue on the left to get cautious, grounded
                troubleshooting steps.
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
