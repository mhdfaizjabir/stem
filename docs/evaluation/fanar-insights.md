# Fanar Insights

Generated from the latest live evaluation artifact: 2026-06-27T05:31:02.541Z

1. Evidence: 25 cases had raw Fanar fields that differed from canonical normalized fields.

   Limitation: Fanar usually captured the meaning, but field formatting can vary.

   Recommendation: Add stronger schema-constrained output or native tool-calling for canonical Grade/time/budget fields.

2. Evidence: Planner p95 latency was 14660 ms.

   Limitation: Accurate planning may feel slow in a live classroom workflow.

   Recommendation: Use streaming planning states or a lower-latency structured-planning mode for brief extraction.

3. Evidence: 2 of 30 planner calls used fallback.

   Limitation: Fallback preserves safety but is not live Fanar evidence.

   Recommendation: Improve uptime/retry handling and surface provider availability before classroom demos.

4. Evidence: 0 Arabic human review submissions collected.

   Limitation: Arabic quality has not been human-validated yet.

   Recommendation: Collect at least two Arabic reviews before claiming Arabic naturalness or classroom readiness.
