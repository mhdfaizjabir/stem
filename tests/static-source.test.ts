import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const GENERIC_BUILD_PACK_FILES = [
  "app/project/page.tsx",
  "components/buildpack/build-pack-view.tsx",
  "components/buildpack/build-pack-header.tsx",
  "components/buildpack/tabs/overview-tab.tsx",
  "components/buildpack/tabs/materials-tab.tsx",
  "components/buildpack/tabs/build-guide-tab.tsx",
  "components/buildpack/tabs/wiring-tab.tsx",
  "components/buildpack/tabs/code-tab.tsx",
  "components/buildpack/tabs/tutor-tab.tsx",
  "components/buildpack/tabs/diagnosis-tab.tsx",
  "components/buildpack/tabs/quiz-tab.tsx",
  "components/buildpack/tabs/teacher-report-tab.tsx",
  "lib/dynamic-blueprint.ts",
];

describe("generic Build Pack source", () => {
  it("does not hardcode Water Saver-only rendering values", () => {
    const forbidden = /\b(smart-water-saver-v1|Smart Water Saver|soil moisture sensor|SOIL_PIN|const int LED_PIN = 9|Arduino A0|Arduino D9)\b/i;
    for (const file of GENERIC_BUILD_PACK_FILES) {
      const source = readFileSync(file, "utf8");
      expect(source, `${file} contains a fixed project value`).not.toMatch(forbidden);
    }
  });
});
