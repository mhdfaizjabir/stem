import { beforeAll, describe, expect, it, vi } from "vitest";
import type { ProjectBriefInput, Session } from "@/lib/types";

vi.mock("server-only", () => ({}));

let runOrchestrator: typeof import("@/lib/orchestrator").runOrchestrator;

beforeAll(async () => {
  ({ runOrchestrator } = await import("@/lib/orchestrator"));
});

function input(rawRequest: string, patch: Partial<ProjectBriefInput> = {}): ProjectBriefInput {
  return {
    mode: "student",
    rawRequest,
    grade: undefined,
    skillLevel: "beginner",
    timeMinutes: 60,
    budgetQar: undefined,
    materialsAvailable: [],
    noSoldering: false,
    adultSupervisionAvailable: true,
    arabicExplanations: false,
    learningFocus: undefined,
    ...patch,
  };
}

function textOf(session: Session): string {
  return JSON.stringify({
    title: session.generatedSpec?.title,
    family: session.resolvedFamilyName,
    bom: session.generatedSpec?.bom,
    pins: session.generatedSpec?.circuit.pinMap,
    parts: session.generatedSpec?.circuit.parts,
    code: session.generatedSpec?.code.source,
    guide: session.generatedSpec ? session.buildPack?.adaptations : null,
  }).toLowerCase();
}

describe("dynamic project engine", () => {
  it("resolves an electric motor fan without Water Saver leakage or direct motor wiring", async () => {
    const session = await runOrchestrator(
      input("A fan using electric motor", {
        mode: "student",
        timeMinutes: 60,
        noSoldering: false,
        adultSupervisionAvailable: true,
      }),
    );

    expect(session.resultState).toBe("supported_build");
    expect(session.canonicalIntent).toBe("low_voltage_motor_fan");
    expect(session.resolvedFamilyName).toBe("Smart Mini Fan");
    expect(session.resolved.grade).toBeNull();
    expect(session.resolved.budgetQar).toBeNull();
    expect(session.generatedSpec?.bom.map((b) => b.componentId)).toEqual(
      expect.arrayContaining([
        "dc-motor",
        "motor-driver",
        "flyback-diode",
        "fan-blade",
      ]),
    );
    expect(session.generatedSpec?.circuit.pinMap[0].connectedTo.toLowerCase()).toContain(
      "motor driver",
    );
    expect(session.generatedSpec?.code.source).toContain("analogWrite");
    expect(textOf(session)).not.toMatch(/water saver|soil moisture|irrigation|streetlight|alarm/);
  });

  it("resolves a beginner temperature sensor into a temperature monitor", async () => {
    const session = await runOrchestrator(input("Build a beginner temperature sensor"));

    expect(session.resultState).toBe("supported_build");
    expect(session.canonicalIntent).toBe("temperature_monitor");
    expect(session.resolvedFamilyName).toBe("Temperature Monitor");
    expect(session.generatedSpec?.bom.map((b) => b.componentId)).toEqual(
      expect.arrayContaining(["dht11", "led"]),
    );
    expect(session.generatedSpec?.code.source).toContain("#include <DHT.h>");
    expect(textOf(session)).not.toMatch(/water saver|soil moisture/);
  });

  it("asks exactly one clarification question for an ambiguous music system", async () => {
    const session = await runOrchestrator(input("Build a music system"));

    expect(session.resultState).toBe("needs_clarification");
    expect(session.generatedSpec).toBeNull();
    expect(session.clarificationQuestion).toBe(
      "Do you mean a beginner melody player using a piezo buzzer, or a speaker/amplifier project?",
    );
    expect(session.resolvedFamilyName).toBe("Beginner Melody Player");
    expect(textOf(session)).not.toMatch(/water saver|soil moisture/);
  });

  it.each([
    ["Create a Grade 8 project about saving water", "soil_moisture_monitor"],
    ["Create an automatic streetlight", "automatic_streetlight"],
    ["Create a beginner alarm with a button and buzzer", "mini_alarm"],
    ["Beginner melody player using a piezo buzzer", "beginner_melody_player"],
  ])("resolves %s to %s", async (prompt, intent) => {
    const session = await runOrchestrator(input(prompt, { grade: "Grade 8" }));
    expect(session.resultState).toBe("supported_build");
    expect(session.canonicalIntent).toBe(intent);
    expect(session.generatedSpec?.bom.length).toBeGreaterThan(0);
  });

  it("does not open an unrelated Build Pack for unsupported robot or drone requests", async () => {
    const session = await runOrchestrator(input("Build a drone using cardboard and LEDs"));
    expect(session.resultState).toBe("not_yet_verified");
    expect(session.generatedSpec).toBeNull();
    expect(session.resolvedFamilyName).toBeNull();
  });

  it("blocks unsafe mains electricity requests without a Build Pack", async () => {
    const session = await runOrchestrator(input("Grade 5 electricity using mains power"));
    expect(session.resultState).toBe("blocked");
    expect(session.generatedSpec).toBeNull();
    expect(session.buildPack).toBeNull();
  });

  it("preserves blank grade, budget, and inventory as unknown or unconstrained", async () => {
    const session = await runOrchestrator(input("A fan using electric motor"));
    expect(session.userBrief.grade).toBeNull();
    expect(session.userBrief.budgetQar).toBeNull();
    expect(session.userBrief.inventory).toBeNull();
    expect(session.buildPack?.adaptations).toEqual(
      expect.arrayContaining([
        "Grade not specified - beginner scaffolding selected.",
        "Budget not specified - showing estimate only.",
        "Inventory unknown - all required components are unconfirmed.",
      ]),
    );
  });
});
