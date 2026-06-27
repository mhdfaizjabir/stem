"use client";

import * as React from "react";
import {
  Check,
  AlertTriangle,
  Repeat,
  Loader2,
  Search,
  ExternalLink,
} from "lucide-react";
import type { Blueprint, PartsSearchResponse, Session } from "@/lib/types";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { normaliseMaterial } from "@/lib/utils";
import { pricingLabel } from "@/lib/pricing";

export function MaterialsTab({
  session,
  blueprint,
  update,
}: {
  session: Session;
  blueprint: Blueprint;
  update: (patch: (s: Session) => Session) => void;
}) {
  const [busy, setBusy] = React.useState(false);
  const [parts, setParts] = React.useState<PartsSearchResponse | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const spec = session.generatedSpec;
  const owned = session.resolved.materialsAvailable
    .map(normaliseMaterial)
    .filter((o) => o.length > 1);

  const isOwned = (name: string) => {
    const n = normaliseMaterial(name);
    return owned.some((o) => n.includes(o) || o.includes(n));
  };

  const missing = session.validation?.missingMaterials ?? [];
  const budgetQar = session.resolved.budgetQar;
  const bomTotal = spec
    ? spec.bom.reduce((s, b) => s + b.unitPriceQar * b.quantity, 0)
    : (session.validation?.estimatedCostQar ?? blueprint.estimatedCostQar);
  const overBudget = budgetQar != null && bomTotal > budgetQar;

  async function searchParts() {
    const bom = spec?.bom;
    if (!bom?.length) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/parts/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bom }),
      });
      const data = (await res.json()) as PartsSearchResponse;
      if (!res.ok) throw new Error(data.note ?? "Parts search failed.");
      setParts(data);
      update((s) => ({
        ...s,
        generatedSpec: s.generatedSpec
          ? {
              ...s.generatedSpec,
              provenance: {
                ...s.generatedSpec.provenance,
                pricing:
                  data.provenance === "live Qatar price"
                    ? "live"
                    : data.provenance === "cached"
                      ? "cached"
                      : "demo-catalog",
              },
            }
          : s.generatedSpec,
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Parts search failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      {missing.length > 0 && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0" />
          <div>
            <p className="font-medium">Missing required material(s)</p>
            <p className="mt-0.5">
              You may need to source: {missing.join(", ")}. Check the approved
              substitutes below, or ask your teacher.
            </p>
          </div>
        </div>
      )}

      {spec ? (
        <Card>
          <div className="border-b border-border px-5 py-3 text-sm text-slate-500">
            Resolved bill of materials for{" "}
            <span className="font-medium text-slate-700">{blueprint.title}</span>{" "}
            — the exact parts in the wiring and code.
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-slate-400">
                  <th className="px-5 py-3 font-medium">Item</th>
                  <th className="px-3 py-3 font-medium">Qty</th>
                  <th className="px-3 py-3 font-medium">Unit (QAR)</th>
                  <th className="px-3 py-3 font-medium">Source</th>
                  <th className="px-3 py-3 font-medium">Need / have</th>
                  <th className="px-5 py-3 font-medium">Substitutes</th>
                </tr>
              </thead>
              <tbody>
                {spec.bom.map((b) => {
                  const have = isOwned(b.name);
                  return (
                    <tr
                      key={b.componentId}
                      className="border-b border-border/60 last:border-0"
                    >
                      <td className="px-5 py-3 font-medium text-slate-800">
                        {b.name}
                      </td>
                      <td className="px-3 py-3 text-slate-600">{b.quantity}</td>
                      <td className="px-3 py-3 text-slate-600">
                        {b.unitPriceQar > 0 ? b.unitPriceQar : "free"}
                      </td>
                      <td className="px-3 py-3">
                        <Badge
                          tone={
                            b.source === "live"
                              ? "safe"
                              : b.source === "cached"
                                ? "brand"
                                : "neutral"
                          }
                        >
                          {pricingLabel(b.source)}
                        </Badge>
                      </td>
                      <td className="px-3 py-3">
                        {have ? (
                          <Badge tone="safe">
                            <Check className="h-3.5 w-3.5" /> Have
                          </Badge>
                        ) : (
                          <Badge tone="warn">Need</Badge>
                        )}
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-500">
                        {b.substitutes.length ? (
                          <span className="inline-flex items-center gap-1">
                            <Repeat className="h-3 w-3" />
                            {b.substitutes.join(", ")}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-5 py-4">
            <span className="text-sm text-slate-500">
              Estimated total ≈{" "}
              <span className="font-semibold text-slate-800">{bomTotal} QAR</span>
            </span>
            {budgetQar != null && (
              <Badge tone={overBudget ? "warn" : "safe"}>
                {overBudget
                  ? `Over the ${budgetQar} QAR budget`
                  : `Within the ${budgetQar} QAR budget`}
              </Badge>
            )}
          </div>
        </Card>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-slate-400">
                  <th className="px-5 py-3 font-medium">Item</th>
                  <th className="px-3 py-3 font-medium">Qty</th>
                  <th className="px-3 py-3 font-medium">Est. cost</th>
                </tr>
              </thead>
              <tbody>
                {blueprint.materials.map((m) => (
                  <tr key={m.name} className="border-b border-border/60 last:border-0">
                    <td className="px-5 py-3 font-medium text-slate-800">{m.name}</td>
                    <td className="px-3 py-3 text-slate-600">{m.quantity}</td>
                    <td className="px-3 py-3 text-slate-600">
                      {m.estimatedCostQar > 0 ? `${m.estimatedCostQar} QAR` : "free"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <p className="text-xs text-slate-400">
        Prices are demo catalog estimates in QAR for planning only. Use the live
        Qatar search below for verified retailer prices when a provider is
        configured.
      </p>

      {spec && (
        <Card>
          <div className="space-y-4 p-5 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h3 className="flex items-center gap-2 text-lg font-semibold">
                  <Search className="h-5 w-5 text-brand-600" />
                  Qatar parts sourcing
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Searches configured providers server-side. Prices are marked
                  live only when a result explicitly includes QAR/QR.
                </p>
              </div>
              <Button type="button" onClick={searchParts} disabled={busy}>
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
                Search Qatar Prices
              </Button>
            </div>

            {error && (
              <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
                {error}
              </p>
            )}

            {parts ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <Badge tone={parts.liveTotalQar != null ? "safe" : "warn"}>
                    {parts.liveTotalQar != null
                      ? `Live total: ${parts.liveTotalQar} QAR`
                      : `Estimate: ${parts.estimateTotalQar} QAR`}
                  </Badge>
                  <Badge tone={parts.configured ? "brand" : "neutral"}>
                    Provider: {parts.provider}
                  </Badge>
                  <span className="text-xs text-slate-400">
                    Last checked: {new Date(parts.checkedAt).toLocaleString()}
                  </span>
                </div>
                <p className="text-sm text-slate-500">{parts.note}</p>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-slate-400">
                        <th className="py-2 pr-3 font-medium">Component</th>
                        <th className="px-3 py-2 font-medium">Status</th>
                        <th className="px-3 py-2 font-medium">Offer</th>
                        <th className="px-3 py-2 font-medium">Substitutes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {parts.results.map((r) => {
                        const offer = r.offers[0];
                        return (
                          <tr key={r.componentId} className="border-b border-border/60 last:border-0">
                            <td className="py-2 pr-3 font-medium text-slate-800">
                              {r.name} x{r.quantity}
                            </td>
                            <td className="px-3 py-2">
                              <Badge tone={r.status === "live" ? "safe" : r.status === "cached" ? "brand" : "neutral"}>
                                {r.label}
                              </Badge>
                            </td>
                            <td className="px-3 py-2 text-slate-600">
                              {offer ? (
                                <a
                                  href={offer.productUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-brand-700 hover:underline"
                                >
                                  {offer.retailer}: {offer.priceQar} QAR
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              ) : (
                                "No verified local offer found"
                              )}
                            </td>
                            <td className="px-3 py-2 text-xs text-slate-500">
                              {r.substitutes.length ? r.substitutes.join(", ") : "-"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                No live sourcing run yet. Until a configured provider returns
                explicit QAR prices, budget totals remain demo catalog estimates.
              </p>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
