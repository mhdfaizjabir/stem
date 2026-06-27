# Evaluation Methodology

GenBuilders uses the manually authored `data/evaluation-cases.v1.json` benchmark. The live runner posts only the natural-language prompt to the running local API. Case IDs, expected blueprints, and expected normalized constraints stay inside the harness.

Fallback is recorded as fallback and never counted as live Fanar success. Hardware compile/simulation is reported separately and only passes when the local CLI command exits successfully.

Run:

```bash
npm run dev
npm run smoke:fanar
npm run smoke:hardware
npm run eval:live
npm run eval:report
```
