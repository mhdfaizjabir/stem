"use client";

import * as React from "react";
import { Download, FileJson, ClipboardList } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

type Summary = {
  generatedAt: string;
  benchmarkVersion: string;
  baseUrl: string;
  model: string;
  provider: string;
  metrics: {
    totals: { cases: number; liveFanar: number; fallback: number; failed: number };
    liveFanarPercent: number;
    extractionAccuracy: Metric;
    selectionAccuracy: Metric;
    safetyAccuracy: Metric;
    coherenceAccuracy: Metric;
    plannerLatency: { medianMs: number | null; p95Ms: number | null };
    tutorLatency?: {
      englishMs?: number;
      englishSource?: string;
      arabicMs?: number;
      arabicSource?: string;
      arabicLanguage?: string;
    };
  };
  failedCases: {
    caseId: string;
    group: string;
    reason: string;
    source: string;
    selectedBlueprintId: string;
  }[];
};

type Metric = { passed: number; total: number; percent: number };

type Hardware = {
  arduinoCli?: string;
  arduinoAvrCore?: string;
  wokwiCli?: string;
  wokwiToken?: string;
  compile?: Record<string, string>;
  simulation?: Record<string, string>;
};

type ArabicReview = {
  alias: string;
  role: string;
  caseId: string;
  naturalness: number;
  clarity: number;
  helpfulness: number;
  technicalCorrectness: number;
  comment: string;
  timestamp: string;
};

type UsabilityStudy = {
  role: string;
  task: string;
  completed: boolean;
  timeSeconds: number | null;
  difficulty: number;
  clarity: number;
  confusion: string;
  timestamp: string;
};

const feedbackKey = "genbuilders:evaluation-feedback:v1";

function loadFeedback() {
  if (typeof window === "undefined") {
    return { arabicReviews: [] as ArabicReview[], usabilityStudies: [] as UsabilityStudy[] };
  }
  const raw = window.localStorage.getItem(feedbackKey);
  if (!raw) return { arabicReviews: [], usabilityStudies: [] };
  try {
    const parsed = JSON.parse(raw);
    return {
      arabicReviews: parsed.arabicReviews ?? [],
      usabilityStudies: parsed.usabilityStudies ?? [],
    };
  } catch {
    return { arabicReviews: [], usabilityStudies: [] };
  }
}

function metricTone(metric: Metric) {
  if (metric.percent >= 95) return "safe" as const;
  if (metric.percent >= 80) return "warn" as const;
  return "danger" as const;
}

