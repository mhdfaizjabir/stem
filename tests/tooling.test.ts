import { afterEach, describe, expect, it, vi } from "vitest";
import { rm } from "node:fs/promises";
import path from "node:path";
import {
  compileGeneratedSketch,
  isAllowedArduinoFqbn,
  parseArduinoMemory,
  type CommandRunner,
} from "@/lib/arduino-cli";
import {
  prepareWokwiProject,
  runWokwiSimulation,
  type WokwiOptions,
} from "@/lib/wokwi";
import {
  clearPartsSourcingCache,
  extractQarPrice,
  searchQatarParts,
} from "@/lib/parts-sourcing";
import type { PricedComponent, WokwiDiagram } from "@/lib/types";

vi.mock("server-only", () => ({}));

const artifactRoot = path.join(process.cwd(), ".tmp-wokwi-tests");

const diagram: WokwiDiagram = {
  version: 1,
  author: "test",
  editor: "wokwi",
  parts: [{ type: "wokwi-arduino-uno", id: "board", top: 0, left: 0, attrs: {} }],
  connections: [],
};

const bom: PricedComponent[] = [
  {
    componentId: "arduino-uno",
    name: "Arduino Uno",
    quantity: 1,
    unitPriceQar: 35,
    source: "demo-catalog",
    retailer: null,
    productUrl: null,
    fetchedAt: null,
    substitutes: [],
  },
];

afterEach(async () => {
  clearPartsSourcingCache();
  await rm(artifactRoot, { recursive: true, force: true }).catch(
    () => undefined,
  );
});

describe("Arduino CLI adapter", () => {
  it("enforces the board allowlist", () => {
    expect(isAllowedArduinoFqbn("arduino:avr:uno")).toBe(true);
    expect(isAllowedArduinoFqbn("arduino:avr:nano")).toBe(true);
    expect(isAllowedArduinoFqbn("esp32:esp32:esp32")).toBe(false);
  });

  it("returns unavailable with arduino-cli provenance when the CLI is missing", async () => {
    const runner: CommandRunner = async () => ({
      exitCode: 1,
      stdout: "",
      stderr: "not found",
    });
    const result = await compileGeneratedSketch(
      {
        boardTarget: "arduino:avr:uno",
        boardName: "Arduino Uno",
        code: "void setup(){}\nvoid loop(){}\n",
      },
      { runner },
    );
    expect(result.status).toBe("unavailable");
    expect(result.provenance).toBe("arduino-cli");
  });

  it("parses Arduino memory usage", () => {
    const parsed = parseArduinoMemory(
      "Sketch uses 1,234 bytes (3%) of program storage space.\nGlobal variables use 99 bytes (4%) of dynamic memory.",
    );
    expect(parsed?.sketchBytes).toBe(1234);
    expect(parsed?.globalPercent).toBe(4);
  });
});

describe("Wokwi adapter", () => {
  it("generates ready-only artifacts when Wokwi CLI is absent", async () => {
    const runner: WokwiOptions["runner"] = async () => ({
      exitCode: 1,
      stdout: "",
      stderr: "missing",
    });
    const result = await prepareWokwiProject(
      { sessionId: "s1", diagramJson: diagram, sketchSource: "void setup(){}" },
      { runner, artifactRoot },
    );
    expect(result.status).toBe("ready-only");
    expect(result.cliAvailable).toBe(false);
    expect(result.artifact?.diagramJson.version).toBe(1);
  });

  it("does not run simulation when token is missing", async () => {
    const runner: WokwiOptions["runner"] = async (_file, args) => ({
      exitCode: args.includes("--version") ? 0 : 1,
      stdout: "wokwi-cli 1.0.0",
      stderr: "",
    });
    const result = await runWokwiSimulation(
      { wokwiDiagram: diagram, code: { source: "void setup(){}" } },
      "s2",
      { runner, artifactRoot, token: "" },
    );
    expect(result.status).toBe("ready-only");
    expect(result.tokenPresent).toBe(false);
  });

  it("reports passed only when the Wokwi CLI run exits successfully", async () => {
    const runner: WokwiOptions["runner"] = async (_file, args) => ({
      exitCode: args.includes("--timeout") ? 0 : 0,
      stdout: args.includes("--timeout") ? "simulation complete" : "wokwi-cli 1.0.0",
      stderr: "",
    });
    const result = await runWokwiSimulation(
      { wokwiDiagram: diagram, code: { source: "void setup(){}" } },
      "s3",
      { runner, artifactRoot, token: "hidden-token" },
    );
    expect(result.status).toBe("passed");
    expect(result.provenance).toBe("wokwi-cli");
  });
});

describe("parts sourcing", () => {
  it("extracts explicit QAR prices only", () => {
    expect(extractQarPrice("Arduino Uno - QAR 49.50")).toBe(49.5);
    expect(extractQarPrice("Arduino Uno starter kit")).toBeNull();
  });

  it("does not fake live prices without a configured provider", async () => {
    const result = await searchQatarParts(bom, {
      provider: "none",
      now: () => 1000,
    });
    expect(result.provenance).toBe("demo-catalog");
    expect(result.liveTotalQar).toBeNull();
    expect(result.results[0].offers).toHaveLength(0);
  });

  it("labels explicit QAR search results as live Qatar prices", async () => {
    const fetcher = async () =>
      new Response(
        JSON.stringify({
          organic: [
            {
              title: "Arduino Uno Qatar QAR 55",
              link: "https://example.com/uno",
              snippet: "Available in Doha",
            },
          ],
        }),
      );
    const result = await searchQatarParts(bom, {
      provider: "serper",
      apiKey: "test",
      fetcher,
      now: () => 2000,
    });
    expect(result.results[0].offers[0].provenance).toBe("live Qatar price");
    expect(result.liveTotalQar).toBe(55);
  });

  it("serves cached prices inside TTL and refreshes after expiry", async () => {
    let calls = 0;
    const fetcher = async () => {
      calls += 1;
      return new Response(
        JSON.stringify({
          organic: [
            {
              title: `Arduino Uno QR ${40 + calls}`,
              link: "https://example.com/uno",
              snippet: "Qatar",
            },
          ],
        }),
      );
    };

    const first = await searchQatarParts(bom, {
      provider: "serper",
      apiKey: "test",
      fetcher,
      ttlMs: 100,
      now: () => 0,
    });
    const cached = await searchQatarParts(bom, {
      provider: "serper",
      apiKey: "test",
      fetcher,
      ttlMs: 100,
      now: () => 50,
    });
    const refreshed = await searchQatarParts(bom, {
      provider: "serper",
      apiKey: "test",
      fetcher,
      ttlMs: 100,
      now: () => 150,
    });

    expect(first.liveTotalQar).toBe(41);
    expect(cached.provenance).toBe("cached");
    expect(refreshed.liveTotalQar).toBe(42);
    expect(calls).toBe(2);
  });
});
