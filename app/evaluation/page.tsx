import path from "node:path";
import { existsSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import { EvaluationDashboard } from "@/components/evaluation/evaluation-dashboard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const liveDir = path.join(process.cwd(), "outputs", "evaluation", "live");
const hardwarePath = path.join(
  process.cwd(),
  "outputs",
  "evaluation",
  "hardware",
  "latest.json",
);

async function readLatestRun() {
  if (!existsSync(liveDir)) return null;
  const files = (await readdir(liveDir))
    .filter((file) => file.endsWith(".json"))
    .sort();
  if (!files.length) return null;
  const latestPath = path.join(liveDir, files[files.length - 1]);
  return JSON.parse(await readFile(latestPath, "utf8"));
}

async function readHardware() {
  if (!existsSync(hardwarePath)) return null;
  return JSON.parse(await readFile(hardwarePath, "utf8"));
}

export default async function EvaluationPage() {
  const run = await readLatestRun();
  const hardware = await readHardware();
  const arabicCaseIds =
    run?.records
      ?.filter((record: { language?: string }) => record.language === "ar")
      .map((record: { caseId: string }) => record.caseId) ?? [];

  const summary = run
    ? {
        generatedAt: run.generatedAt,
        benchmarkVersion: run.benchmarkVersion,
        baseUrl: run.baseUrl,
        model: run.model,
        provider: run.provider,
        metrics: run.metrics,
        failedCases: run.records
          .filter((record: { pass: boolean }) => !record.pass)
          .map(
            (record: {
              caseId: string;
              group: string;
              errorCategory?: string | null;
              source: string;
              selectedBlueprintId?: string | null;
            }) => ({
              caseId: record.caseId,
              group: record.group,
              reason: record.errorCategory ?? "validation failed",
              source: record.source,
              selectedBlueprintId: record.selectedBlueprintId ?? "none",
            }),
          ),
      }
    : null;

  return (
    <EvaluationDashboard
      summary={summary}
      hardware={hardware}
      arabicCaseIds={arabicCaseIds}
    />
  );
}
