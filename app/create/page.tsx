"use client";

import * as React from "react";
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowRight, AlertTriangle, RotateCcw, ShieldAlert } from "lucide-react";
import type { ProjectBriefInput, Session } from "@/lib/types";
import { SiteHeader } from "@/components/brand";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  ProjectBriefForm,
  type BriefFormPreset,
} from "@/components/brief/project-brief-form";
import { AgentWorkflowTimeline } from "@/components/workflow/agent-workflow-timeline";
import { BriefUnderstanding } from "@/components/workflow/brief-understanding";
import { saveSession } from "@/lib/storage";
import { blueprints } from "@/data/blueprints";

type Phase = "form" | "running" | "result";

function CreateInner() {
  const router = useRouter();
  const params = useSearchParams();

  const preset: BriefFormPreset = React.useMemo(() => {
    const intent = params.get("intent") as BriefFormPreset["intent"];
    const blueprintId = params.get("blueprint");
    const demo = params.get("demo") === "water";
    const bp = blueprintId
      ? blueprints.find((b) => b.id === blueprintId)
      : undefined;
    return {
      intent: intent ?? null,
      blueprintRequest: bp
        ? `I want to build a ${bp.title} — ${bp.tagline}`
        : null,
      demo,
    };
  }, [params]);

  const [phase, setPhase] = React.useState<Phase>("form");
  const [session, setSession] = React.useState<Session | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [runId, setRunId] = React.useState(0);

  async function handleSubmit(input: ProjectBriefInput) {
    setError(null);
    setSession(null);
    setRunId((n) => n + 1);
    setPhase("running");
    try {
      const res = await fetch("/api/projects/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? `Request failed (${res.status})`);
      }
      const data = (await res.json()) as { session: Session };
      saveSession(data.session);
      setSession(data.session);
      setPhase("result");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setPhase("form");
    }
  }

  return (
    <>
      <SiteHeader active="create" />
      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="mb-8 max-w-2xl">
            <h1 className="text-3xl font-bold tracking-tight">
              Start a build
            </h1>
            <p className="mt-2 text-slate-600">
              Describe your goal in your own words. Fanar extracts the
              constraints, then GenBuilders matches a verified, safe, feasible
              build.
            </p>
          </div>

          {error && (
            <div className="mb-6 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              <AlertTriangle className="h-4 w-4" />
              {error}
            </div>
          )}

          {phase === "form" ? (
            <div className="grid gap-6 lg:grid-cols-5">
              <Card className="lg:col-span-3">
                <div className="p-5 sm:p-7">
                  <ProjectBriefForm
                    preset={preset}
                    onSubmit={handleSubmit}
                    submitting={false}
                  />
                </div>
              </Card>
              <div className="lg:col-span-2">
                <Card className="sticky top-24">
                  <div className="p-5 sm:p-6">
                    <h2 className="text-sm font-semibold text-slate-700">
                      Your agent workflow
                    </h2>
                    <p className="mb-4 mt-1 text-xs text-slate-500">
                      These seven steps run when you submit — Fanar for
                      reasoning, deterministic tools for safety and feasibility.
                    </p>
                    <AgentWorkflowTimeline running={false} events={null} />
                  </div>
                </Card>
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-2xl space-y-6">
              <Card>
                <div className="p-5 sm:p-7">
                  <h2 className="mb-4 text-lg font-semibold">
                    {phase === "running"
                      ? "Running your agent workflow…"
                      : "Your agent workflow"}
                  </h2>
                  <AgentWorkflowTimeline
                    key={runId}
                    running={phase === "running"}
                    events={session?.audit ?? null}
                  />
                </div>
              </Card>

              {phase === "result" && session && (
                <>
                  <BriefUnderstanding session={session} />

                  {session.safetyScreen.status !== "pass" &&
                    session.safetyScreen.redirectMessage && (
                      <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                        <ShieldAlert className="mt-0.5 h-5 w-5 flex-shrink-0" />
                        <div>
                          <p className="font-medium">
                            {session.outcome === "blocked"
                              ? "That request is outside the safe scope."
                              : "We can’t build exactly that — here’s the closest safe build."}
                          </p>
                          <p className="mt-1">
                            {session.safetyScreen.reasons.join(" ")}{" "}
                            {session.safetyScreen.redirectMessage}
                          </p>
                        </div>
                      </div>
                    )}

                  <div className="flex flex-col gap-3 sm:flex-row">
                    <Button
                      size="lg"
                      className="flex-1"
                      onClick={() => router.push("/project")}
                    >
                      Open the Build Pack
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                    <Button
                      size="lg"
                      variant="outline"
                      onClick={() => {
                        setPhase("form");
                        setSession(null);
                      }}
                    >
                      <RotateCcw className="h-4 w-4" />
                      Edit brief
                    </Button>
                  </div>
                </>
              )}

              {phase === "running" && (
                <p className="text-center text-sm text-slate-500">
                  Calling Fanar live to understand your request…
                </p>
              )}
            </div>
          )}

          <p className="mt-8 text-center text-xs text-slate-400">
            New here?{" "}
            <Link href="/" className="text-brand-600 hover:underline">
              Back to home
            </Link>
          </p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

export default function CreatePage() {
  return (
    <Suspense
      fallback={
        <div className="grid flex-1 place-items-center py-20 text-slate-400">
          Loading…
        </div>
      }
    >
      <CreateInner />
    </Suspense>
  );
}
