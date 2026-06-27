"use client";

import * as React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Download,
  Loader2,
  PlayCircle,
} from "lucide-react";
import type {
  ArduinoCompileResult,
  Blueprint,
  Session,
  WokwiSimulationResult,
} from "@/lib/types";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CodeBlock } from "@/components/buildpack/code-block";

function download(filename: string, content: string, type = "text/plain") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function CodeTab({
  session,
  blueprint,
  update,
}: {
  session: Session;
  blueprint: Blueprint;
  update: (patch: (s: Session) => Session) => void;
}) {
  const generated = session.generatedSpec;
  const code = generated?.code ?? blueprint.code;
  const compile = generated?.compile;
  const simulation = generated?.simulation;
  const [compileBusy, setCompileBusy] = React.useState(false);
  const [simulateBusy, setSimulateBusy] = React.useState(false);
  const [compileError, setCompileError] = React.useState<string | null>(null);
  const [simulateError, setSimulateError] = React.useState<string | null>(null);

  async function verifyArduinoCode() {
    if (!generated) return;
    setCompileBusy(true);
    setCompileError(null);
    try {
      const res = await fetch("/api/compile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spec: generated }),
      });
      const result = (await res.json()) as ArduinoCompileResult;
      if (!res.ok) throw new Error(result.detail ?? "Compile request failed.");
      update((s) => ({
        ...s,
        generatedSpec: s.generatedSpec
          ? { ...s.generatedSpec, compile: result }
          : s.generatedSpec,
      }));
    } catch (err) {
      setCompileError(err instanceof Error ? err.message : "Compile failed.");
    } finally {
      setCompileBusy(false);
    }
  }

  async function prepareOrRunSimulation(action: "prepare" | "run") {
    if (!generated) return;
    setSimulateBusy(true);
    setSimulateError(null);
    try {
      const res = await fetch("/api/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          sessionId: session.sessionId,
          spec: generated,
        }),
      });
      const result = (await res.json()) as WokwiSimulationResult;
      if (!res.ok)
        throw new Error(result.reason ?? "Simulation request failed.");
      update((s) => ({
        ...s,
        generatedSpec: s.generatedSpec
          ? { ...s.generatedSpec, simulation: result }
          : s.generatedSpec,
      }));
      if (result.artifact) {
        download(
          `wokwi-project-${session.sessionId}.json`,
          JSON.stringify(
            {
              files: {
                "diagram.json": result.artifact.diagramJson,
                "sketch.ino": result.artifact.sketchSource,
              },
              note: "Extract these two files into one Wokwi project folder.",
            },
            null,
            2,
          ),
          "application/json",
        );
      }
    } catch (err) {
      setSimulateError(
        err instanceof Error ? err.message : "Simulation request failed.",
      );
    } finally {
      setSimulateBusy(false);
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0" />
          <p>{code.uploadWarning}</p>
        </div>
        <CodeBlock code={code.source} filename={code.filename} />
        <p className="text-xs text-slate-400">
          Code is assembled from verified modules. There is no board upload
          action here; use Arduino IDE or Arduino CLI on your machine.
        </p>

        {generated && (
          <Card>
            <div className="space-y-4 p-5 sm:p-6">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h3 className="flex items-center gap-2 text-lg font-semibold">
                    <Cpu className="h-5 w-5 text-brand-600" />
                    Arduino CLI verification
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Compiles the generated sketch server-side for{" "}
                    <span className="font-medium">{generated.board.name}</span>.
                  </p>
                </div>
                <Button
                  type="button"
                  onClick={verifyArduinoCode}
                  disabled={compileBusy}
                >
                  {compileBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Cpu className="h-4 w-4" />
                  )}
                  Verify Arduino Code
                </Button>
              </div>
              {compile && <CompileResult result={compile} />}
              {compileError && (
                <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
                  {compileError}
                </p>
              )}
            </div>
          </Card>
        )}

        {generated && (
          <Card>
            <div className="space-y-4 p-5 sm:p-6">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h3 className="flex items-center gap-2 text-lg font-semibold">
                    <PlayCircle className="h-5 w-5 text-brand-600" />
                    Wokwi simulation
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Generates `diagram.json` and `sketch.ino` from the validated
                    circuit and code.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => prepareOrRunSimulation("prepare")}
                    disabled={simulateBusy}
                  >
                    {simulateBusy ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="h-4 w-4" />
                    )}
                    Download Wokwi Project
                  </Button>
                  {simulation?.cliAvailable && simulation.tokenPresent && (
                    <Button
                      type="button"
                      onClick={() => prepareOrRunSimulation("run")}
                      disabled={simulateBusy}
                    >
                      <PlayCircle className="h-4 w-4" />
                      Run Simulation
                    </Button>
                  )}
                </div>
              </div>
              {simulation && <SimulationResult result={simulation} />}
              {simulateError && (
                <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
                  {simulateError}
                </p>
              )}
            </div>
          </Card>
        )}
      </div>

      <Card>
        <div className="p-5 sm:p-6">
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
            Line-by-line explanation
          </h3>
          <ul className="space-y-3">
            {code.lineExplanations.map((e) => (
              <li key={e.lines}>
                <span className="inline-block rounded-md bg-slate-900 px-2 py-0.5 font-mono text-xs text-white">
                  Lines {e.lines}
                </span>
                <p className="mt-1.5 text-sm text-slate-600">{e.explanation}</p>
              </li>
            ))}
          </ul>
        </div>
      </Card>
    </div>
  );
}

