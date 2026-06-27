import type { Blueprint } from "@/lib/types";
import { smartWaterSaver } from "./smart-water-saver";
import { smartStreetlight } from "./smart-streetlight";
import { miniSmartAlarm } from "./mini-smart-alarm";

/** The verified blueprint library. Hardware facts here are the ground truth. */
export const blueprints: Blueprint[] = [
  smartWaterSaver,
  smartStreetlight,
  miniSmartAlarm,
];

export const blueprintsById: Record<string, Blueprint> = Object.fromEntries(
  blueprints.map((b) => [b.id, b]),
);

export function getBlueprint(id: string): Blueprint | undefined {
  return blueprintsById[id];
}

export { smartWaterSaver, smartStreetlight, miniSmartAlarm };
