"use client";

import Link from "next/link";
import { Printer, ArrowRight } from "lucide-react";
import type { Blueprint, Session } from "@/lib/types";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { buildTeacherReport } from "@/lib/scoring";
import { getBlueprint } from "@/data/blueprints";

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border/60 py-2.5 last:border-0">
      <span className="text-sm text-slate-500">{label}</span>
      <span className="text-right text-sm font-medium text-slate-800">{value}</span>
    </div>
  );
}

export function TeacherReportTab({
  session,
  blueprint,
}: {
  session: Session;
  blueprint: Blueprint;
}) {
  const report = buildTeacherReport(session, blueprint);
  const next = report.suggestedNextProject
    ? getBlueprint(report.suggestedNextProject)
    : null;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Teacher report</h3>
          <p className="text-sm text-slate-500">
            Learning evidence for {report.project}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => window.print()}
          className="print:hidden"
        >
          <Printer className="h-4 w-4" /> Print / PDF
        </Button>
      </div>

      <Card>
        <div className="p-5 sm:p-6">
          <h4 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-400">
            Brief
          </h4>
          <Row label="Mode" value={report.brief.mode} />
          <Row label="Grade" value={report.brief.grade ?? "—"} />
          <Row label="Skill level" value={report.brief.skillLevel} />
          <Row label="Topic" value={report.brief.topic.replace(/-/g, " ")} />
          <Row label="Request" value={<span className="font-normal">{report.brief.request}</span>} />
        </div>
      </Card>

      <div className="grid gap-5 sm:grid-cols-2">
        <Card>
          <div className="p-5 sm:p-6">
            <h4 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-400">
              Validation
            </h4>
            <Row
              label="Overall"
              value={
                <Badge
                  tone={
                    report.validation.overall === "pass"
                      ? "safe"
                      : report.validation.overall === "warning"
                        ? "warn"
                        : "danger"
                  }
                >
                  {report.validation.overall}
                </Badge>
              }
            />
            <Row label="Est. cost" value={`${report.validation.estimatedCostQar} QAR`} />
            <Row label="Est. time" value={`${report.validation.estimatedTimeMinutes} min`} />
            <Row
              label="Time & budget"
              value={report.validation.timeBudgetOk ? "OK" : "Review"}
            />
            <Row
              label="Missing materials"
              value={
                report.validation.missingMaterials.length
                  ? report.validation.missingMaterials.join(", ")
                  : "None"
              }
            />
          </div>
        </Card>

        <Card>
          <div className="p-5 sm:p-6">
            <h4 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-400">
              Progress & assessment
            </h4>
            <Row
              label="Steps completed"
              value={`${report.progress.completedSteps}/${report.progress.totalSteps} (${report.progress.percentComplete}%)`}
            />
            <Row
              label="Quiz score"
              value={
                report.quiz.score == null
                  ? "Not taken"
                  : `${report.quiz.score}/${report.quiz.total} (${report.quiz.percent}%)`
              }
            />
          </div>
        </Card>
      </div>

      <Card>
        <div className="p-5 sm:p-6">
          <h4 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-400">
            Learning outcomes
          </h4>
          <ul className="space-y-1.5 text-sm text-slate-700">
            {report.learningOutcomes.map((o) => (
              <li key={o}>• {o}</li>
            ))}
          </ul>
        </div>
      </Card>

      {report.issuesEncountered.length > 0 && (
        <Card>
          <div className="p-5 sm:p-6">
            <h4 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-400">
              Issues / notes
            </h4>
            <ul className="space-y-1.5 text-sm text-amber-700">
              {report.issuesEncountered.map((iss) => (
                <li key={iss}>• {iss}</li>
              ))}
            </ul>
          </div>
        </Card>
      )}

      {next && (
        <Link
          href={`/create?blueprint=${next.id}`}
          className="flex items-center justify-between rounded-2xl border border-brand-200 bg-brand-50 p-4 text-sm transition-colors hover:bg-brand-100 print:hidden"
        >
          <span>
            <span className="block text-xs uppercase tracking-wide text-brand-500">
              Suggested next project
            </span>
            <span className="font-semibold text-brand-800">{next.title}</span>
          </span>
          <ArrowRight className="h-5 w-5 text-brand-600" />
        </Link>
      )}
    </div>
  );
}
