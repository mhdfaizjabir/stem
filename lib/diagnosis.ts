import type { Blueprint, Confidence, DiagnosisResponse } from "@/lib/types";
import type { DiagnoseRequestDTO } from "@/lib/schemas";
import { getBlueprint } from "@/data/blueprints";

interface Rule {
  likelyCause: string;
  confidence: Confidence;
  buildChecks: (b: Blueprint) => string[];
  teacherCheckRecommended: boolean;
}

const RULES: Record<DiagnoseRequestDTO["issueId"], Rule> = {
  "led-off": {
    likelyCause:
      "The LED is likely inserted backwards, or its current-limiting resistor is missing or misplaced.",
    confidence: "medium",
    teacherCheckRecommended: false,
    buildChecks: (b) => {
      const ledPin = b.wiring.pinMap.find((p) =>
        p.connectedTo.toLowerCase().includes("led"),
      );
      return [
        "Check the LED's long leg (anode) faces the resistor / signal side.",
        "Confirm the 220 ohm resistor is in series with the LED.",
        "Confirm the short leg (cathode) connects to GND.",
        ledPin
          ? `Confirm the LED signal wire is on ${ledPin.pin} as in the verified pin map.`
          : "Confirm the LED signal pin matches the verified wiring.",
      ];
    },
  },
  "sensor-static": {
    likelyCause:
      "The sensor is probably not powered correctly, is on the wrong pin, or the threshold needs calibrating.",
    confidence: "medium",
    teacherCheckRecommended: false,
    buildChecks: (b) => {
      const inputPin = b.wiring.pinMap.find((p) =>
        (p.mode ?? "").toLowerCase().includes("input"),
      );
      return [
        "Confirm the sensor VCC and GND are connected the right way round.",
        inputPin
          ? `Confirm the sensor output is on ${inputPin.pin} (${inputPin.mode}).`
          : "Confirm the sensor output is on the correct analog/digital pin.",
        "Open the Serial Monitor (9600 baud) and watch whether the number changes.",
        "If the number changes but the output does not, re-calibrate the threshold value.",
      ];
    },
  },
  "upload-fail": {
    likelyCause:
      "The Arduino IDE most likely has the wrong board or port selected, or the USB cable is power-only.",
    confidence: "high",
    teacherCheckRecommended: false,
    buildChecks: () => [
      "Tools > Board: select Arduino Uno.",
      "Tools > Port: select the port that appears when the board is plugged in.",
      "Use a USB data cable; some cables only carry power.",
      "Close the Serial Monitor while uploading, then try again.",
    ],
  },
  "wire-unknown": {
    likelyCause:
      "A wire is unclear. Follow the verified connection list exactly rather than guessing.",
    confidence: "high",
    teacherCheckRecommended: true,
    buildChecks: (b) =>
      b.wiring.connections.slice(0, 5).map((c) => `${c.from} -> ${c.to}`),
  },
  other: {
    likelyCause:
      "Without more detail, the safest path is to re-check the verified wiring and powered connections.",
    confidence: "low",
    teacherCheckRecommended: true,
    buildChecks: (b) => [
      "Re-seat every jumper wire against the verified pin map.",
      "Confirm the board is powered and GND is shared.",
      ...b.wiring.commonMistakes.slice(0, 2),
    ],
  },
};

function diagnoseDynamic(req: DiagnoseRequestDTO): DiagnosisResponse | null {
  const pinMap = req.pinMap ?? [];
  if (!req.projectTitle || pinMap.length === 0) return null;
  const ledPin = pinMap.find((p) => p.connectedTo.toLowerCase().includes("led"));
  const motorPin = pinMap.find((p) =>
    p.connectedTo.toLowerCase().includes("motor"),
  );

  return {
    issue: req.issueId,
    likelyCause:
      req.issueId === "wire-unknown"
        ? "A connection is unclear; use the active resolved pin map rather than guessing."
        : motorPin
          ? "For this motor build, the key check is that the Arduino pin controls the driver, not the motor directly."
          : "The most likely issue is a mismatched pin, missing ground, or reversed output component.",
    confidence: "medium",
    safeNextChecks: [
      ...(ledPin
        ? [`Confirm the LED signal wire is on ${ledPin.pin}: ${ledPin.connectedTo}.`]
        : []),
      ...(motorPin
        ? [
            `Confirm ${motorPin.pin} goes to the motor driver control path only.`,
            "Confirm the motor driver, flyback diode, and shared ground are present.",
          ]
        : []),
      ...pinMap.map((p) => `Check ${p.pin}: ${p.connectedTo}.`).slice(0, 4),
      ...(req.safetyNotes ?? []).slice(0, 2),
    ],
    teacherCheckRecommended: Boolean(motorPin),
    groundedNote: `Checks are grounded in the active ${req.projectTitle} resolved build.`,
    source: "deterministic",
  };
}

export function runDiagnosis(req: DiagnoseRequestDTO): DiagnosisResponse {
  const blueprint = getBlueprint(req.blueprintId);
  if (!blueprint) {
    return (
      diagnoseDynamic(req) ?? {
        issue: req.issueId,
        likelyCause: "Unknown project context; cannot give grounded guidance.",
        confidence: "low",
        safeNextChecks: ["Re-open your Build Pack and try again."],
        teacherCheckRecommended: true,
        groundedNote: "No verified project context matched this request.",
        source: "deterministic",
      }
    );
  }

  const rule = RULES[req.issueId] ?? RULES.other;
  return {
    issue: req.issueId,
    likelyCause: rule.likelyCause,
    confidence: rule.confidence,
    safeNextChecks: rule.buildChecks(blueprint),
    teacherCheckRecommended: rule.teacherCheckRecommended,
    groundedNote: `Checks are grounded in the verified ${blueprint.title} wiring. If unsure, ask a teacher to confirm before powering on.`,
    source: "deterministic",
  };
}
