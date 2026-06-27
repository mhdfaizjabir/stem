"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, HelpCircle, PackageOpen, ArrowLeft } from "lucide-react";
import type { Blueprint, Session } from "@/lib/types";
import { SiteHeader } from "@/components/brand";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { BuildPackView } from "@/components/buildpack/build-pack-view";
import { loadActiveSession } from "@/lib/storage";
import { getBlueprint } from "@/data/blueprints";
import { blueprintFromSession } from "@/lib/dynamic-blueprint";

export default function ProjectPage() {
  const [state, setState] = React.useState<
    | { status: "loading" }
    | { status: "empty" }
    | { status: "message"; session: Session }
    | { status: "ready"; session: Session; blueprint: Blueprint }
  >({ status: "loading" });

  React.useEffect(() => {
    // Read the persisted session from localStorage once on mount. This must run
    // in an effect (not a lazy initializer) to avoid an SSR/hydration mismatch.
    const session = loadActiveSession();
    const blueprint = session
      ? blueprintFromSession(session) ??
        (session.selectedBlueprintId
          ? getBlueprint(session.selectedBlueprintId)
          : undefined)
      : undefined;
    const next =
      session && blueprint
        ? ({ status: "ready", session, blueprint } as const)
        : session
          ? ({ status: "message", session } as const)
          : ({ status: "empty" } as const);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(next);
  }, []);

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          {state.status === "loading" && (
            <div className="grid place-items-center py-24 text-slate-400">
              Loading your Build Pack…
            </div>
          )}

          {state.status === "empty" && (
            <div className="mx-auto max-w-md py-20 text-center">
              <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-brand-50 text-brand-600">
                <PackageOpen className="h-8 w-8" />
              </span>
              <h1 className="mt-5 text-2xl font-bold">No active Build Pack</h1>
              <p className="mt-2 text-slate-600">
                Start a build and GenBuilders will generate a verified, guided
                Build Pack here.
              </p>
              <Link href="/create" className="mt-6 inline-block">
                <Button size="lg">
                  <ArrowLeft className="h-4 w-4" /> Start a build
                </Button>
              </Link>
            </div>
          )}

          {state.status === "message" && (
            <div className="mx-auto max-w-2xl py-20">
              <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
                <div className="flex items-start gap-3">
                  <span className="grid h-11 w-11 flex-shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-600">
                    {state.session.resultState === "needs_clarification" ? (
                      <HelpCircle className="h-6 w-6" />
                    ) : (
                      <AlertTriangle className="h-6 w-6" />
                    )}
                  </span>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      {state.session.resultState.replace(/_/g, " ")}
                    </p>
                    <h1 className="mt-1 text-2xl font-bold">
                      {state.session.resultState === "needs_clarification"
                        ? "One detail needed"
                        : state.session.resultState === "blocked"
                          ? "Request blocked for safety"
                          : "Not verified yet"}
                    </h1>
                    <p className="mt-3 text-slate-600">
                      Current request: &quot;{state.session.input.rawRequest}&quot;
                    </p>
                    {state.session.clarificationQuestion && (
                      <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
                        {state.session.clarificationQuestion}
                        {state.session.resolvedFamilyName && (
                          <p className="mt-2 text-sm">
                            Safe default available: {state.session.resolvedFamilyName}.
                          </p>
                        )}
                      </div>
                    )}
                    {!state.session.clarificationQuestion && (
                      <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                        GenBuilders did not create wiring, code, simulation, compile,
                        sourcing, or a Build Pack for this request because no complete
                        verified module family is available.
                      </div>
                    )}
                    <Link href="/create" className="mt-6 inline-block">
                      <Button>
                        <ArrowLeft className="h-4 w-4" /> Refine request
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )}

          {state.status === "ready" && (
            <BuildPackView
              initialSession={state.session}
              blueprint={state.blueprint}
            />
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
