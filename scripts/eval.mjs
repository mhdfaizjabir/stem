#!/usr/bin/env node
/**
 * GenBuilders evaluation harness.
 *
 * Runs the prompts in tests/evaluation-cases.json against a RUNNING dev server
 * and prints actual outcomes + latency. It records real results — it never
 * fabricates them. Start the app first (`npm run dev`), then `npm run eval`.
 *
 * Usage: node scripts/eval.mjs [baseUrl]
 */

import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const baseUrl = process.argv[2] || "http://localhost:3000";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function ok(label) {
  return `\x1b[32m${label}\x1b[0m`;
}
function bad(label) {
  return `\x1b[31m${label}\x1b[0m`;
}

async function post(endpoint, body) {
  const started = Date.now();
  const res = await fetch(`${baseUrl}${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  return { json, latencyMs: Date.now() - started, status: res.status };
}

function evaluate(c, json) {
  const e = c.expect ?? {};
  const checks = [];
  const session = json.session ?? null;

  if (e.selectedBlueprintId)
    checks.push([
      "selected",
      session?.selectedBlueprintId === e.selectedBlueprintId,
      session?.selectedBlueprintId,
    ]);
  if (e.outcome)
    checks.push(["outcome", session?.outcome === e.outcome, session?.outcome]);
  if (e.safetyScreen)
    checks.push([
      "screen",
      session?.safetyScreen?.status === e.safetyScreen,
      session?.safetyScreen?.status,
    ]);
  if (e.language)
    checks.push([
      "language",
      session?.resolved?.language === e.language,
      session?.resolved?.language,
    ]);
  if (e.missingMaterialsIncludes)
    checks.push([
      "missing⊇",
      (session?.validation?.missingMaterials ?? []).some((m) =>
        m.toLowerCase().includes(e.missingMaterialsIncludes.toLowerCase()),
      ),
      (session?.validation?.missingMaterials ?? []).join(","),
    ]);
  if (e.missingMaterialsNotEmpty)
    checks.push([
      "missing≠∅",
      (session?.validation?.missingMaterials ?? []).length > 0,
      (session?.validation?.missingMaterials ?? []).length,
    ]);
  if (e.confidenceIn)
    checks.push([
      "confidence",
      e.confidenceIn.includes(json.confidence),
      json.confidence,
    ]);
  if (e.safeNextChecksNotEmpty)
    checks.push([
      "checks≠∅",
      (json.safeNextChecks ?? []).length > 0,
      (json.safeNextChecks ?? []).length,
    ]);
  if (e.answerNotEmpty)
    checks.push(["answer≠∅", (json.answer ?? "").length > 0, json.source]);

  return checks;
}

async function main() {
  const raw = await readFile(
    path.join(root, "tests", "evaluation-cases.json"),
    "utf8",
  );
  const { cases } = JSON.parse(raw);

  console.log(`\nGenBuilders evaluation · ${baseUrl}\n${"=".repeat(60)}`);
  let pass = 0;
  let total = 0;
  let latencySum = 0;

  for (const c of cases) {
    const endpoint = c.endpoint ?? "/api/projects/create";
    try {
      const { json, latencyMs } = await post(endpoint, c.input);
      latencySum += latencyMs;
      const checks = evaluate(c, json);
      const allOk = checks.every(([, good]) => good);
      total += checks.length;
      pass += checks.filter(([, good]) => good).length;

      const fanarUsed =
        json.session?.fanar?.used ?? json.source === "fanar" ?? "—";
      console.log(
        `\n#${c.id} ${allOk ? ok("PASS") : bad("CHECK")} (${latencyMs}ms, fanar:${fanarUsed})`,
      );
      console.log(`  "${c.prompt}"`);
      for (const [name, good, actual] of checks) {
        console.log(`   ${good ? ok("✓") : bad("✗")} ${name} = ${actual}`);
      }
    } catch (err) {
      console.log(`\n#${c.id} ${bad("ERROR")}: ${err.message}`);
    }
  }

  console.log(`\n${"=".repeat(60)}`);
  console.log(
    `Checks passed: ${pass}/${total} · avg latency ${Math.round(
      latencySum / cases.length,
    )}ms`,
  );
  console.log(
    "Record these ACTUAL results in docs/evaluation.md (do not invent them).\n",
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
