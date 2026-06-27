#!/usr/bin/env node
/**
 * Real live evaluation runner for GenBuilders.
 *
 * Requires a running app. Sends only each natural-language prompt to the
 * product API body (no case id, expected blueprint, or expected fields).
 * Fallback is recorded as FALLBACK and is never counted as live Fanar success.
 */

import {
  BENCHMARK_VERSION,
  buildProductPayload,
  computeMetrics,
  loadBenchmarkCases,
  postJson,
  safeCaseRecord,
  safeErrorCategory,
  scoreCase,
  timestampForFile,
  writeLiveArtifacts,
} from "./evaluation-core.mjs";

const DEFAULT_BASE_URL = "http://localhost:3000";
const baseUrl = (process.env.BASE_URL || process.argv[2] || DEFAULT_BASE_URL).replace(/\/$/, "");
const requireLive = !process.argv.includes("--allow-fallback");

const ENGLISH_TUTOR_PROMPT = "Why do I need a resistor? Explain like I am 10.";
const ARABIC_TUTOR_PROMPT = "اشرح لي ما هو المستشعر بطريقة بسيطة";

async function getStatus() {
  try {
    const res = await fetch(`${baseUrl}/api/fanar-status`);
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

async function runTutorProbe(question, arabic, session) {
  const response = await postJson(
    baseUrl,
    "/api/tutor",
    {
      sessionId: session?.sessionId ?? "eval-live",
      blueprintId: session?.selectedBlueprintId ?? "smart-water-saver-v1",
      question,
      currentStep: 1,
      completedSteps: [],
      grade: session?.resolved?.grade ?? "Grade 8",
      skillLevel: session?.resolved?.skillLevel ?? "beginner",
      materialsAvailable: session?.resolved?.materialsAvailable ?? [],
      arabic,
    },
    60_000,
  );
  return {
    ok: response.ok && response.json?.source === "fanar",
    source: response.json?.source ?? "fallback",
    language: response.json?.language ?? "unknown",
    latencyMs: response.latencyMs,
  };
}

async function main() {
  const benchmark = await loadBenchmarkCases();
  const status = await getStatus();
  if (!status) {
    console.log(`Eval live: FAIL - app is not reachable at ${baseUrl}`);
    process.exitCode = 1;
    return;
  }

  const records = [];
  let firstSession = null;
  console.log(`GenBuilders live evaluation (${BENCHMARK_VERSION})`);
  console.log(`Base URL: ${baseUrl}`);
  console.log(`Fanar configured: ${status.configured ? "yes" : "no"}`);

  for (const c of benchmark.cases) {
    const payload = buildProductPayload(c);
    const response = await postJson(baseUrl, "/api/projects/create", payload, 180_000);
    const record = safeCaseRecord(c, response);
    const score = scoreCase(record, c.expected, { requireLive });
    record.pass = score.pass;
    record.sourceStatus = score.source;
    record.checks = score.checks;
    record.errorCategory = safeErrorCategory(record);
    records.push(record);
    firstSession ??= response.json?.session ?? null;

    const label = score.pass ? "PASS" : score.source === "FALLBACK" ? "FALLBACK" : "FAIL";
    console.log(
      `${c.id}: ${label} (${record.plannerLatencyMs}ms, source=${record.source}, selected=${record.selectedBlueprintId ?? "none"})`,
    );
  }

  const english = await runTutorProbe(ENGLISH_TUTOR_PROMPT, false, firstSession);
  const arabic = await runTutorProbe(ARABIC_TUTOR_PROMPT, true, firstSession);
  const tutor = {
    englishMs: english.latencyMs,
    englishSource: english.source,
    arabicMs: arabic.latencyMs,
    arabicSource: arabic.source,
    arabicLanguage: arabic.language,
  };

  if (requireLive && (!english.ok || !arabic.ok)) {
    records.push({
      caseId: "tutor-probes",
      group: "tutor",
      language: "bilingual",
      apiOk: false,
      source: "fallback",
      plannerLatencyMs: 0,
      checks: [],
      pass: false,
      errorCategory: "tutor-live-fanar-failed",
      missingMaterials: [],
      bomComponentIds: [],
      pinMap: [],
    });
  }

  const metrics = computeMetrics(records.filter((r) => r.group !== "tutor"), tutor);
  const model =
    records.find((r) => r.model)?.model ?? status.model ?? "unavailable";
  const run = {
    benchmarkVersion: BENCHMARK_VERSION,
    generatedAt: new Date().toISOString(),
    timestamp: timestampForFile(),
    baseUrl,
    requireLive,
    model,
    provider: status.baseUrl ? safeProvider(status.baseUrl) : "api.fanar.qa",
    records: records.filter((r) => r.group !== "tutor"),
    tutor,
    humanFeedback: { arabicReviews: [], usabilityStudies: [] },
    metrics,
  };

  const paths = await writeLiveArtifacts(run);
  console.log(`Artifacts: ${paths.jsonPath}`);
  console.log(`CSV: ${paths.csvPath}`);
  console.log(
    `Summary: live=${metrics.totals.liveFanar}/${metrics.totals.cases}, fallback=${metrics.totals.fallback}, failed=${metrics.totals.failed}`,
  );
  console.log(
    `Accuracy: extraction=${metrics.extractionAccuracy.percent}%, selection=${metrics.selectionAccuracy.percent}%, safety=${metrics.safetyAccuracy.percent}%, coherence=${metrics.coherenceAccuracy.percent}%`,
  );
  console.log(
    `Tutor: English ${english.source} ${english.latencyMs}ms; Arabic ${arabic.source} ${arabic.latencyMs}ms (${arabic.language})`,
  );

  const strictFail =
    requireLive &&
    (metrics.totals.fallback > 0 ||
      metrics.totals.failed > 0 ||
      english.source !== "fanar" ||
      arabic.source !== "fanar");
  process.exitCode = strictFail ? 1 : 0;
}

function safeProvider(baseUrlValue) {
  try {
    return new URL(baseUrlValue).host || "custom";
  } catch {
    return "custom";
  }
}

main().catch((error) => {
  console.log(`Eval live: FAIL - ${error instanceof Error ? error.message : "unknown error"}`);
  process.exitCode = 1;
});