function CompileResult({ result }: { result: ArduinoCompileResult }) {
  const tone =
    result.status === "passed"
      ? "safe"
      : result.status === "failed"
        ? "danger"
        : "neutral";
  return (
    <div className="rounded-2xl border border-border bg-slate-50 p-4">
      <Badge tone={tone}>
        {result.status === "passed" && <CheckCircle2 className="h-3.5 w-3.5" />}
        {result.status === "passed"
          ? `Compiled successfully for ${labelBoard(result.boardTarget)}`
          : result.status === "failed"
            ? "Compilation failed"
            : "Arduino CLI unavailable"}
      </Badge>
      <p className="mt-2 text-sm text-slate-600">{result.detail}</p>
      {result.memoryUsage && (
        <p className="mt-2 text-xs text-slate-500">
          Sketch: {result.memoryUsage.sketchBytes ?? "?"} bytes
          {result.memoryUsage.sketchPercent != null
            ? ` (${result.memoryUsage.sketchPercent}%)`
            : ""}
          {" | "}
          Globals: {result.memoryUsage.globalBytes ?? "?"} bytes
          {result.memoryUsage.globalPercent != null
            ? ` (${result.memoryUsage.globalPercent}%)`
            : ""}
        </p>
      )}
      {result.compilerErrors.length > 0 && (
        <pre className="mt-3 overflow-x-auto rounded-xl bg-slate-900 p-3 text-xs text-white">
          {result.compilerErrors.join("\n")}
        </pre>
      )}
    </div>
  );
}

function SimulationResult({ result }: { result: WokwiSimulationResult }) {
  const tone =
    result.status === "passed"
      ? "safe"
      : result.status === "failed"
        ? "danger"
        : result.status === "unavailable"
          ? "neutral"
          : "brand";
  return (
    <div className="rounded-2xl border border-border bg-slate-50 p-4">
      <Badge tone={tone}>
        {result.status === "passed"
          ? "Simulation passed"
          : result.status === "failed"
            ? "Simulation failed"
            : result.status === "ready-only"
              ? "Simulation not run"
              : "Simulation unavailable"}
      </Badge>
      <p className="mt-2 text-sm text-slate-600">{result.logsSummary}</p>
      {result.reason && (
        <p className="mt-1 text-xs text-slate-500">{result.reason}</p>
      )}
    </div>
  );
}

function labelBoard(fqbn: string) {
  if (fqbn === "arduino:avr:uno") return "Arduino Uno";
  if (fqbn === "arduino:avr:nano") return "Arduino Nano";
  return fqbn;
}
