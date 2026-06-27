import { describe, it, expect } from "vitest";
import {
  estimateBlueprintCost,
  estimateNetCost,
  checkBudget,
} from "@/lib/budget";
import { smartWaterSaver } from "@/data/blueprints";
import { makeBrief } from "./factory";

describe("estimateBlueprintCost", () => {
  it("sums only required materials", () => {
    const cost = estimateBlueprintCost(smartWaterSaver);
    expect(cost).toBeGreaterThan(0);
    // optional cardboard (0 QAR) should not inflate the figure
    expect(cost).toBe(
      smartWaterSaver.materials
        .filter((m) => m.required)
        .reduce((s, m) => s + m.estimatedCostQar, 0),
    );
  });
});

describe("estimateNetCost", () => {
  it("excludes materials the learner already has", () => {
    const owned = makeBrief(); // owns most parts
    const none = makeBrief({ materialsAvailable: [] });
    const ownedCost = estimateNetCost(smartWaterSaver, owned);
    const noneCost = estimateNetCost(smartWaterSaver, none);
    expect(ownedCost.net).toBeLessThan(noneCost.net);
    expect(ownedCost.alreadyHave.length).toBeGreaterThan(0);
  });
});

describe("checkBudget", () => {
  it("passes when net cost is within budget", () => {
    const result = checkBudget(makeBrief({ budgetQar: 90 }), smartWaterSaver);
    expect(result.status).toBe("pass");
  });

  it("passes when no budget is set", () => {
    const result = checkBudget(
      makeBrief({ budgetQar: null }),
      smartWaterSaver,
    );
    expect(result.status).toBe("pass");
  });

  it("blocks when gross cost far exceeds a tiny budget", () => {
    const result = checkBudget(
      makeBrief({ budgetQar: 5, materialsAvailable: [] }),
      smartWaterSaver,
    );
    expect(result.status).toBe("blocked");
  });
});
