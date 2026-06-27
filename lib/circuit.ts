import type {
  CircuitGraph,
  CircuitResistor,
  CircuitWire,
  DesignIntent,
  GeneratedValidationCheck,
  PinMapping,
  PlacedPart,
  ResolvedBrief,
  ValidationStatus,
} from "@/lib/types";
import {
  components,
  componentForTag,
  type ComponentDef,
} from "@/data/components";
import { boards, getBoard, DEFAULT_BOARD_ID, type BoardDef } from "@/data/boards";

export interface PlacedConcrete {
  component: ComponentDef;
  refId: string;
  pins: string[];
}

export interface CircuitComposition {
  board: BoardDef;
  placed: PlacedConcrete[];
  structural: ComponentDef[];
  graph: CircuitGraph;
  validation: { status: ValidationStatus; checks: GeneratedValidationCheck[] };
  warnings: string[];
  estimatedMinutes: number;
}

function worst(a: ValidationStatus, b: ValidationStatus): ValidationStatus {
  if (a === "blocked" || b === "blocked") return "blocked";
  if (a === "warning" || b === "warning") return "warning";
  return "pass";
}

/** Pull `n` pins of a given kind from the board pools (digital may borrow PWM). */
class PinAllocator {
  private analog: string[];
  private pwm: string[];
  private digital: string[];

  constructor(board: BoardDef) {
    this.analog = [...board.analogPins];
    this.pwm = [...board.pwmPins];
    this.digital = [...board.digitalPins];
  }

  take(kind: "analog" | "digital" | "pwm", n: number): string[] | null {
    const out: string[] = [];
    for (let i = 0; i < n; i++) {
      let pin: string | undefined;
      if (kind === "analog") pin = this.analog.shift();
      else if (kind === "pwm") pin = this.pwm.shift();
      else pin = this.digital.shift() ?? this.pwm.shift(); // digital can borrow PWM
      if (!pin) return null;
      out.push(pin);
    }
    return out;
  }

  /**
   * Reserve specific pins (used to mirror a verified blueprint's pin map). Each
   * pin is removed from whichever pool holds it. Returns null if any preferred
   * pin is unavailable, so the caller can fall back to normal allocation.
   */
  takeSpecific(pins: string[]): string[] | null {
    const pools = [this.analog, this.pwm, this.digital];
    const out: string[] = [];
    for (const pin of pins) {
      let found = false;
      for (const pool of pools) {
        const idx = pool.indexOf(pin);
        if (idx !== -1) {
          pool.splice(idx, 1);
          out.push(pin);
          found = true;
          break;
        }
      }
      if (!found) return null;
    }
    return out;
  }
}

export interface ComposeCircuitOptions {
  /** Preferred board pins per component id, mirroring a verified blueprint. */
  preferredPins?: Record<string, string[]>;
}

function resolveBoard(intent: DesignIntent): BoardDef {
  if (intent.preferredBoard) {
    const b = getBoard(intent.preferredBoard);
    if (b) return b;
  }
  return getBoard(DEFAULT_BOARD_ID) ?? boards[0];
}

function tagsToComponents(tags: string[]): {
  resolved: ComponentDef[];
  warnings: string[];
} {
  const resolved: ComponentDef[] = [];
  const warnings: string[] = [];
  for (const tag of tags) {
    const c = componentForTag(tag);
    if (c && !resolved.some((r) => r.id === c.id)) resolved.push(c);
    else if (!c) warnings.push(`No approved component matches "${tag}".`);
  }
  return { resolved, warnings };
}

/**
 * Deterministically compose a validated circuit from a design intent.
 * Pins, resistors, and wiring are computed here — never by a model.
 */
