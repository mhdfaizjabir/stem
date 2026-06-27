import { describe, it, expect } from "vitest";
import {
  checkTime,
  checkAge,
  checkMaterials,
  checkNoSoldering,
  validateBlueprint,
} from "@/lib/feasibility";
import { smartWaterSaver } from "@/data/blueprints";
import { makeBrief } from "./factory";

describe("checkTime", () => {
  it("passes when there is enough time", () => {
    expect(checkTime(makeBrief({ timeMinutes: 60 }), smartWaterSaver).status).toBe(
      "pass",
    );
  });
  it("blocks when there is far too little time", () => {
    expect(checkTime(makeBrief({ timeMinutes: 10 }), smartWaterSaver).status).toBe(
      "blocked",
    );
  });
});

describe("checkAge", () => {
  it("passes for a grade inside the range", () => {
    expect(
      checkAge(makeBrief({ gradeNumber: 8 }), smartWaterSaver).status,
    ).toBe("pass");
  });
  it("blocks for a much younger learner", () => {
    expect(
      checkAge(makeBrief({ gradeNumber: 2 }), smartWaterSaver).status,
    ).toBe("blocked");
  });
});

describe("checkMaterials", () => {
  it("assumes a standard kit when no materials are listed", () => {
    const result = checkMaterials(
      makeBrief({ materialsAvailable: [] }),
      smartWaterSaver,
    );
    expect(result.status).toBe("pass");
  });

  it("blocks when several required materials are missing", () => {
    const result = checkMaterials(
      makeBrief({ materialsAvailable: ["cardboard", "LED"] }),
      smartWaterSaver,
    );
    expect(result.status).toBe("blocked");
    expect((result.data?.missing as string[]).length).toBeGreaterThanOrEqual(2);
  });

  it("passes when all required materials are present", () => {
    const result = checkMaterials(makeBrief(), smartWaterSaver);
    expect(result.status).toBe("pass");
  });
});

describe("checkNoSoldering", () => {
  it("passes for a breadboard-friendly build", () => {
    expect(
      checkNoSoldering(makeBrief({ noSoldering: true }), smartWaterSaver).status,
    ).toBe("pass");
  });
});

describe("validateBlueprint", () => {
  it("rolls up to an overall pass for the flagship demo brief", () => {
    const v = validateBlueprint(makeBrief(), smartWaterSaver);
    expect(v.overall).toBe("pass");
    expect(v.estimatedTimeMinutes).toBe(smartWaterSaver.estimatedMinutes);
    expect(v.checks.length).toBeGreaterThanOrEqual(6);
  });

  it("is blocked overall when materials are missing", () => {
    const v = validateBlueprint(
      makeBrief({ materialsAvailable: ["cardboard", "LED"] }),
      smartWaterSaver,
    );
    expect(v.overall).toBe("blocked");
    expect(v.missingMaterials.length).toBeGreaterThan(0);
  });
});
