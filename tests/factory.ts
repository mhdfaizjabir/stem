import type { ResolvedBrief } from "@/lib/types";

/** Build a ResolvedBrief for tests, with sensible water-saver defaults. */
export function makeBrief(overrides: Partial<ResolvedBrief> = {}): ResolvedBrief {
  return {
    mode: "teacher",
    rawRequest: "Grade 8 project about saving water in 45 minutes, no soldering",
    grade: "Grade 8",
    gradeNumber: 8,
    age: null,
    skillLevel: "beginner",
    timeMinutes: 45,
    budgetQar: 90,
    materialsAvailable: [
      "Arduino Uno",
      "Breadboard",
      "LED",
      "220 ohm resistor",
      "Jumper wires",
      "Soil moisture sensor",
    ],
    noSoldering: true,
    adultSupervisionAvailable: true,
    language: "en",
    arabicExplanations: false,
    learningGoals: ["sensors", "water conservation"],
    topic: "water-conservation",
    projectIntent: "A water-conservation STEM activity",
    ...overrides,
  };
}
