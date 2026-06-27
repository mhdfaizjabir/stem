#!/usr/bin/env node

import {
  BENCHMARK_VERSION,
  REQUIRED_GROUP_COUNTS,
  buildProductPayload,
  loadBenchmarkCases,
  validateFixtureSet,
} from "./evaluation-core.mjs";

const benchmark = await loadBenchmarkCases();
const result = validateFixtureSet(benchmark);

console.log(`Benchmark: ${BENCHMARK_VERSION}`);
for (const group of Object.keys(REQUIRED_GROUP_COUNTS)) {
  console.log(`${group}: ${result.counts[group] ?? 0}/${REQUIRED_GROUP_COUNTS[group]}`);
}

let payloadLeak = false;
for (const c of benchmark.cases) {
  const payloadText = JSON.stringify(buildProductPayload(c));
  const expectedText = JSON.stringify(c.expected);
  if (payloadText.includes(c.id) || payloadText.includes(expectedText)) {
    payloadLeak = true;
    result.errors.push(`${c.id}: benchmark id/expected data leaked into product payload`);
  }
}

if (payloadLeak) result.ok = false;

if (!result.ok) {
  console.log("Fixture validation: FAIL");
  for (const err of result.errors) console.log(`- ${err}`);
  process.exitCode = 1;
} else {
  console.log("Fixture validation: PASS");
}
