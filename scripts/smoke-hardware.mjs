#!/usr/bin/env node
/**
 * Hardware smoke test for a running GenBuilders app.
 *
 * Safe-output rule: no tokens, env dumps, request headers, or raw secret-bearing
 * payloads. Compile/simulation PASS only when the corresponding local command
 * succeeds through the app API.
 */

import { execFile } from "node:child_process";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { HARDWARE_OUTPUT_DIR, postJson } from "./evaluation-core.mjs";

const DEFAULT_BASE_URL = "http://localhost:3000";
const baseUrl = (process.env.BASE_URL || process.argv[2] || DEFAULT_BASE_URL).replace(/\/$/, "");

const BUILDS = [
  {
    key: "water",
    label: "Water Saver",
    prompt:
      "Create a Grade 8 STEM project about saving water with a soil moisture sensor and LED. Maximum 45 minutes. No soldering.",
  },
  {
    key: "streetlight",
    label: "Streetlight",
    prompt:
      "Build a smart streetlight with an LDR photoresistor and LED that turns on in the dark. Beginner, no soldering.",
  },
  {
    key: "alarm",
    label: "Alarm",
    prompt:
      "Create a mini smart alarm with a push button, active buzzer, and LED. Beginner, no soldering.",
  },
];

function run(file, args, timeout = 10_000) {
  return new Promise((resolve) => {
    execFile(
      file,
      args,
      { timeout, windowsHide: true, maxBuffer: 1024 * 1024 },
      (error, stdout, stderr) => {
        resolve({
          ok: !error,
          stdout: String(stdout ?? ""),
          stderr: String(stderr ?? ""),
        });
      },
    );
  });
}

function firstLine(text) {
  return String(text).split(/\r?\n/).find(Boolean)?.slice(0, 180) ?? "";
}

async function tokenConfigured() {
  if (process.env.WOKWI_CLI_TOKEN?.trim()) return true;
  for (const file of [".env.local", ".env"]) {
    try {
      const text = await readFile(path.join(process.cwd(), file), "utf8");
      const line = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .find((l) => /^WOKWI_CLI_TOKEN\s*=/.test(l));
      if (line && line.replace(/^WOKWI_CLI_TOKEN\s*=\s*/, "").trim()) return true;
    } catch {
      // Missing env files are fine.
    }
  }
  return false;
}

async function createBuild(build) {
  const response = await postJson(
    baseUrl,
    "/api/projects/create",
    {
      mode: "teacher",
      rawRequest: build.prompt,
      skillLevel: "beginner",
      timeMinutes: 60,
      materialsAvailable: [],
      noSoldering: true,
      adultSupervisionAvailable: true,
      arabicExplanations: false,
    },
    120_000,
  );
  return response.json?.session?.generatedSpec ?? null;
}

async function compileBuild(spec) {
  if (!spec) return "UNAVAILABLE";
  const response = await postJson(baseUrl, "/api/compile", { spec }, 120_000);
  if (!response.ok) return "FAIL";
  if (response.json?.status === "passed") return "PASS";
  if (response.json?.status === "failed") return "FAIL";
  return "UNAVAILABLE";
}

async function simulateStreetlight(spec) {
  if (!spec) return "UNAVAILABLE";
  const response = await postJson(
    baseUrl,
    "/api/simulate",
    { action: "run", sessionId: "hardware-smoke-streetlight", spec },
    120_000,
  );
  if (!response.ok) return "FAIL";
  if (response.json?.status === "passed") return "PASS";
  if (response.json?.status === "failed") return "FAIL";
  return "UNAVAILABLE";
}

function line(label, status, detail = "") {
  console.log(`${label}: ${status}${detail ? ` - ${detail}` : ""}`);
}

async function main() {
  const arduinoCli = await run(process.env.ARDUINO_CLI_PATH || "arduino-cli", ["version"]);
  const cores = arduinoCli.ok
    ? await run(process.env.ARDUINO_CLI_PATH || "arduino-cli", ["core", "list"])
    : { ok: false, stdout: "", stderr: "" };
  const avrAvailable = /\barduino:avr\b/.test(cores.stdout);

  const wokwi = await run(process.env.WOKWI_CLI_PATH || "wokwi-cli", ["--version"]);
  const token = await tokenConfigured();

  const specs = {};
  for (const build of BUILDS) {
    specs[build.key] = await createBuild(build).catch(() => null);
  }

  const compile = {
    water: await compileBuild(specs.water),
    streetlight: await compileBuild(specs.streetlight),
    alarm: await compileBuild(specs.alarm),
  };
  const runLiveWokwi = wokwi.ok && token && process.env.RUN_WOKWI_LIVE === "1";
  const simulation = {
    streetlight: runLiveWokwi
      ? await simulateStreetlight(specs.streetlight)
      : "UNAVAILABLE",
    water: "UNAVAILABLE",
    alarm: "UNAVAILABLE",
  };

  const artifact = {
    generatedAt: new Date().toISOString(),
    baseUrl,
    arduinoCli: arduinoCli.ok ? "available" : "unavailable",
    arduinoAvrCore: avrAvailable ? "available" : "unavailable",
    wokwiCli: wokwi.ok ? "available" : "unavailable",
    wokwiToken: token ? "configured" : "absent",
    compile,
    simulation,
    summaries: {
      arduino: firstLine(arduinoCli.stdout || arduinoCli.stderr),
      cores: firstLine(cores.stdout || cores.stderr),
      wokwi: firstLine(wokwi.stdout || wokwi.stderr),
      simulation:
        runLiveWokwi
          ? "Streetlight simulation attempted through Wokwi CLI."
          : "Live Wokwi run skipped unless RUN_WOKWI_LIVE=1 and token/CLI are configured.",
    },
  };

  await mkdir(HARDWARE_OUTPUT_DIR, { recursive: true });
  await writeFile(
    path.join(HARDWARE_OUTPUT_DIR, "latest.json"),
    JSON.stringify(artifact, null, 2),
    "utf8",
  );

  line("Arduino CLI", artifact.arduinoCli);
  line("Arduino AVR core", artifact.arduinoAvrCore);
  line("Water Saver compile", compile.water);
  line("Streetlight compile", compile.streetlight);
  line("Alarm compile", compile.alarm);
  line("Wokwi CLI", artifact.wokwiCli);
  line("Wokwi token", artifact.wokwiToken);
  line("Streetlight simulation", simulation.streetlight);

  const overallPass =
    artifact.arduinoCli === "available" &&
    artifact.arduinoAvrCore === "available" &&
    compile.water === "PASS" &&
    compile.streetlight === "PASS" &&
    compile.alarm === "PASS" &&
    artifact.wokwiCli === "available" &&
    artifact.wokwiToken === "configured" &&
    simulation.streetlight === "PASS";
  line("Overall", overallPass ? "PASS" : "FAIL");
  process.exitCode = overallPass ? 0 : 1;
}

main().catch((error) => {
  line("Arduino CLI", "unavailable");
  line("Arduino AVR core", "unavailable");
  line("Water Saver compile", "UNAVAILABLE");
  line("Streetlight compile", "UNAVAILABLE");
  line("Alarm compile", "UNAVAILABLE");
  line("Wokwi CLI", "unavailable");
  line("Wokwi token", "absent");
  line("Streetlight simulation", "UNAVAILABLE");
  line("Overall", "FAIL", error instanceof Error ? error.message : "request failed");
  process.exitCode = 1;
});
