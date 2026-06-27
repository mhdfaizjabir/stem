#!/usr/bin/env node
/**
 * Generate reproducible docs from the latest real live evaluation artifact.
 * Does not fabricate data. If no live artifact exists, exits non-zero.
 */

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  ROOT,
  generateInsights,
  loadLatestHardwareEvidence,
  loadLatestLiveRun,
  markdownReport,
} from "./evaluation-core.mjs";

const docsDir = path.join(ROOT, "docs", "evaluation");
const run = await loadLatestLiveRun();

if (!run) {
  console.log("eval:report: FAIL - no outputs/evaluation/live/*.json artifact found.");
  process.exitCode = 1;
} else {
  await mkdir(docsDir, { recursive: true });
  const hardware = await loadLatestHardwareEvidence();
  const latestMarkdown = markdownReport(run, hardware);
  const insights = generateInsights(run);

  await writeFile(path.join(docsDir, "latest-live-run.md"), latestMarkdown, "utf8");
  await writeFile(
    path.join(docsDir, "methodology.md"),
    `# Evaluation Methodology

GenBuilders uses the manually authored \`data/evaluation-cases.v1.json\` benchmark. The live runner posts only the natural-language prompt to the running local API. Case IDs, expected blueprints, and expected normalized constraints stay inside the harness.

Fallback is recorded as fallback and never counted as live Fanar success. Hardware compile/simulation is reported separately and only passes when the local CLI command exits successfully.

Run:

\`\`\`bash
npm run dev
npm run smoke:fanar
npm run smoke:hardware
npm run eval:live
npm run eval:report
\`\`\`
`,
    "utf8",
  );
  await writeFile(
    path.join(docsDir, "fanar-insights.md"),
    `# Fanar Insights

Generated from the latest live evaluation artifact: ${run.generatedAt}

${insights
  .map(
    (i, idx) =>
      `${idx + 1}. Evidence: ${i.evidence}\n\n   Limitation: ${i.limitation}\n\n   Recommendation: ${i.recommendation}`,
  )
  .join("\n\n")}
`,
    "utf8",
  );
  await writeFile(
    path.join(docsDir, "human-feedback-template.md"),
    `# Human Feedback Template

No human ratings collected yet.

Use \`/evaluation\` to collect real Arabic and usability feedback, then export JSON or CSV. Do not prepopulate ratings and do not claim validation until at least two real Arabic reviews exist.

## Arabic Review Fields

- reviewer alias or anonymous code
- reviewer role
- case ID
- Arabic naturalness rating, 1-5
- clarity rating, 1-5
- helpfulness rating, 1-5
- technical correctness rating, 1-5
- optional comment
- timestamp

## Usability Study Fields

- user role
- task completion yes/no
- optional time taken in seconds
- difficulty rating, 1-5
- clarity rating, 1-5
- what confused you
- timestamp
`,
    "utf8",
  );

  console.log(`eval:report: PASS - wrote ${path.join(docsDir, "latest-live-run.md")}`);
}
