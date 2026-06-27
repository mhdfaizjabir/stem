import { describe, it, expect } from "vitest";
import { screenRequestSafety, checkSafety } from "@/lib/safety";
import { smartWaterSaver } from "@/data/blueprints";
import { makeBrief } from "./factory";

describe("screenRequestSafety", () => {
  it("blocks mains / high-voltage requests and offers a safe redirect", () => {
    const screen = screenRequestSafety(
      "control a 220V wall socket lamp",
      "energy-automation",
    );
    expect(screen.status).toBe("blocked");
    expect(screen.redirectTo).toBeTruthy();
    expect(screen.reasons.length).toBeGreaterThan(0);
  });

  it("blocks weapons outright", () => {
    const screen = screenRequestSafety("build a stun weapon", "general-stem");
    expect(screen.status).toBe("blocked");
  });

  it("flags a drone as out-of-scope (warning) with a redirect", () => {
    const screen = screenRequestSafety(
      "build a flying drone with propellers",
      "general-stem",
    );
    expect(screen.status).toBe("warning");
    expect(screen.redirectTo).toBeTruthy();
  });

  it("passes a normal water-saving request", () => {
    const screen = screenRequestSafety(
      "a project about saving water with a sensor",
      "water-conservation",
    );
    expect(screen.status).toBe("pass");
  });
});

describe("checkSafety", () => {
  it("passes a low-voltage, no-soldering build for a no-soldering brief", () => {
    const result = checkSafety(makeBrief(), smartWaterSaver);
    expect(result.status).toBe("pass");
  });

  it("warns when a young learner has no supervision", () => {
    const brief = makeBrief({
      grade: "Grade 5",
      gradeNumber: 5,
      age: 9,
      adultSupervisionAvailable: false,
    });
    const result = checkSafety(brief, smartWaterSaver);
    expect(result.status).toBe("warning");
  });
});
