import "server-only";

import { execFile } from "node:child_process";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import type { ArduinoCompileResult, ArduinoMemoryUsage } from "@/lib/types";

export const ALLOWED_ARDUINO_FQBNS = [
  "arduino:avr:uno",
  "arduino:avr:nano",
] as const;

export type AllowedArduinoFqbn = (typeof ALLOWED_ARDUINO_FQBNS)[number];

export interface CommandResult {
  exitCode: number;
  stdout: string;
  stderr: string;
}

export type CommandRunner = (
  file: string,
  args: string[],
  options: { timeoutMs: number; cwd?: string; env?: NodeJS.ProcessEnv },
) => Promise<CommandResult>;

export interface ArduinoCliOptions {
  cliPath?: string;
  runner?: CommandRunner;
  timeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 20_000;

export function isAllowedArduinoFqbn(
  fqbn: string,
): fqbn is AllowedArduinoFqbn {
  return ALLOWED_ARDUINO_FQBNS.includes(fqbn as AllowedArduinoFqbn);
}

function cliPath(options?: ArduinoCliOptions): string {
  return options?.cliPath || process.env.ARDUINO_CLI_PATH || "arduino-cli";
}

export const nativeCommandRunner: CommandRunner = (
  file,
  args,
  { timeoutMs, cwd, env },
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

async function runArduino(
  args: string[],
  options?: ArduinoCliOptions,
): Promise<CommandResult> {
  const runner = options?.runner ?? nativeCommandRunner;
  return runner(cliPath(options), args, {
    timeoutMs: options?.timeoutMs ?? DEFAULT_TIMEOUT_MS,
  });
}

export async function checkArduinoCliAvailability(
  options?: ArduinoCliOptions,
): Promise<{ available: boolean; version: string | null; error: string | null }> {
  try {
    const result = await runArduino(["version"], options);
    if (result.exitCode !== 0) {
      return {
        available: false,
        version: null,
        error: compact(result.stderr || result.stdout || "arduino-cli failed."),
      };
    }
    return {
      available: true,
      version: compact(result.stdout || result.stderr),
      error: null,
    };
  } catch (err) {
    return {
      available: false,
      version: null,
      error: err instanceof Error ? err.message : "arduino-cli is unavailable.",
    };
  }
}

export async function listArduinoCores(
  options?: ArduinoCliOptions,
): Promise<{ available: boolean; cores: string[]; detail: string }> {
  const availability = await checkArduinoCliAvailability(options);
  if (!availability.available) {
    return {
      available: false,
      cores: [],
      detail: availability.error ?? "arduino-cli is unavailable.",
    };
  }
  const result = await runArduino(["core", "list"], options);
  if (result.exitCode !== 0) {
    return {
      available: true,
      cores: [],
      detail: compact(result.stderr || "Unable to list Arduino cores."),
    };
  }
  const cores = result.stdout
    .split(/\r?\n/)
    .map((line) => line.trim().split(/\s+/)[0])
    .filter((id) => id.includes(":"));
  return {
    available: true,
    cores,
    detail: cores.length ? cores.join(", ") : "No installed cores reported.",
  };
}

export function initialCompileStatus(
  boardTarget = "arduino:avr:uno",
): ArduinoCompileResult {
  return {
    status: "unavailable",
    boardTarget,
    stdoutSummary: "",
    compilerErrors: [],
    memoryUsage: null,
    timestamp: Date.now(),
    provenance: "arduino-cli",
    detail:
      "Arduino code is ready to verify. Click Verify Arduino Code to run arduino-cli when it is installed.",
  };
}

export async function compileGeneratedSketch(
  input: {
    code: string;
    filename?: string;
    boardTarget: string;
    boardName?: string;
  },
  options?: ArduinoCliOptions,
): Promise<ArduinoCompileResult> {
  const timestamp = Date.now();
  if (!isAllowedArduinoFqbn(input.boardTarget)) {
    return {
      status: "failed",
      boardTarget: input.boardTarget,
      stdoutSummary: "",
      compilerErrors: [
        `Unsupported board target: ${input.boardTarget}. Allowed targets: ${ALLOWED_ARDUINO_FQBNS.join(", ")}.`,
      ],
      memoryUsage: null,
      timestamp,
      provenance: "arduino-cli",
      detail: "Board target is not allowlisted.",
    };
  }

  const availability = await checkArduinoCliAvailability(options);
  if (!availability.available) {
    return {
      status: "unavailable",
      boardTarget: input.boardTarget,
      stdoutSummary: "",
      compilerErrors: [],
      memoryUsage: null,
      timestamp,
      provenance: "arduino-cli",
      detail:
        availability.error ??
        "Arduino CLI is not installed on this machine. Code can be viewed, but compilation was not verified.",
    };
  }

  const tempRoot = await mkdtemp(path.join(tmpdir(), "genbuilders-arduino-"));
  const sketchDir = path.join(tempRoot, "generated_build");
  const sketchPath = path.join(sketchDir, "generated_build.ino");

  try {
    await mkdir(sketchDir, { recursive: true });
    await writeFile(sketchPath, input.code, "utf8");
    const result = await runArduino(
      ["compile", "--fqbn", input.boardTarget, sketchDir],
      options,
    );
    const combined = `${result.stdout}\n${result.stderr}`.trim();
    const memoryUsage = parseArduinoMemory(combined);
    const errors = compilerErrors(combined);

    if (result.exitCode === 0) {
      return {
        status: "passed",
        boardTarget: input.boardTarget,
        stdoutSummary: compact(combined),
        compilerErrors: [],
        memoryUsage,
        timestamp: Date.now(),
        provenance: "arduino-cli",
        detail: `Compiled successfully for ${input.boardName ?? input.boardTarget}.`,
      };
    }

    return {
      status: "failed",
      boardTarget: input.boardTarget,
      stdoutSummary: compact(result.stdout),
      compilerErrors: errors.length ? errors : [compact(result.stderr || combined)],
      memoryUsage,
      timestamp: Date.now(),
      provenance: "arduino-cli",
      detail: `arduino-cli compile failed for ${input.boardName ?? input.boardTarget}.`,
    };
  } finally {
    await rm(tempRoot, { recursive: true, force: true }).catch(() => undefined);
  }
}

export function parseArduinoMemory(output: string): ArduinoMemoryUsage | null {
  const sketch = output.match(
    /Sketch uses\s+([\d,]+)\s+bytes[\s\S]*?\((\d+)%\)/i,
  );
  const global = output.match(
    /Global variables use\s+([\d,]+)\s+bytes[\s\S]*?\((\d+)%\)/i,
  );
  if (!sketch && !global) return null;
  return {
    sketchBytes: sketch ? Number(sketch[1].replace(/,/g, "")) : undefined,
    sketchPercent: sketch ? Number(sketch[2]) : undefined,
    globalBytes: global ? Number(global[1].replace(/,/g, "")) : undefined,
    globalPercent: global ? Number(global[2]) : undefined,
  };
}

function compilerErrors(output: string): string[] {
  return output
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => /(^|\s)(error|fatal error):/i.test(line))
    .slice(0, 12);
}

function compact(value: string, max = 1200): string {
  const cleaned = value.replace(/\s+\n/g, "\n").trim();
  return cleaned.length > max ? `${cleaned.slice(0, max)}...` : cleaned;
}
