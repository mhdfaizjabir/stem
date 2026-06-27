import "server-only";

import { execFile } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import type {
  GeneratedProjectSpec,
  WokwiArtifact,
  WokwiDiagram,
  WokwiPart,
  WokwiSimulationResult,
} from "@/lib/types";
import type { CircuitComposition } from "@/lib/circuit";

/**
 * Wokwi artifact adapter.
 *
 * We generate local Wokwi project files from validated circuit/code data. A live
 * simulation pass is reported only if the Wokwi CLI exists, a token is present,
 * and the CLI command exits successfully.
 */

const WOKWI_TYPE: Record<string, string> = {
  led: "wokwi-led",
  buzzer: "wokwi-buzzer",
  servo: "wokwi-servo",
  sensor: "wokwi-arduino-uno", // soil sensor has no stock Wokwi part; labelled placeholder
  ldr: "wokwi-photoresistor-sensor",
  button: "wokwi-pushbutton",
  ultrasonic: "wokwi-hc-sr04",
  dht: "wokwi-dht22",
  motor: "wokwi-dc-motor",
  driver: "wokwi-npn-transistor",
  diode: "wokwi-diode",
  fan: "wokwi-text",
  box: "wokwi-breadboard-mini",
};

const BOARD_TYPE: Record<string, string> = {
  "arduino-uno": "wokwi-arduino-uno",
  "arduino-nano": "wokwi-arduino-nano",
};

export interface WokwiOptions {
  cliPath?: string;
  token?: string;
  artifactRoot?: string;
  timeoutMs?: number;
  runner?: (
    file: string,
    args: string[],
    options: { cwd?: string; timeoutMs: number; env?: NodeJS.ProcessEnv },
  ) => Promise<{ exitCode: number; stdout: string; stderr: string }>;
}

function pinRef(boardPin: string): string {
  return boardPin.startsWith("A") ? boardPin : boardPin.replace(/^D/, "");
}

function cliPath(options?: WokwiOptions): string {
  return options?.cliPath || process.env.WOKWI_CLI_PATH || "wokwi-cli";
}

function token(options?: WokwiOptions): string {
  return options?.token ?? process.env.WOKWI_CLI_TOKEN ?? "";
}

function artifactRoot(options?: WokwiOptions): string {
  return (
    options?.artifactRoot ??
    path.join(tmpdir(), "genbuilders-wokwi-artifacts")
  );
}

const nativeRunner: NonNullable<WokwiOptions["runner"]> = (
  file,
  args,
  { cwd, timeoutMs, env },
) =>
  new Promise((resolve) => {
    execFile(
      file,
      args,
      {
        cwd,
        env,
        timeout: timeoutMs,
        windowsHide: true,
        maxBuffer: 1024 * 1024,
      },
      (error, stdout, stderr) => {
        const errorCode = (error as NodeJS.ErrnoException | null)?.code;
        const code = typeof errorCode === "number" ? errorCode : error ? 1 : 0;
        resolve({
          exitCode: code,
          stdout: stdout.toString(),
          stderr: stderr.toString(),
        });
      },
    );
  });

async function runWokwi(
  args: string[],
  options?: WokwiOptions,
  cwd?: string,
) {
  const runner = options?.runner ?? nativeRunner;
  return runner(cliPath(options), args, {
    cwd,
    timeoutMs: options?.timeoutMs ?? 30_000,
    env: { ...process.env, WOKWI_CLI_TOKEN: token(options) },
  });
}

export async function checkWokwiCliAvailability(options?: WokwiOptions) {
  try {
    const result = await runWokwi(["--version"], options);
    return {
      available: result.exitCode === 0,
      detail:
        result.exitCode === 0
          ? compact(result.stdout || result.stderr)
          : compact(result.stderr || result.stdout || "wokwi-cli failed."),
    };
  } catch (err) {
    return {
      available: false,
      detail: err instanceof Error ? err.message : "wokwi-cli is unavailable.",
    };
  }
}

