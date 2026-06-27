"use client";

import {
  Sparkles,
  ShieldCheck,
  Cpu,
  PlayCircle,
  Wallet,
  Download,
  CircuitBoard,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import type { Session } from "@/lib/types";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { CodeBlock } from "@/components/buildpack/code-block";
import { DynamicWiring } from "@/components/wiring/dynamic-wiring";
import { pricingLabel } from "@/lib/pricing";
import { ConceptScene } from "@/components/buildpack/concept-scene";

function download(filename: string, content: string, type = "text/plain") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function EngineeringTab({ session }: { session: Session }) {
  const spec = session.generatedSpec;
  if (!spec) {
    return (
      <Card>
        <div className="p-8 text-center text-slate-500">
          No generated engineering spec for this session.
        </div>
      </Card>
    );
  }

  const total = spec.bom.reduce(
    (s, b) => s + b.unitPriceQar * b.quantity,
    0,
  );

  return (
    <div className="space-y-5">
      {/* provenance banner */}
      <Card>
        <div className="flex flex-col gap-4 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <CircuitBoard className="h-5 w-5 text-brand-600" />
                <h3 className="text-lg font-semibold">{spec.title}</h3>
              </div>
              <p className="mt-1 text-sm text-slate-600">{spec.deviceBehavior}</p>
            </div>
            <StatusBadge status={spec.validation.status} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge tone={spec.provenance.design === "fanar" ? "brand" : "neutral"}>
              <Sparkles className="h-3.5 w-3.5" />
              {spec.provenance.design === "fanar" ? "Fanar-designed" : "Deterministic design"}
            </Badge>
            <Badge tone="safe">
              <ShieldCheck className="h-3.5 w-3.5" /> Deterministically validated
            </Badge>
            <Badge tone="neutral">
              <Cpu className="h-3.5 w-3.5" />
              {spec.compile.status === "passed"
                ? "Compiled"
                : "Compile: tool unavailable"}
            </Badge>
            <Badge tone="brand">
              <PlayCircle className="h-3.5 w-3.5" />
              {spec.simulation.status === "passed"
                ? "Wokwi simulation passed"
                : "Wokwi simulation not run"}
            </Badge>
            <Badge tone="warn">
              <Wallet className="h-3.5 w-3.5" /> Demo catalog pricing
            </Badge>
          </div>
          <p className="text-xs text-slate-400">
            Fanar designed the <em>intent</em>; the board, pins, wiring, and code
            were produced and validated deterministically — so no model invents
            unsafe electronics. Board: <strong>{spec.board.name}</strong> (
            {spec.board.fqbn}).
          </p>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* wiring */}
        <div className="lg:col-span-2">
          <Card className="mb-5">
            <div className="p-5 sm:p-6">
              <h3 className="mb-3 text-lg font-semibold">Project concept</h3>
              <ConceptScene spec={spec} />
            </div>
          </Card>
          <Card>
            <div className="p-5 sm:p-6">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-lg font-semibold">Technical blueprint</h3>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    download(
                      "diagram.json",
                      JSON.stringify(spec.wokwiDiagram, null, 2),
                      "application/json",
                    )
                  }
                >
                  <Download className="h-4 w-4" /> diagram.json
                </Button>
              </div>
              <DynamicWiring graph={spec.circuit} />
            </div>
          </Card>
        </div>

        {/* pin map + validation */}
        <div className="space-y-5">
          <Card>
            <div className="p-5 sm:p-6">
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
                Pin assignments
              </h3>
              <ul className="space-y-2">
                {spec.circuit.pinMap.map((p) => (
                  <li key={p.pin} className="flex items-start gap-2.5 rounded-lg bg-slate-50 px-3 py-2 text-sm">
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

          <Card>
            <div className="p-5 sm:p-6">
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
                Validation
              </h3>
              <ul className="space-y-2">
                {spec.validation.checks.map((c, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    {c.status === "pass" ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-500" />
                    ) : (
                      <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-500" />
                    )}
                    <span className="text-slate-600">
                      <span className="font-medium capitalize">{c.name}:</span> {c.detail}
                    </span>
                  </li>
                ))}
              </ul>
              {spec.compatibilityWarnings.length > 0 && (
                <div className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-700">
                  {spec.compatibilityWarnings.join(" ")}
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* BOM with pricing provenance */}
      <Card>
        <div className="p-5 sm:p-6">
          <h3 className="mb-3 text-lg font-semibold">Dynamic component list</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-slate-400">
                  <th className="py-2 pr-3 font-medium">Component</th>
                  <th className="px-3 py-2 font-medium">Qty</th>
                  <th className="px-3 py-2 font-medium">Unit (QAR)</th>
                  <th className="px-3 py-2 font-medium">Source</th>
                </tr>
              </thead>
              <tbody>
                {spec.bom.map((b) => (
                  <tr key={b.componentId} className="border-b border-border/60 last:border-0">
                    <td className="py-2 pr-3 font-medium text-slate-800">{b.name}</td>
                    <td className="px-3 py-2 text-slate-600">{b.quantity}</td>
                    <td className="px-3 py-2 text-slate-600">{b.unitPriceQar}</td>
                    <td className="px-3 py-2">
                      <Badge tone={b.source === "live" ? "safe" : b.source === "cached" ? "brand" : "neutral"}>
                        {pricingLabel(b.source)}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex items-center justify-between">
            <p className="text-xs text-slate-400">
              Prices are demo-catalog estimates. A live Qatar search adapter can
              be enabled later — labels never claim a fake live price.
            </p>
            <span className="text-sm">
              Total ≈ <span className="font-semibold text-brand-700">{total} QAR</span>
            </span>
          </div>
        </div>
      </Card>

      {/* generated code */}
      <Card>
        <div className="p-5 sm:p-6">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-lg font-semibold">Generated code</h3>
            <Button
              variant="outline"
              size="sm"
              onClick={() => download(spec.code.filename, spec.code.source)}
            >
              <Download className="h-4 w-4" /> {spec.code.filename}
            </Button>
          </div>
          <CodeBlock code={spec.code.source} filename={spec.code.filename} />
          <div className="mt-3 flex flex-col gap-2 text-xs text-slate-500">
            <p>⚙️ {spec.compile.detail}</p>
            <p>Simulation: {spec.simulation.logsSummary}</p>
            {spec.simulation.reason && <p>{spec.simulation.reason}</p>}
          </div>
        </div>
      </Card>
    </div>
  );
}
