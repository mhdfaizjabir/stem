"use client";

import { AlertTriangle, CircuitBoard } from "lucide-react";
import type { Blueprint, Session } from "@/lib/types";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { WiringDiagram } from "@/components/wiring/wiring-diagram";
import { DynamicWiring } from "@/components/wiring/dynamic-wiring";

/**
 * Wiring renders the RESOLVED circuit graph from the generated spec, so it is
 * always identical to what the Code, Engineering, and Build Guide tabs show.
 * The verified blueprint only contributes its trusted "common mistakes" tips.
 * If no generated spec exists (legacy session), it falls back to the static
 * blueprint diagram.
 */
export function WiringTab({
  session,
  blueprint,
}: {
  session: Session;
  blueprint: Blueprint;
}) {
  const spec = session.generatedSpec;

  if (!spec) {
    const { wiring } = blueprint;
    return (
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card>
            <div className="p-5 sm:p-6">
              <h3 className="text-lg font-semibold">Wiring diagram</h3>
              <p className="mb-4 mt-1 text-sm text-slate-600">{wiring.summary}</p>
              <WiringDiagram wiring={wiring} />
            </div>
          </Card>
        </div>
        <Card>
          <div className="p-5 sm:p-6">
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
              Pin map
            </h3>
            <ul className="space-y-2">
              {wiring.pinMap.map((p) => (
                <li key={p.pin} className="flex items-start gap-3 rounded-lg bg-slate-50 px-3 py-2 text-sm">
                  <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono text-xs text-white">
                    {p.pin}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-slate-700">{p.connectedTo}</span>
                    {p.mode && <span className="block text-xs text-slate-400">{p.mode}</span>}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </div>
    );
  }

  const circuit = spec.circuit;

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <div className="lg:col-span-2">
        <Card>
          <div className="p-5 sm:p-6">
            <div className="mb-1 flex items-center justify-between">
              <h3 className="text-lg font-semibold">Wiring diagram</h3>
              <Badge tone="brand">
                <CircuitBoard className="h-3.5 w-3.5" /> {circuit.boardName}
              </Badge>
            </div>
            <p className="mb-4 text-sm text-slate-600">
              Rendered from the resolved circuit for{" "}
              <span className="font-medium">{blueprint.title}</span> — the same
              board, pins, and parts used by the Code and Engineering tabs.
            </p>
            <DynamicWiring graph={circuit} />
            <p className="mt-3 text-xs text-slate-400">
              Colours: red = 5V, dark = GND, green = analog, blue = digital,
              purple = PWM.
            </p>
          </div>
        </Card>
      </div>

      <div className="space-y-5">
        <Card>
          <div className="p-5 sm:p-6">
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
              Pin map
            </h3>
            <ul className="space-y-2">
              {circuit.pinMap.map((p) => (
                <li
                  key={`${p.pin}-${p.connectedTo}`}
                  className="flex items-start gap-3 rounded-lg bg-slate-50 px-3 py-2 text-sm"
                >
                  <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono text-xs text-white">
                    {p.pin}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-slate-700">{p.connectedTo}</span>
                    {p.mode && (
                      <span className="block text-xs text-slate-400">{p.mode}</span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </Card>

        <Card>
          <div className="p-5 sm:p-6">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-amber-600">
              <AlertTriangle className="h-4 w-4" />
              Common mistakes
            </h3>
            <ul className="space-y-1.5 text-sm text-slate-600">
              {blueprint.wiring.commonMistakes.map((m) => (
                <li key={m}>• {m}</li>
              ))}
            </ul>
          </div>
        </Card>
      </div>

      <div className="lg:col-span-3">
        <Card>
          <div className="p-5 sm:p-6">
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
              Connection checklist
            </h3>
            <div className="grid gap-2 sm:grid-cols-2">
              {circuit.wires.map((c, i) => (
                <div
                  key={`${c.from}-${c.to}-${i}`}
                  className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm"
                >
                  <span className="font-medium text-slate-700">{c.from}</span>
                  <span className="text-brand-500">→</span>
                  <span className="text-slate-600">{c.to}</span>
                  {c.note && (
                    <span className="ml-auto text-xs text-slate-400">{c.note}</span>
                  )}
                </div>
              ))}
            </div>
            {circuit.resistors.length > 0 && (
              <p className="mt-3 text-xs text-slate-500">
                Resistors:{" "}
                {circuit.resistors
                  .map((r) => `${r.ohms} Ω (${r.mode})`)
                  .join(", ")}
                .
              </p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
