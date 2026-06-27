import { describe, expect, it } from "vitest";
import { getDesignSeed } from "@/lib/blueprint-design";
import { composeCircuit } from "@/lib/circuit";
import { composeCode } from "@/lib/code-composer";
import { selectBaseBlueprint } from "@/lib/match";
import { priceParts } from "@/lib/pricing";
import { screenRequestSafety } from "@/lib/safety";
import { validateBlueprint } from "@/lib/feasibility";
import type { DesignIntent, ResolvedBrief, SafetyScreen } from "@/lib/types";
import { makeBrief } from "./factory";

const passScreen: SafetyScreen = { status: "pass", reasons: [] };

function briefFor(blueprintId: string): ResolvedBrief {
  if (blueprintId === "smart-streetlight-v1") {
    return makeBrief({
      rawRequest: "I want a smart streetlight with an LDR and LED in 40 minutes",
      topic: "energy-automation",
      timeMinutes: 40,
      learningGoals: ["light sensing", "energy saving"],
      projectIntent: "An automatic streetlight that turns on in the dark",
      materialsAvailable: [
        "Arduino Uno",
        "LDR",
        "LED",
        "220 ohm resistor",
        "10k ohm resistor",
        "Breadboard",
        "Jumper wires",
      ],
    });
  }

  if (blueprintId === "mini-smart-alarm-v1") {
    return makeBrief({
      rawRequest: "Make a simple alarm with a button, buzzer, and LED",
      topic: "alarm-logic",
      learningGoals: ["button input", "alarm logic"],
      projectIntent: "A button-triggered classroom alarm",
      materialsAvailable: [
        "Arduino Uno",
        "Push button",
        "Buzzer",
        "LED",
        "220 ohm resistor",
        "Breadboard",
        "Jumper wires",
      ],
    });
  }

  return makeBrief();
}

function anchoredIntent(blueprintId: string): DesignIntent {
  const seed = getDesignSeed(blueprintId);
  if (!seed) throw new Error(`Missing seed for ${blueprintId}`);
  return {
    title: `Anchored ${blueprintId}`,
    deviceBehavior: "Use the verified component family for this blueprint.",
    inputs: seed.inputs,
    outputs: seed.outputs,
    preferredBoard: seed.defaultBoard,
    triggerDescription: "Trigger the output from the verified input.",
    learningOutcomes: [],
    complexity: "simple",
    safeSimplification: null,
  };
}

function composeAnchored(blueprintId: string) {
  const seed = getDesignSeed(blueprintId);
  if (!seed) throw new Error(`Missing seed for ${blueprintId}`);
  const intent = anchoredIntent(blueprintId);
  const circuit = composeCircuit(intent, briefFor(blueprintId), {
    preferredPins: seed.preferredPins,
  });
  return { circuit, code: composeCode(circuit, intent) };
}

describe("coherent base blueprint selection", () => {
  it("keeps a tight-time streetlight request on the streetlight blueprint", () => {
    const brief = briefFor("smart-streetlight-v1");
    const selection = selectBaseBlueprint(brief, passScreen);

    expect(selection.blueprint.id).toBe("smart-streetlight-v1");
    expect(selection.matchedFamily).toBe(true);
  });

  it.each([
    ["smart-water-saver-v1", "soil-moisture", ["A0", "D9"]],
    ["smart-streetlight-v1", "ldr", ["A0", "D9"]],
    ["mini-smart-alarm-v1", "push-button", ["D2", "D9", "D8"]],
  ])(
    "anchors %s wiring, code, and BOM to its verified component family",
    (blueprintId, requiredInput, expectedPins) => {
      const { circuit, code } = composeAnchored(blueprintId);
      const componentIds = circuit.placed.map((p) => p.component.id);
      const bomIds = priceParts(circuit).map((p) => p.componentId);
      const pinMap = circuit.graph.pinMap.map((p) => p.pin);

      expect(componentIds).toContain(requiredInput);
      expect(componentIds).toContain("led");
      for (const pin of expectedPins) expect(pinMap).toContain(pin);
      for (const id of componentIds) expect(bomIds).toContain(id);
      expect(code.source).toContain("Auto-composed");
    },
  );

  it("redirects a drone request to a safe verified build instead of inventing flight hardware", () => {
    const brief = makeBrief({
      rawRequest: "Build a drone using cardboard and LEDs",
      topic: "flight-control",
      projectIntent: "A working flying drone",
      learningGoals: ["control systems"],
      materialsAvailable: ["cardboard", "LEDs"],
    });
    const screen = screenRequestSafety(brief.rawRequest, brief.topic);
    const selection = selectBaseBlueprint(brief, screen);

    expect(screen.status).toBe("warning");
    expect(selection.blueprint.id).toBe("smart-streetlight-v1");
  });

  it("reports missing materials without switching away from the requested water build", () => {
    const brief = makeBrief({
      rawRequest: "Make a plant water saver but I only have an LED and cardboard",
      materialsAvailable: ["LED", "cardboard", "tape"],
    });
    const selection = selectBaseBlueprint(brief, passScreen);
    const validation = validateBlueprint(brief, selection.blueprint);

    expect(selection.blueprint.id).toBe("smart-water-saver-v1");
    expect(validation.overall).toBe("blocked");
    expect(validation.missingMaterials.length).toBeGreaterThanOrEqual(2);
  });
});
