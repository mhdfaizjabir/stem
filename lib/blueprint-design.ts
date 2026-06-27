/**
 * Canonical design seeds — the bridge that anchors the DYNAMIC engineering
 * generator to a SELECTED verified blueprint.
 *
 * Why this exists: GenBuilders previously had two competing sources of truth —
 * a freely generated engineering spec and a separately ranked static blueprint —
 * which could disagree (e.g. a streetlight circuit shown next to alarm steps).
 *
 * Each seed pins the dynamic generator to the blueprint's verified component
 * family, board, and canonical pins, so the generated circuit/code/BOM always
 * matches the blueprint that drives Materials / Wiring / Build Guide / Quiz.
 * Legitimate dynamism (thresholds, substitutions, prose, grade) stays; the
 * component topology does not drift.
 *
 * `inputs`/`outputs` use the behaviour tags understood by `lib/design.ts` and
 * resolved to concrete parts by `data/components.ts#componentForTag`.
 * `preferredPins` mirrors each blueprint's verified `wiring.pinMap` so the
 * generated pins equal the blueprint's tested pins.
 */

export interface BlueprintDesignSeed {
  blueprintId: string;
  /** Input behaviour tags (e.g. "moisture", "light", "button"). */
  inputs: string[];
  /** Output behaviour tags (e.g. "led", "buzzer"). */
  outputs: string[];
  /** Verified default board for this build. */
  defaultBoard: "arduino-uno" | "arduino-nano";
  /** Preferred board pins per component id, mirroring the verified pin map. */
  preferredPins: Record<string, string[]>;
  /** Strong keyword families that indicate this base build (topic-dominant). */
  matchKeywords: string[];
}

export const BLUEPRINT_DESIGN: Record<string, BlueprintDesignSeed> = {
  "smart-water-saver-v1": {
    blueprintId: "smart-water-saver-v1",
    inputs: ["moisture"],
    outputs: ["led"],
    defaultBoard: "arduino-uno",
    preferredPins: { "soil-moisture": ["A0"], led: ["D9"] },
    matchKeywords: [
      "water",
      "saving water",
      "save water",
      "water conservation",
      "soil",
      "moisture",
      "irrigation",
      "plant",
      "plants",
      "drought",
      "garden",
      "thirsty",
      "watering",
      "over-watering",
    ],
  },
  "smart-streetlight-v1": {
    blueprintId: "smart-streetlight-v1",
    inputs: ["light"],
    outputs: ["led"],
    defaultBoard: "arduino-uno",
    preferredPins: { ldr: ["A0"], led: ["D9"] },
    matchKeywords: [
      "streetlight",
      "street light",
      "light sensor",
      "ldr",
      "photoresistor",
      "automatic light",
      "auto light",
      "energy saving",
      "energy-saving",
      "dark",
      "night",
      "dusk",
      "lamp post",
      "lamppost",
      "light dependent resistor",
    ],
  },
  "mini-smart-alarm-v1": {
    blueprintId: "mini-smart-alarm-v1",
    inputs: ["button"],
    outputs: ["led", "buzzer"],
    defaultBoard: "arduino-uno",
    preferredPins: { "push-button": ["D2"], led: ["D9"], buzzer: ["D8"] },
    matchKeywords: [
      "alarm",
      "security",
      "buzzer",
      "alert",
      "intruder",
      "doorbell",
      "siren",
      "button alarm",
      "warning sound",
      "motion alarm",
      "tripwire",
    ],
  },
};

export function getDesignSeed(
  blueprintId: string,
): BlueprintDesignSeed | undefined {
  return BLUEPRINT_DESIGN[blueprintId];
}
