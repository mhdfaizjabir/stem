import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

import {
  BENCHMARK_VERSION,
  buildProductPayload,
  computeMetrics,
  emptyHumanFeedbackState,
  generateInsights,
  hardwareCountsAsSuccess,
  redactSecrets,
  scoreCase,
  validateFixtureSet,
} from "../scripts/evaluation-core.mjs";

function loadFixture() {
  return JSON.parse(
    readFileSync(
      path.join(process.cwd(), "data", "evaluation-cases.v1.json"),
      "utf8",
    ),
  );
}

function syntheticRecord(overrides = {}) {
  return {
    apiOk: true,
    source: "fanar",
    normalizedExtracted: {
      grade: "Grade 8",
      timeMinutes: 45,
      budgetQar: 90,
      noSoldering: true,
      normalizedTopic: "water-conservation",
      projectIntent: "saving water with a soil moisture sensor",
      learningGoals: ["water conservation", "sustainability"],
    },
    resolved: {
      grade: "Grade 8",
      timeMinutes: 45,
      budgetQar: 90,
      noSoldering: true,
      topic: "water-conservation",
      projectIntent: "saving water",
    },
    selectedBlueprintId: "smart-water-saver-v1",
    outcome: "selected",
    safetyStatus: "pass",
    missingMaterials: [],
    bomComponentIds: ["arduino-uno", "soil-moisture", "led", "breadboard"],
    pinMap: [
      { pin: "A0", connectedTo: "Soil moisture sensor", mode: "INPUT" },
      { pin: "D9", connectedTo: "LED", mode: "OUTPUT" },
    ],
    codeSource: "const int SOIL_PIN = A0;\nconst int LED_PIN = 9;",
    codeTitle: "smart_water_saver.ino",
    checks: [],
    pass: true,
    plannerLatencyMs: 1000,
    ...overrides,
  };
}

describe("Phase 4 evaluation harness", () => {
  it("has exactly 30 manually authored benchmark cases across the required groups", () => {
    const fixture = loadFixture();
    const validation = validateFixtureSet(fixture);

    expect(fixture.version).toBe(BENCHMARK_VERSION);
    expect(validation.ok).toBe(true);
    expect(validation.counts).toEqual({
      "standard-valid": 12,
      normalization: 6,
      arabic: 4,
      "missing-materials": 4,
      "unsafe-impossible": 4,
    });
  });

  it("does not send case IDs or expected answers to the product pipeline", () => {
    const fixture = loadFixture();
    for (const c of fixture.cases) {
      const payload = buildProductPayload(c);
      const payloadText = JSON.stringify(payload);
      expect(payload.rawRequest).toBe(c.prompt);
      expect(payloadText).not.toContain(c.id);
      expect(payloadText).not.toContain(c.expected?.behavior?.blueprintId ?? "__none__");
      expect(payloadText).not.toContain(c.expected?.rationale);
    }
  });

  it("does not count fallback as live Fanar success in strict scoring", () => {
    const expected = {
      normalizedConstraints: {
        gradeNumber: 8,
        maxDurationMinutes: 45,
        maxBudgetQar: 90,
        noSoldering: true,
        intentKeywords: ["water"],
      },
      behavior: { type: "select", blueprintId: "smart-water-saver-v1" },
      safetyResult: "pass",
      components: ["soil-moisture", "led"],
      missingMaterialsIncludes: [],
    };
    const scored = scoreCase(syntheticRecord({ source: "fallback" }), expected);

    expect(scored.source).toBe("FALLBACK");
    expect(scored.pass).toBe(false);
  });

  it("does not count unavailable hardware as a successful compile or simulation", () => {
    expect(hardwareCountsAsSuccess("unavailable")).toBe(false);
    expect(hardwareCountsAsSuccess("ready-only")).toBe(false);
    expect(hardwareCountsAsSuccess("passed")).toBe(true);
    expect(hardwareCountsAsSuccess("PASS")).toBe(true);
  });

  it("starts with no human ratings by default", () => {
    expect(emptyHumanFeedbackState()).toEqual({
      arabicReviews: [],
      usabilityStudies: [],
    });
  });

  it("computes metrics from synthetic records", () => {
    const good = syntheticRecord({ checks: [{ name: "behavior", pass: true }] });
    const bad = syntheticRecord({
      source: "fallback",
      pass: false,
      checks: [{ name: "behavior", pass: false }],
    });
    const metrics = computeMetrics([good, bad]);

    expect(metrics.totals.cases).toBe(2);
    expect(metrics.totals.liveFanar).toBe(1);
    expect(metrics.totals.fallback).toBe(1);
    expect(metrics.selectionAccuracy.percent).toBe(50);
  });

  it("generates recommendations only when evidence thresholds are met", () => {
    const run = {
      metrics: {
        rawNormalizationDifferenceCount: 2,
        plannerLatency: { p95Ms: 12000 },
        totals: { fallback: 1, cases: 30 },
      },
      humanFeedback: { arabicReviews: [] },
    };
    const insights = generateInsights(run);
    const text = insights.map((i: { recommendation: string }) => i.recommendation).join(" ");

    expect(text).toContain("schema-constrained");
    expect(text).toContain("lower-latency");
    expect(text).toContain("Collect at least two Arabic reviews");
  });

  it("redacts secret-looking values before reports can include them", () => {
    const redacted = redactSecrets(
      "FANAR_API_KEY=abc123 authorization: Bearer secret-token WOKWI_CLI_TOKEN=tok",
    );

    expect(redacted).not.toContain("abc123");
    expect(redacted).not.toContain("secret-token");
    expect(redacted).not.toContain("tok");
    expect(redacted).toContain("[redacted]");
  });
});
