import { describe, it, expect } from "vitest";
import { rankBlueprints } from "@/lib/retrieval";
import { scoreQuiz } from "@/lib/scoring";
import { smartWaterSaver } from "@/data/blueprints";
import { makeBrief } from "./factory";

describe("rankBlueprints", () => {
  it("selects Smart Water Saver for a water-conservation brief", () => {
    const ranked = rankBlueprints(makeBrief());
    expect(ranked[0].blueprint.id).toBe("smart-water-saver-v1");
  });

  it("selects Smart Streetlight for a streetlight brief", () => {
    const ranked = rankBlueprints(
      makeBrief({
        rawRequest: "I want a smart streetlight with an LDR and an LED",
        topic: "energy-automation",
        learningGoals: ["light sensing", "energy saving"],
        projectIntent: "an automatic streetlight that turns on in the dark",
        materialsAvailable: [
          "Arduino Uno",
          "LDR",
          "LED",
          "220 ohm resistor",
          "10k ohm resistor",
          "Breadboard",
          "Jumper wires",
        ],
      }),
    );
    expect(ranked[0].blueprint.id).toBe("smart-streetlight-v1");
  });

  it("selects Mini Smart Alarm for an alarm brief", () => {
    const ranked = rankBlueprints(
      makeBrief({
        rawRequest: "a simple alarm project with a button and buzzer",
        topic: "alarm-logic",
        learningGoals: ["button input", "alarm logic"],
        projectIntent: "a simple button-triggered alarm",
        materialsAvailable: [
          "Arduino Uno",
          "Push button",
          "Buzzer",
          "LED",
          "220 ohm resistor",
          "Breadboard",
          "Jumper wires",
        ],
      }),
    );
    expect(ranked[0].blueprint.id).toBe("mini-smart-alarm-v1");
  });

  it("returns candidates sorted by descending score", () => {
    const ranked = rankBlueprints(makeBrief());
    for (let i = 1; i < ranked.length; i++) {
      expect(ranked[i - 1].score).toBeGreaterThanOrEqual(ranked[i].score);
    }
  });
});

describe("scoreQuiz", () => {
  it("scores a perfect set of answers", () => {
    const answers = Object.fromEntries(
      smartWaterSaver.quiz.map((q) => [q.id, q.correctIndex]),
    );
    const result = scoreQuiz(smartWaterSaver, answers);
    expect(result.score).toBe(smartWaterSaver.quiz.length);
    expect(result.percent).toBe(100);
  });

  it("scores partial answers correctly", () => {
    const answers = Object.fromEntries(
      smartWaterSaver.quiz.map((q, i) => [
        q.id,
        i === 0 ? (q.correctIndex + 1) % q.options.length : q.correctIndex,
      ]),
    );
    const result = scoreQuiz(smartWaterSaver, answers);
    expect(result.score).toBe(smartWaterSaver.quiz.length - 1);
  });
});