export function initialSimulationStatus(): WokwiSimulationResult {
  return {
    status: "ready-only",
    logsSummary:
      "Wokwi diagram and sketch can be generated from the validated circuit.",
    timestamp: Date.now(),
    reason:
      "Run Prepare Wokwi Project to write diagram.json and sketch.ino artifacts.",
    cliAvailable: false,
    tokenPresent: Boolean(process.env.WOKWI_CLI_TOKEN),
    provenance: "wokwi-artifact",
    artifact: undefined,
  };
}

export function buildWokwiDiagram(comp: CircuitComposition): WokwiDiagram {
  const parts: WokwiPart[] = [];
  const connections: WokwiDiagram["connections"] = [];

  const boardType = BOARD_TYPE[comp.board.id] ?? "wokwi-arduino-uno";
  parts.push({ type: boardType, id: "board", top: 0, left: 0, attrs: {} });

  let top = -120;
  let resistorN = 0;
  for (const p of comp.placed) {
    top += 120;
    const id = p.refId;
    parts.push({
      type: WOKWI_TYPE[p.component.symbol] ?? "wokwi-led",
      id,
      top,
      left: 220,
      attrs: { label: p.component.name },
    });

    if (["servo", "ldr", "ultrasonic", "dht", "sensor"].includes(p.component.symbol)) {
      connections.push(["board:5V", `${id}:VCC`, "red", []]);
      connections.push(["board:GND.1", `${id}:GND`, "black", []]);
    }

    if (p.component.id === "led") {
      const r = `R${++resistorN}`;
      parts.push({ type: "wokwi-resistor", id: r, top, left: 140, attrs: { value: "220" } });
      connections.push([`board:${pinRef(p.pins[0])}`, `${r}:1`, "green", []]);
      connections.push([`${r}:2`, `${id}:A`, "green", []]);
      connections.push([`${id}:C`, "board:GND.2", "black", []]);
    } else if (p.component.id === "ldr") {
      const r = `R${++resistorN}`;
      parts.push({ type: "wokwi-resistor", id: r, top, left: 140, attrs: { value: "10000" } });
      connections.push([`${id}:AO`, `board:${pinRef(p.pins[0])}`, "green", []]);
      connections.push([`board:${pinRef(p.pins[0])}`, `${r}:1`, "green", []]);
      connections.push([`${r}:2`, "board:GND.2", "black", []]);
    } else if (p.component.id === "ultrasonic") {
      connections.push([`board:${pinRef(p.pins[0])}`, `${id}:TRIG`, "green", []]);
      connections.push([`board:${pinRef(p.pins[1])}`, `${id}:ECHO`, "blue", []]);
    } else if (p.component.id === "push-button") {
      connections.push([`board:${pinRef(p.pins[0])}`, `${id}:1.l`, "green", []]);
      connections.push([`${id}:2.r`, "board:GND.2", "black", []]);
    } else if (p.component.id === "dc-motor") {
      connections.push([`board:${pinRef(p.pins[0])}`, `${id}:IN`, "green", []]);
      connections.push(["board:5V", `${id}:VCC`, "red", []]);
      connections.push([`${id}:GND`, "board:GND.2", "black", []]);
    } else {
      const sigPin = p.pins[0] ? `board:${pinRef(p.pins[0])}` : "board:13";
      connections.push([sigPin, `${id}:SIG`, "green", []]);
    }
  }

  return {
    version: 1,
    author: "GenBuilders",
    editor: "wokwi",
    parts,
    connections,
  };
}

