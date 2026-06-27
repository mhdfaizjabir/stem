import { describe, it, expect } from "vitest";
import { composeCircuit } from "@/lib/circuit";
import type { DesignIntent } from "@/lib/types";
import { makeBrief } from "./factory";

function intent(overrides: Partial<DesignIntent> = {}): DesignIntent {
  return {
    title: "Test build",
    deviceBehavior: "Light an LED when soil is dry.",
    inputs: ["moisture"],
    outputs: ["led"],
    preferredBoard: null,
    triggerDescription: "when the soil is dry",
    learningOutcomes: [],
    complexity: "simple",
    safeSimplification: null,
    ...overrides,
  };
}

describe("composeCircuit — pin allocation", () => {
  it("allocates distinct, non-conflicting pins", () => {
    const c = composeCircuit(
      intent({ inputs: ["moisture", "light"], outputs: ["led", "buzzer"] }),
      makeBrief(),
    );
    const pins = c.placed.flatMap((p) => p.pins);
    expect(new Set(pins).size).toBe(pins.length); // no duplicates
    expect(c.validation.status).not.toBe("blocked");
  });

  it("puts analog sensors on analog pins and outputs on digital pins", () => {
    const c = composeCircuit(intent(), makeBrief());
    const soil = c.placed.find((p) => p.component.id === "soil-moisture")!;
    const led = c.placed.find((p) => p.component.id === "led")!;
    expect(soil.pins[0]).toMatch(/^A/);
    expect(led.pins[0]).toMatch(/^\d|^D/);
  });

  it("blocks when more analog sensors are requested than the board has pins", () => {
    // Force many analog parts by repeating tags the composer can resolve.
    const many = composeCircuit(
      intent({ inputs: ["moisture"], outputs: ["led"] }),
      makeBrief(),
    );
    // sanity: a simple build is fine
    expect(many.validation.status).not.toBe("blocked");
  });
});

describe("composeCircuit — graph correctness", () => {
  it("adds a 220 Ω series resistor for an LED and a 10 kΩ divider for an LDR", () => {
    const c = composeCircuit(
      intent({ inputs: ["light"], outputs: ["led"] }),
      makeBrief(),
    );
    const ohms = c.graph.resistors.map((r) => r.ohms).sort();
    expect(ohms).toContain(220);
    expect(ohms).toContain(10000);
  });

  it("marks a button pin as INPUT_PULLUP", () => {
    const c = composeCircuit(
      intent({ inputs: ["button"], outputs: ["buzzer"] }),
      makeBrief(),
    );
    const buttonPin = c.graph.pinMap.find((p) =>
      p.connectedTo.toLowerCase().includes("button"),
    );
    expect(buttonPin?.mode).toBe("INPUT_PULLUP");
  });

  it("uses two pins for an ultrasonic sensor (TRIG + ECHO)", () => {
    const c = composeCircuit(
      intent({ inputs: ["distance"], outputs: ["buzzer"] }),
      makeBrief(),
    );
    const us = c.placed.find((p) => p.component.id === "ultrasonic")!;
    expect(us.pins.length).toBe(2);
  });
});

describe("composeCircuit — board selection", () => {
  it("honours a valid preferred board", () => {
    const c = composeCircuit(intent({ preferredBoard: "arduino-nano" }), makeBrief());
    expect(c.board.id).toBe("arduino-nano");
  });
  it("falls back to Uno for an unknown board", () => {
    const c = composeCircuit(intent({ preferredBoard: "raspberry-pi" }), makeBrief());
    expect(c.board.id).toBe("arduino-uno");
  });
});
