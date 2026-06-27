"use client";

import * as React from "react";
import { Check, Loader2, AlertTriangle, ShieldX, Sparkles, Cpu } from "lucide-react";
import type { AgentEvent, AgentStage } from "@/lib/types";
import { cn } from "@/lib/utils";

const STAGES: { stage: AgentStage; label: string }[] = [
  { stage: "understand", label: "Understanding your goal" },
  { stage: "extract", label: "Extracting constraints with Fanar" },
  { stage: "curriculum", label: "Matching learning outcomes" },
  { stage: "retrieve", label: "Retrieving verified builds" },
  { stage: "safety", label: "Checking safety and supervision needs" },
  { stage: "feasibility", label: "Checking time, materials, and budget" },
  { stage: "engineer", label: "Engineering the circuit & code" },
  { stage: "compose", label: "Preparing your Build Pack" },
];

function SourcePill({ source }: { source: AgentEvent["source"] }) {
  if (source === "fanar") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-600">
        <Sparkles className="h-3 w-3" /> Fanar
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
      <Cpu className="h-3 w-3" />
      {source === "deterministic" ? "Tool" : "Local"}
    </span>
  );
}

export function AgentWorkflowTimeline({
  running,
  events,
}: {
  running: boolean;
  events: AgentEvent[] | null;
}) {
  const [activeIndex, setActiveIndex] = React.useState(0);

  React.useEffect(() => {
    if (!running || events) return;
    const id = setInterval(() => {
      setActiveIndex((i) => Math.min(i + 1, STAGES.length - 1));
    }, 650);
    return () => clearInterval(id);
  }, [running, events]);

  return (
    <ol className="space-y-2.5">
      {STAGES.map((s, i) => {
        const event = events?.find((e) => e.stage === s.stage);
        const done = Boolean(event) || (!running && Boolean(events));
        const isActive = running && !events && i === activeIndex;
        const isPending = running && !events && i > activeIndex;

        const status = event?.status ?? (done ? "ok" : "ok");

        return (
          <li
            key={s.stage}
            className={cn(
              "flex items-start gap-3 rounded-xl border p-3 transition-all",
              isActive
                ? "border-brand-200 bg-brand-50/60"
                : done
                  ? "border-border bg-surface"
                  : "border-transparent bg-slate-50/60",
              isPending && "opacity-50",
            )}
          >
            <span className="mt-0.5">
              {done ? (
                status === "blocked" ? (
                  <ShieldX className="h-5 w-5 text-rose-500" />
                ) : status === "warning" ? (
                  <AlertTriangle className="h-5 w-5 text-amber-500" />
                ) : (
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-emerald-500 text-white">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                )
              ) : isActive ? (
                <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
              ) : (
                <span className="grid h-5 w-5 place-items-center rounded-full border border-slate-300 text-[11px] text-slate-400">
                  {i + 1}
                </span>
              )}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    "text-sm font-medium",
                    isActive ? "text-brand-700" : "text-slate-700",
                  )}
                >
                  {event?.label ?? s.label}
                </span>
                {event && <SourcePill source={event.source} />}
              </div>
              {event?.detail && (
                <p className="mt-0.5 text-xs text-slate-500">{event.detail}</p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