export async function writeWokwiProject(
  input: {
    sessionId: string;
    diagramJson: WokwiDiagram;
    sketchSource: string;
  },
  options?: WokwiOptions,
): Promise<WokwiArtifact> {
  const safeSessionId = input.sessionId.replace(/[^a-zA-Z0-9_-]/g, "-");
  const dir = path.join(artifactRoot(options), safeSessionId);
  await mkdir(dir, { recursive: true });

  const diagramPath = path.join(dir, "diagram.json");
  const sketchPath = path.join(dir, "sketch.ino");
  await writeFile(diagramPath, JSON.stringify(input.diagramJson, null, 2), "utf8");
  await writeFile(sketchPath, input.sketchSource, "utf8");

  return {
    sessionId: safeSessionId,
    artifactDir: dir,
    diagramPath,
    sketchPath,
    diagramJson: input.diagramJson,
    sketchSource: input.sketchSource,
    generatedAt: Date.now(),
  };
}

export async function prepareWokwiProject(
  input: {
    sessionId: string;
    diagramJson: WokwiDiagram;
    sketchSource: string;
  },
  options?: WokwiOptions,
): Promise<WokwiSimulationResult> {
  const artifact = await writeWokwiProject(input, options);
  const cli = await checkWokwiCliAvailability(options);
  const tokenPresent = Boolean(token(options));
  return {
    status: "ready-only",
    logsSummary:
      "Wokwi artifact generated. Add WOKWI_CLI_TOKEN and configure Wokwi CLI to run a live simulation.",
    timestamp: Date.now(),
    reason: cli.available
      ? tokenPresent
        ? "Wokwi CLI and token are present. Use Run Simulation to attempt a live CLI run."
        : "Wokwi CLI is installed, but WOKWI_CLI_TOKEN is absent."
      : "Wokwi CLI is not installed or not on PATH.",
    artifact,
    cliAvailable: cli.available,
    tokenPresent,
    provenance: "wokwi-artifact",
  };
}

export async function runWokwiSimulation(
  spec: Pick<GeneratedProjectSpec, "wokwiDiagram"> & {
    code: { source: string };
  },
  sessionId: string,
  options?: WokwiOptions,
): Promise<WokwiSimulationResult> {
  const artifact = await writeWokwiProject(
    {
      sessionId,
      diagramJson: spec.wokwiDiagram,
      sketchSource: spec.code.source,
    },
    options,
  );
  const cli = await checkWokwiCliAvailability(options);
  const tokenPresent = Boolean(token(options));

  if (!cli.available) {
    return {
      status: "ready-only",
      logsSummary:
        "Wokwi artifact generated. Add Wokwi CLI to run a live simulation.",
      timestamp: Date.now(),
      reason: "Wokwi CLI is unavailable.",
      artifact,
      cliAvailable: false,
      tokenPresent,
      provenance: "wokwi-artifact",
    };
  }

  if (!tokenPresent) {
    return {
      status: "ready-only",
      logsSummary:
        "Wokwi artifact generated. Add WOKWI_CLI_TOKEN and configure Wokwi CLI to run a live simulation.",
      timestamp: Date.now(),
      reason: "WOKWI_CLI_TOKEN is absent.",
      artifact,
      cliAvailable: true,
      tokenPresent: false,
      provenance: "wokwi-artifact",
    };
  }

  const result = await runWokwi(["--timeout", "30000"], options, artifact.artifactDir);
  const logs = compact(`${result.stdout}\n${result.stderr}`);
  if (result.exitCode === 0) {
    return {
      status: "passed",
      logsSummary: logs || "Wokwi CLI completed successfully.",
      timestamp: Date.now(),
      artifact,
      cliAvailable: true,
      tokenPresent: true,
      provenance: "wokwi-cli",
    };
  }

  return {
    status: "failed",
    logsSummary: logs || "Wokwi CLI returned a non-zero exit code.",
    timestamp: Date.now(),
    reason: "Wokwi CLI simulation failed.",
    artifact,
    cliAvailable: true,
    tokenPresent: true,
    provenance: "wokwi-cli",
  };
}

function compact(value: string, max = 1200): string {
  const cleaned = value.trim();
  return cleaned.length > max ? `${cleaned.slice(0, max)}...` : cleaned;
}
