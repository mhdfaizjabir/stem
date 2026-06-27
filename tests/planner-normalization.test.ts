import { describe, expect, it, vi } from "vitest";
import type { ExtractedBrief, ProjectBriefInput } from "@/lib/types";
import { normalizeExtractedBrief } from "@/lib/planner";

vi.mock("server-only", () => ({}));

function input(rawRequest: string): ProjectBriefInput {
  return {
    mode: "teacher",
    rawRequest,
    skillLevel: "beginner",
    timeMinutes: 45,
    materialsAvailable: [],
    noSoldering: false,
    adultSupervisionAvailable: true,
    arabicExplanations: false,
    learningFocus: "water conservation",
  };
}

function extracted(overrides: Partial<ExtractedBrief> = {}): ExtractedBrief {
  return {
    mode: "teacher",
    grade: null,
    age: null,
    skillLevel: "beginner",
    timeMinutes: null,
    budgetQar: null,
    materialsAvailable: [],
    noSoldering: false,
    adultSupervisionAvailable: true,
    language: "en",
    learningGoals: [],
    normalizedTopic: "general-stem",
    projectIntent: "",
    missingInfo: [],
    ...overrides,
  };
}

describe("normalizeExtractedBrief", () => {
  it("canonicalizes equivalent water-project wording", () => {
    const normalized = normalizeExtractedBrief(
      extracted({ grade: "8" }),
      input(
        "Create an 8th grade project about plant moisture and saving water, under an hour, budget is 90 riyals, without soldering.",
      ),
    );

    expect(normalized.grade).toBe("Grade 8");
    expect(normalized.timeMinutes).toBe(60);
    expect(normalized.budgetQar).toBe(90);
    expect(normalized.noSoldering).toBe(true);
    expect(normalized.normalizedTopic).toBe("water-conservation");
    expect(normalized.learningGoals.join(" ")).toMatch(/water conservation/);
  });

  it("keeps explicit Fanar values but canonicalizes labels", () => {
    const normalized = normalizeExtractedBrief(
      extracted({
        grade: "Year 8",
        timeMinutes: 45,
        budgetQar: 90,
        noSoldering: true,
        normalizedTopic: "water-conservation",
        projectIntent: "A sustainability irrigation project.",
      }),
      input("Year 8 sustainability project, maximum QAR 90, solder-free."),
    );

    expect(normalized.grade).toBe("Grade 8");
    expect(normalized.timeMinutes).toBe(45);
    expect(normalized.budgetQar).toBe(90);
    expect(normalized.noSoldering).toBe(true);
    expect(normalized.projectIntent).toContain("sustainability");
  });
});
