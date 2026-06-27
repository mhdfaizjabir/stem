#!/usr/bin/env node
import { execFile } from "node:child_process";

const compileOnly = process.argv.includes("--compile-check");

function run(file, args, timeout = 8000) {
  return new Promise((resolve) => {
    execFile(
      file,
      args,
      { timeout, windowsHide: true, maxBuffer: 1024 * 1024 },
      (error, stdout, stderr) => {
        resolve({
          ok: !error,
          stdout: stdout.toString().trim(),
          stderr: stderr.toString().trim(),
        });
      },
    );
  });
}

function line(label, status, detail = "") {
  console.log(`${label}: ${status}${detail ? ` - ${detail}` : ""}`);
}

async function arduino() {
  const version = await run(process.env.ARDUINO_CLI_PATH || "arduino-cli", [
    "version",
  ]);
  if (!version.ok) {
    line("Arduino CLI", "unavailable", first(version.stderr || version.stdout));
    return;
  }
  line("Arduino CLI", "available", first(version.stdout || version.stderr));
  const cores = await run(process.env.ARDUINO_CLI_PATH || "arduino-cli", [
    "core",
    "list",
  ]);
  line(
    "Arduino installed board cores",
    cores.ok ? "reported" : "unavailable",
    cores.ok ? first(cores.stdout || "No cores reported") : first(cores.stderr),
  );
}

async function wokwi() {
  const version = await run(process.env.WOKWI_CLI_PATH || "wokwi-cli", [
    "--version",
  ]);
  line(
    "Wokwi CLI",
    version.ok ? "available" : "unavailable",
    first(version.stdout || version.stderr),
  );
  line(
    "Wokwi token",
    process.env.WOKWI_CLI_TOKEN ? "present" : "absent",
    "value hidden",
  );
}

function search() {
  const provider = process.env.SEARCH_PROVIDER || "none";
  const key = process.env.SEARCH_API_KEY ? "present" : "absent";
  line("Search provider", provider, `API key ${key}; value hidden`);
}

function first(text) {
  return text.split(/\r?\n/).find(Boolean)?.slice(0, 180) ?? "";
}

await arduino();
if (!compileOnly) {
  await wokwi();
  search();
}