export function composeCircuit(
  intent: DesignIntent,
  brief: ResolvedBrief,
  options?: ComposeCircuitOptions,
): CircuitComposition {
  const board = resolveBoard(intent);
  const checks: GeneratedValidationCheck[] = [];
  const warnings: string[] = [];

  const inputs = tagsToComponents(intent.inputs);
  const outputs = tagsToComponents(intent.outputs);
  warnings.push(...inputs.warnings, ...outputs.warnings);
  const signalComponents = [...inputs.resolved, ...outputs.resolved];
  const supportIds = new Set<string>();
  if (signalComponents.some((c) => c.id === "dc-motor")) {
    supportIds.add("motor-driver");
    supportIds.add("flyback-diode");
    supportIds.add("fan-blade");
  }

  // ---- compatibility + voltage checks ----
  let status: ValidationStatus = "pass";
  if (brief.noSoldering) {
    checks.push({
      name: "no-soldering",
      status: "pass",
      detail: "Generated builds use solderless breadboard wiring only.",
    });
  }
  for (const c of signalComponents) {
    if (!c.compatibleBoards.includes(board.id)) {
      status = worst(status, "blocked");
      checks.push({
        name: "compatibility",
        status: "blocked",
        detail: `${c.name} is not compatible with ${board.name}.`,
      });
    }
    if (c.operatingVoltage > board.logicVoltage) {
      status = worst(status, "blocked");
      checks.push({
        name: "voltage",
        status: "blocked",
        detail: `${c.name} needs ${c.operatingVoltage}V but ${board.name} logic is ${board.logicVoltage}V (no level shifting).`,
      });
    }
  }
  if (!checks.some((c) => c.name === "compatibility"))
    checks.push({
      name: "compatibility",
      status: "pass",
      detail: `All parts are compatible with ${board.name}.`,
    });
  if (!checks.some((c) => c.name === "voltage"))
    checks.push({
      name: "voltage",
      status: "pass",
      detail: `All parts run at safe low voltage (≤ ${board.logicVoltage}V).`,
    });

  // ---- pin allocation ----
  const allocator = new PinAllocator(board);
  const placed: PlacedConcrete[] = [];
  let pinStatus: ValidationStatus = "pass";

  for (const c of signalComponents) {
    const kind =
      c.pinKind === "analog"
        ? "analog"
        : c.pinKind === "pwm"
          ? "pwm"
          : "digital";
    const preferred = options?.preferredPins?.[c.id];
    let pins: string[] | null;
    if (c.pinKind === "none") {
      pins = [];
    } else if (preferred && preferred.length === c.signalPins) {
      // Mirror the verified blueprint's pins when possible; otherwise allocate.
      pins = allocator.takeSpecific(preferred) ?? allocator.take(kind, c.signalPins);
    } else {
      pins = allocator.take(kind, c.signalPins);
    }
    if (pins === null) {
      pinStatus = "blocked";
      status = worst(status, "blocked");
      checks.push({
        name: "pins",
        status: "blocked",
        detail: `Not enough free ${kind} pins on ${board.name} for ${c.name}.`,
      });
      continue;
    }
    const idx = placed.filter((p) => p.component.id === c.id).length + 1;
    placed.push({ component: c, refId: `${c.id}-${idx}`, pins });
  }
  if (pinStatus === "pass")
    checks.push({
      name: "pins",
      status: "pass",
      detail: `Allocated ${placed.reduce(
        (s, p) => s + p.pins.length,
        0,
      )} pins with no conflicts.`,
    });

  // ---- build the circuit graph ----
  const { graph } = buildGraph(board, placed);

  // structural BOM
  const structural = components.filter(
    (c) =>
      c.id === "breadboard" ||
      c.id === "jumper-wires" ||
      supportIds.has(c.id),
  );

  const estimatedMinutes = 22 + placed.length * 8;

  return {
    board,
    placed,
    structural,
    graph,
    validation: { status, checks },
    warnings,
    estimatedMinutes,
  };
}

