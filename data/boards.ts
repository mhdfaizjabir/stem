/**
 * Approved BOARD registry — part of the fixed engineering guardrails.
 *
 * Pins, voltage, and reserved lines are verified hardware facts. The Circuit
 * Composer allocates only from these pools; an LLM never chooses pins.
 */

export interface BoardDef {
  id: string;
  name: string;
  /** Fully-qualified board name for a future arduino-cli compile adapter. */
  fqbn: string;
  logicVoltage: 5 | 3.3;
  /** General-purpose digital pins (safe to use; excludes serial RX/TX). */
  digitalPins: string[];
  /** PWM-capable pins (also usable as plain digital). */
  pwmPins: string[];
  /** Analog input pins. */
  analogPins: string[];
  power: { v5: string; v33?: string; gnd: string };
  /** Reserved / unsafe to reassign (e.g. serial). */
  reserved: string[];
  priceQar: number;
  searchAliases: string[];
}

export const boards: BoardDef[] = [
  {
    id: "arduino-uno",
    name: "Arduino Uno",
    fqbn: "arduino:avr:uno",
    logicVoltage: 5,
    digitalPins: ["D2", "D4", "D7", "D8", "D12", "D13"],
    pwmPins: ["D3", "D5", "D6", "D9", "D10", "D11"],
    analogPins: ["A0", "A1", "A2", "A3", "A4", "A5"],
    power: { v5: "5V", v33: "3.3V", gnd: "GND" },
    reserved: ["D0", "D1"],
    priceQar: 35,
    searchAliases: ["Arduino Uno", "Uno R3", "Arduino Uno R3"],
  },
  {
    id: "arduino-nano",
    name: "Arduino Nano",
    fqbn: "arduino:avr:nano",
    logicVoltage: 5,
    digitalPins: ["D2", "D4", "D7", "D8", "D12"],
    pwmPins: ["D3", "D5", "D6", "D9", "D10", "D11"],
    analogPins: ["A0", "A1", "A2", "A3", "A4", "A5", "A6", "A7"],
    power: { v5: "5V", v33: "3.3V", gnd: "GND" },
    reserved: ["D0", "D1", "D13"],
    priceQar: 22,
    searchAliases: ["Arduino Nano", "Nano V3"],
  },
];

export const boardsById: Record<string, BoardDef> = Object.fromEntries(
  boards.map((b) => [b.id, b]),
);

export function getBoard(id: string): BoardDef | undefined {
  return boardsById[id];
}

export const DEFAULT_BOARD_ID = "arduino-uno";