function download(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function csv(rows: Record<string, unknown>[]) {
  if (!rows.length) return "";
  const headers = Object.keys(rows[0]);
  const cell = (value: unknown) => {
    const s = String(value ?? "");
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers, ...rows.map((row) => headers.map((h) => row[h]))]
    .map((row) => row.map(cell).join(","))
    .join("\n");
}

export function EvaluationDashboard({
  summary,
  hardware,
  arabicCaseIds,
}: {
  summary: Summary | null;
  hardware: Hardware | null;
  arabicCaseIds: string[];
}) {
  const initialFeedback = React.useMemo(() => loadFeedback(), []);
  const [arabicReviews, setArabicReviews] = React.useState<ArabicReview[]>(
    initialFeedback.arabicReviews,
  );
  const [usability, setUsability] = React.useState<UsabilityStudy[]>(
    initialFeedback.usabilityStudies,
  );

  React.useEffect(() => {
    localStorage.setItem(
      feedbackKey,
      JSON.stringify({ arabicReviews, usabilityStudies: usability }),
    );
  }, [arabicReviews, usability]);

  function addArabic(form: FormData) {
    setArabicReviews((items) => [
      ...items,
      {
        alias: String(form.get("alias") || "anonymous"),
        role: String(form.get("role") || "other"),
        caseId: String(form.get("caseId") || arabicCaseIds[0] || "ar-01"),
        naturalness: Number(form.get("naturalness") || 1),
        clarity: Number(form.get("clarity") || 1),
        helpfulness: Number(form.get("helpfulness") || 1),
        technicalCorrectness: Number(form.get("technicalCorrectness") || 1),
        comment: String(form.get("comment") || ""),
        timestamp: new Date().toISOString(),
      },
    ]);
  }

  function addUsability(form: FormData) {
    const timeValue = Number(form.get("timeSeconds") || 0);
    setUsability((items) => [
      ...items,
      {
        role: String(form.get("role") || "other"),
        task: String(form.get("task") || "water-saver"),
        completed: form.get("completed") === "yes",
        timeSeconds: timeValue > 0 ? timeValue : null,
        difficulty: Number(form.get("difficulty") || 1),
        clarity: Number(form.get("clarity") || 1),
        confusion: String(form.get("confusion") || ""),
        timestamp: new Date().toISOString(),
      },
    ]);
  }

  return (
    <main className="min-h-screen bg-grid px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-wide text-brand-600">
              GenBuilders evidence
            </p>
            <h1 className="text-3xl font-semibold tracking-tight">
              Evaluation dashboard
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-600">
              Displays only generated artifacts and locally collected human
              feedback. Empty states mean no evidence has been collected yet.
            </p>
          </div>
          <Badge tone={summary ? "safe" : "warn"}>
            {summary ? "Latest run loaded" : "No live run yet"}
          </Badge>
        </header>

        {summary ? (
          <>
            <section className="grid gap-4 lg:grid-cols-4">
              <MetricCard label="Cases" value={summary.metrics.totals.cases} />
              <MetricCard
                label="Live Fanar"
                value={`${summary.metrics.totals.liveFanar}/${summary.metrics.totals.cases}`}
                detail={`${summary.metrics.liveFanarPercent}%`}
              />
              <MetricCard
                label="Fallback"
                value={summary.metrics.totals.fallback}
              />
              <MetricCard
                label="Failed"
                value={summary.metrics.totals.failed}
              />
            </section>

            <section className="grid gap-4 lg:grid-cols-4">
              <AccuracyCard label="Extraction" metric={summary.metrics.extractionAccuracy} />
              <AccuracyCard label="Selection" metric={summary.metrics.selectionAccuracy} />
              <AccuracyCard label="Safety" metric={summary.metrics.safetyAccuracy} />
              <AccuracyCard label="Coherence" metric={summary.metrics.coherenceAccuracy} />
            </section>

            <Card>
              <div className="grid gap-4 p-5 text-sm sm:grid-cols-2 lg:grid-cols-4">
                <Info label="Generated" value={new Date(summary.generatedAt).toLocaleString()} />
                <Info label="Benchmark" value={summary.benchmarkVersion} />
                <Info label="Model/provider" value={`${summary.model} / ${summary.provider}`} />
                <Info
                  label="Latency"
                  value={`median ${summary.metrics.plannerLatency.medianMs ?? "n/a"} ms; p95 ${summary.metrics.plannerLatency.p95Ms ?? "n/a"} ms`}
                />
                <Info
                  label="English tutor"
                  value={`${summary.metrics.tutorLatency?.englishSource ?? "n/a"} ${summary.metrics.tutorLatency?.englishMs ?? "n/a"} ms`}
                />
                <Info
                  label="Arabic tutor"
                  value={`${summary.metrics.tutorLatency?.arabicSource ?? "n/a"} ${summary.metrics.tutorLatency?.arabicMs ?? "n/a"} ms`}
                />
                <Info label="Base URL" value={summary.baseUrl} />
              </div>
            </Card>

            <Card>
              <div className="p-5">
                <h2 className="mb-3 text-lg font-semibold">Failed cases</h2>
                {summary.failedCases.length ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="text-left text-xs uppercase tracking-wide text-slate-400">
                        <tr>
                          <th className="py-2 pr-4">Case</th>
                          <th className="px-4 py-2">Group</th>
                          <th className="px-4 py-2">Source</th>
                          <th className="px-4 py-2">Selected</th>
                          <th className="py-2 pl-4">Reason</th>
                        </tr>
                      </thead>
                      <tbody>
                        {summary.failedCases.map((item) => (
                          <tr key={item.caseId} className="border-t border-border">
                            <td className="py-2 pr-4 font-medium">{item.caseId}</td>
                            <td className="px-4 py-2">{item.group}</td>
                            <td className="px-4 py-2">{item.source}</td>
                            <td className="px-4 py-2">{item.selectedBlueprintId}</td>
                            <td className="py-2 pl-4">{item.reason}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">No failed cases in the latest artifact.</p>
                )}
              </div>
            </Card>
          </>
        ) : (
          <Card>
            <div className="p-6 text-sm text-slate-600">
              No live evaluation artifact found. Run <code>npm run eval:live</code>{" "}
              and then <code>npm run eval:report</code>.
            </div>
          </Card>
        )}

        <Card>
          <div className="p-5">
            <h2 className="mb-3 text-lg font-semibold">Hardware evidence</h2>
            {hardware ? (
              <div className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                <Info label="Arduino CLI" value={hardware.arduinoCli ?? "unavailable"} />
                <Info label="Arduino AVR core" value={hardware.arduinoAvrCore ?? "unavailable"} />
                <Info label="Wokwi CLI" value={hardware.wokwiCli ?? "unavailable"} />
                <Info label="Wokwi token" value={hardware.wokwiToken ?? "absent"} />
                <Info label="Water compile" value={hardware.compile?.water ?? "UNAVAILABLE"} />
                <Info label="Street compile" value={hardware.compile?.streetlight ?? "UNAVAILABLE"} />
                <Info label="Alarm compile" value={hardware.compile?.alarm ?? "UNAVAILABLE"} />
                <Info label="Street simulation" value={hardware.simulation?.streetlight ?? "UNAVAILABLE"} />
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                No hardware smoke artifact found. Run <code>npm run smoke:hardware</code>.
              </p>
            )}
          </div>
        </Card>

        <section className="grid gap-5 lg:grid-cols-2">
          <FeedbackCard
            title="Arabic review"
            count={arabicReviews.length}
            onJson={() =>
              download("genbuilders-arabic-reviews.json", JSON.stringify(arabicReviews, null, 2), "application/json")
            }
            onCsv={() => download("genbuilders-arabic-reviews.csv", csv(arabicReviews), "text/csv")}
          >
            <form
              action={(form) => addArabic(form)}
              className="grid gap-3 text-sm sm:grid-cols-2"
            >
              <input name="alias" placeholder="Reviewer alias (optional)" className="rounded-lg border border-border px-3 py-2" />
              <select name="role" className="rounded-lg border border-border px-3 py-2">
                <option>student</option>
                <option>teacher</option>
                <option>mentor</option>
                <option>other</option>
              </select>
              <select name="caseId" className="rounded-lg border border-border px-3 py-2">
                {(arabicCaseIds.length ? arabicCaseIds : ["ar-01", "ar-02", "ar-03", "ar-04"]).map((id) => (
                  <option key={id}>{id}</option>
                ))}
              </select>
              <Rating name="naturalness" label="Naturalness" />
              <Rating name="clarity" label="Clarity" />
              <Rating name="helpfulness" label="Helpfulness" />
              <Rating name="technicalCorrectness" label="Technical correctness" />
              <textarea name="comment" placeholder="Optional comment" className="min-h-20 rounded-lg border border-border px-3 py-2 sm:col-span-2" />
              <Button type="submit" className="sm:col-span-2">
                <ClipboardList className="h-4 w-4" /> Save Arabic review
              </Button>
            </form>
          </FeedbackCard>

          <FeedbackCard
            title="Mini usability study"
            count={usability.length}
            onJson={() =>
              download("genbuilders-usability.json", JSON.stringify(usability, null, 2), "application/json")
            }
            onCsv={() => download("genbuilders-usability.csv", csv(usability), "text/csv")}
          >
            <form
              action={(form) => addUsability(form)}
              className="grid gap-3 text-sm sm:grid-cols-2"
            >
              <select name="task" className="rounded-lg border border-border px-3 py-2 sm:col-span-2">
                <option value="water-saver">Create Grade 8 45-minute Water Saver</option>
                <option value="find-wiring">Find exact LED and sensor wiring</option>
                <option value="ask-tutor">Ask tutor for English or Arabic explanation</option>
              </select>
              <select name="role" className="rounded-lg border border-border px-3 py-2">
                <option>student</option>
                <option>teacher</option>
                <option>mentor</option>
                <option>other</option>
              </select>
              <select name="completed" className="rounded-lg border border-border px-3 py-2">
                <option value="yes">Completed</option>
                <option value="no">Not completed</option>
              </select>
              <input name="timeSeconds" type="number" min="0" placeholder="Time seconds (optional)" className="rounded-lg border border-border px-3 py-2" />
              <Rating name="difficulty" label="Difficulty" />
              <Rating name="clarity" label="Clarity" />
              <textarea name="confusion" placeholder="What confused you?" className="min-h-20 rounded-lg border border-border px-3 py-2 sm:col-span-2" />
              <Button type="submit" className="sm:col-span-2">
                <ClipboardList className="h-4 w-4" /> Save usability entry
              </Button>
            </form>
          </FeedbackCard>
        </section>
      </div>
    </main>
  );
}

function MetricCard({ label, value, detail }: { label: string; value: React.ReactNode; detail?: string }) {
  return (
    <Card>
      <div className="p-4">
        <p className="text-xs uppercase tracking-wide text-slate-400">{label}</p>
        <p className="mt-1 text-2xl font-semibold">{value}</p>
        {detail && <p className="text-sm text-slate-500">{detail}</p>}
      </div>
    </Card>
  );
}

function AccuracyCard({ label, metric }: { label: string; metric: Metric }) {
  return (
    <Card>
      <div className="p-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs uppercase tracking-wide text-slate-400">{label}</p>
          <Badge tone={metricTone(metric)}>{metric.percent}%</Badge>
        </div>
        <p className="mt-2 text-sm text-slate-600">
          {metric.passed}/{metric.total} checks passed
        </p>
      </div>
    </Card>
  );
}

function Info({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-1 font-medium text-slate-800">{value}</p>
    </div>
  );
}

function Rating({ name, label }: { name: string; label: string }) {
  return (
    <label className="grid gap-1">
      <span className="text-xs uppercase tracking-wide text-slate-400">{label}</span>
      <select name={name} className="rounded-lg border border-border px-3 py-2" defaultValue="3">
        {[1, 2, 3, 4, 5].map((n) => (
          <option key={n} value={n}>
            {n}
          </option>
        ))}
      </select>
    </label>
  );
}

function FeedbackCard({
  title,
  count,
  onJson,
  onCsv,
  children,
}: {
  title: string;
  count: number;
  onJson: () => void;
  onCsv: () => void;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <div className="space-y-4 p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">{title}</h2>
            <p className="text-sm text-slate-500">
              {count === 0 ? "No human ratings collected yet" : `${count} real submission(s) saved locally`}
            </p>
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onJson}>
              <FileJson className="h-4 w-4" /> JSON
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={onCsv}>
              <Download className="h-4 w-4" /> CSV
            </Button>
          </div>
        </div>
        {children}
      </div>
    </Card>
  );
}
