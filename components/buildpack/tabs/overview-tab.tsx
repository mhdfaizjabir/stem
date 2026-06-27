"use client";

import {
  CheckCircle2,
  Target,
  Sparkles,
  Layers,
  CircuitBoard,
  GitBranch,
} from "lucide-react";
import type { Blueprint, Session } from "@/lib/types";
import { Card } from "@/components/ui/card";
import { Badge, StatusBadge } from "@/components/ui/badge";

export function OverviewTab({
  session,
  blueprint,
}: {
  session: Session;
  blueprint: Blueprint;
}) {
  const pack = session.buildPack;
  const spec = session.generatedSpec;

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <div className="space-y-5 lg:col-span-2">
        <Card>
          <div className="p-5 sm:p-6">
            <div className="mb-2 flex items-center gap-2">
              <h3 className="text-lg font-semibold">About this build</h3>
              {pack?.introSource === "fanar" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-600">
                  <Sparkles className="h-3 w-3" /> Intro adapted by Fanar
                </span>
              )}
            </div>
            <p className="text-slate-600">{pack?.intro ?? blueprint.shortDescription}</p>
          </div>
        </Card>

        {spec && (
          <Card>
            <div className="p-5 sm:p-6">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <h3 className="flex items-center gap-2 text-lg font-semibold">
                  <CircuitBoard className="h-5 w-5 text-brand-600" />
                  Resolved build
                </h3>
                <Badge tone="brand">{spec.board.name}</Badge>
                <StatusBadge status={spec.validation.status} />
              </div>
              <p className="text-sm text-slate-600">
                {pack?.selectionReason ??
                  `Selected the verified ${blueprint.title} blueprint.`}
              </p>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {spec.circuit.pinMap.map((pin) => (
                  <div
                    key={`${pin.pin}-${pin.connectedTo}`}
                    className="flex items-start gap-2 rounded-lg border border-border px-3 py-2 text-sm"
                  >
                    <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono text-xs text-white">
                      {pin.pin}
                    </span>
                    <span className="min-w-0 text-slate-600">
                      {pin.connectedTo}
                      {pin.mode && (
                        <span className="block text-xs text-slate-400">
                          {pin.mode}
                        </span>
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        )}

        <Card>
          <div className="p-5 sm:p-6">
            <h3 className="mb-3 flex items-center gap-2 text-lg font-semibold">
              <Target className="h-5 w-5 text-brand-600" />
              Learning outcomes
            </h3>
            <ul className="space-y-2">
              {blueprint.learningOutcomes.map((o) => (
                <li key={o} className="flex items-start gap-2 text-sm text-slate-700">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-500" />
                  {o}
                </li>
              ))}
            </ul>
          </div>
        </Card>

        <Card>
          <div className="p-5 sm:p-6">
            <h3 className="mb-3 text-lg font-semibold">Why this build was chosen</h3>
            <ul className="space-y-2">
              {(pack?.whyChosen ?? []).map((r) => (
                <li key={r} className="flex items-start gap-2 text-sm text-slate-700">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-brand-500" />
                  {r}
                </li>
              ))}
            </ul>
          </div>
        </Card>

        {pack?.adaptations && pack.adaptations.length > 0 && (
          <Card>
            <div className="p-5 sm:p-6">
              <h3 className="mb-3 flex items-center gap-2 text-lg font-semibold">
                <GitBranch className="h-5 w-5 text-brand-600" />
                Adapted for this brief
              </h3>
              <ul className="space-y-2">
                {pack.adaptations.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2 text-sm text-slate-700"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-brand-500" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </Card>
        )}
      </div>

      <div className="space-y-5">
        <Card>
          <div className="p-5 sm:p-6">
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
              Constraints satisfied
            </h3>
            <ul className="space-y-2.5">
              {(pack?.satisfiedConstraints ?? []).map((c) => (
                <li key={c.label} className="flex items-start justify-between gap-2">
                  <span className="text-sm text-slate-600">{c.label}</span>
                  <StatusBadge status={c.status} />
                </li>
              ))}
            </ul>
          </div>
        </Card>

        <Card>
          <div className="p-5 sm:p-6">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
              <Layers className="h-4 w-4" />
              Also considered
            </h3>
            <ul className="space-y-2">
              {session.candidates.map((c) => (
                <li
                  key={c.blueprintId}
                  className="flex items-center justify-between gap-2 text-sm"
                >
                  <span
                    className={
                      c.blueprintId === blueprint.id
                        ? "font-medium text-brand-700"
                        : "text-slate-600"
                    }
                  >
                    {c.title}
                    {c.blueprintId === blueprint.id && " (selected)"}
                  </span>
                  <span className="text-xs text-slate-400">score {c.score}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-slate-400">
              Ranking blends topic match, grade/skill fit, time, and validator
              results.
            </p>
          </div>
        </Card>

        <Card>
          <div className="p-5 sm:p-6">
            <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
              Safety notes
            </h3>
            <ul className="space-y-1.5 text-sm text-slate-600">
              {[...blueprint.safety.notes, ...blueprint.safety.hazards].map((n) => (
                <li key={n}>• {n}</li>
              ))}
            </ul>
          </div>
        </Card>
      </div>
    </div>
  );
}