function buildGraph(
  board: BoardDef,
  placed: PlacedConcrete[],
): { graph: CircuitGraph } {
  const wires: CircuitWire[] = [];
  const resistors: CircuitResistor[] = [];
  const pinMap: PinMapping[] = [];
  const parts: PlacedPart[] = [];
  const v5 = board.power.v5;
  const gnd = board.power.gnd;

  for (const p of placed) {
    const { component: c, refId, pins } = p;
    parts.push({
      refId,
      componentId: c.id,
      name: c.name,
      symbol: c.symbol,
      role: c.role,
      pins,
    });

    switch (c.id) {
      case "led": {
        const r = `R${resistors.length + 1}`;
        resistors.push({
          id: r,
          ohms: 220,
          mode: "series",
          between: [pins[0], `${refId}.anode`],
        });
        pinMap.push({ pin: pins[0], connectedTo: `220 Ω → LED anode`, mode: "OUTPUT" });
        wires.push({ from: pins[0], to: r, net: "signal" });
        wires.push({ from: r, to: `${c.name} anode (long leg)`, net: "signal" });
        wires.push({ from: `${c.name} cathode (short leg)`, to: gnd, net: "gnd" });
        break;
      }
      case "buzzer": {
        pinMap.push({ pin: pins[0], connectedTo: `${c.name} (+)`, mode: "OUTPUT" });
        wires.push({ from: pins[0], to: `${c.name} (+)`, net: "signal" });
        wires.push({ from: `${c.name} (-)`, to: gnd, net: "gnd" });
        break;
      }
      case "dc-motor": {
        const r = `R${resistors.length + 1}`;
        resistors.push({
          id: r,
          ohms: 1000,
          mode: "series",
          between: [pins[0], "motor-driver.gate/base"],
        });
        pinMap.push({
          pin: pins[0],
          connectedTo: `1 kΩ -> motor driver control (not the motor directly)`,
          mode: "OUTPUT (PWM)",
        });
        wires.push({ from: pins[0], to: r, net: "signal" });
        wires.push({ from: r, to: "Motor driver gate/base", net: "signal" });
        wires.push({ from: v5, to: `${c.name} (+)`, net: "vcc" });
        wires.push({ from: `${c.name} (-)`, to: "Motor driver drain/collector", net: "signal" });
        wires.push({ from: "Motor driver source/emitter", to: gnd, net: "gnd" });
        wires.push({ from: "Flyback diode cathode (striped end)", to: `${c.name} (+)`, net: "vcc" });
        wires.push({ from: "Flyback diode anode", to: `${c.name} (-)`, net: "signal" });
        wires.push({
          from: "External 5V battery pack (-), if used",
          to: gnd,
          net: "gnd",
          note: "shared ground required",
        });
        break;
      }
      case "servo": {
        pinMap.push({ pin: pins[0], connectedTo: `${c.name} signal`, mode: "OUTPUT (PWM)" });
        wires.push({ from: v5, to: `${c.name} VCC`, net: "vcc" });
        wires.push({ from: `${c.name} GND`, to: gnd, net: "gnd" });
        wires.push({ from: pins[0], to: `${c.name} signal`, net: "signal" });
        break;
      }
      case "soil-moisture": {
        pinMap.push({ pin: pins[0], connectedTo: `${c.name} AO`, mode: "INPUT (analog)" });
        wires.push({ from: v5, to: `${c.name} VCC`, net: "vcc" });
        wires.push({ from: `${c.name} GND`, to: gnd, net: "gnd" });
        wires.push({ from: `${c.name} AO`, to: pins[0], net: "signal" });
        break;
      }
      case "ldr": {
        const r = `R${resistors.length + 1}`;
        resistors.push({
          id: r,
          ohms: 10000,
          mode: "divider",
          between: [pins[0], gnd],
        });
        pinMap.push({
          pin: pins[0],
          connectedTo: `LDR–10 kΩ junction`,
          mode: "INPUT (analog)",
        });
        wires.push({ from: v5, to: `${c.name} leg 1`, net: "vcc" });
        wires.push({
          from: `${c.name} leg 2`,
          to: pins[0],
          net: "signal",
          note: "voltage divider junction",
        });
        wires.push({ from: pins[0], to: r, net: "signal" });
        wires.push({ from: r, to: gnd, net: "gnd" });
        break;
      }
      case "push-button": {
        pinMap.push({ pin: pins[0], connectedTo: `${c.name} leg A`, mode: "INPUT_PULLUP" });
        wires.push({ from: pins[0], to: `${c.name} leg A`, net: "signal" });
        wires.push({
          from: `${c.name} leg B`,
          to: gnd,
          net: "gnd",
          note: "INPUT_PULLUP: a press reads LOW",
        });
        break;
      }
      case "ultrasonic": {
        pinMap.push({ pin: pins[0], connectedTo: `${c.name} TRIG`, mode: "OUTPUT" });
        pinMap.push({ pin: pins[1], connectedTo: `${c.name} ECHO`, mode: "INPUT" });
        wires.push({ from: v5, to: `${c.name} VCC`, net: "vcc" });
        wires.push({ from: `${c.name} GND`, to: gnd, net: "gnd" });
        wires.push({ from: pins[0], to: `${c.name} TRIG`, net: "signal" });
        wires.push({ from: `${c.name} ECHO`, to: pins[1], net: "signal" });
        break;
      }
      case "dht11": {
        pinMap.push({ pin: pins[0], connectedTo: `${c.name} DATA`, mode: "INPUT" });
        wires.push({ from: v5, to: `${c.name} VCC`, net: "vcc" });
        wires.push({ from: `${c.name} GND`, to: gnd, net: "gnd" });
        wires.push({ from: `${c.name} DATA`, to: pins[0], net: "signal" });
        break;
      }
    }
  }

  return {
    graph: {
      boardId: board.id,
      boardName: board.name,
      parts,
      pinMap,
      wires,
      resistors,
    },
  };
}
