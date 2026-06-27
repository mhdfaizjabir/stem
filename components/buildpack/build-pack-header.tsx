"use client";

import { BadgeCheck, Clock, Wallet, GraduationCap, Activity } from "lucide-react";
import type { Blueprint, Session, ToolProofStatus } from "@/lib/types";
import { Badge, SafetyBadge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { FanarPill } from "@/components/fanar-pill";

function safetyStatus(session: Session) {
  const check = session.validation?.checks.find((c) => c.check === "safety");
  return check?.status ?? "pass";
}

export function BuildPackHeader({
  session,
  blueprint,
}: {
  session: Session;
  blueprint: Blueprint;
}) {
  const total = blueprint.steps.length;
  const done = session.progress.completedSteps.length;
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  const cost =
    session.validation?.estimatedCostQar ?? blueprint.estimatedCostQar;

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface card-shadow">
      <div className="bg-brand-gradient px-5 py-6 sm:px-7">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="brand" className="bg-white/20 text-white border-white/30">
            <BadgeCheck className="h-3.5 w-3.5" />
            Verified blueprint
          </Badge>
          <FanarPill
            mode={session.fanar.used ? "fanar" : "fallback"}
            model={session.fanar.model}
            className="border-white/30 bg-white/15 text-white"
          />
        </div>
        <h1 className="mt-3 text-2xl font-bold text-white sm:text-3xl">
          {blueprint.title}
        </h1>
        <p className="mt-1 text-white/85">{blueprint.tagline}</p>
      </div>

      <div className="grid gap-4 px-5 py-5 sm:grid-cols-2 sm:px-7 lg:grid-cols-4">
        <Meta icon={Wallet} label="Estimated cost" value={`~${cost} QAR`} />
        <Meta
          icon={Clock}
          label="Expected time"
          value={`${blueprint.estimatedMinutes} min`}
        />
        <Meta
          icon={GraduationCap}
          label="Learner"
          value={session.resolved.grade ?? `Gr ${blueprint.gradeMin}–${blueprint.gradeMax}`}
        />
        <div className="flex flex-col justify-center">
          <div className="mb-1 flex items-center justify-between text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <Activity className="h-3.5 w-3.5" /> Progress
            </span>
            <span className="font-medium text-slate-700">
              {done}/{total} steps
            </span>
          </div>
          <Progress value={pct} />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-border px-5 py-3 sm:px-7">
        <SafetyBadge status={safetyStatus(session)} />
        {session.validation && (
          <Badge
            tone={
              session.validation.overall === "pass"
                ? "safe"
                : session.validation.overall === "warning"
                  ? "warn"
                  : "danger"
            }
          >
            Feasibility: {session.validation.overall}
          </Badge>
        )}
        {blueprint.safety.supervisionRecommended && (
          <Badge tone="neutral">Teacher supervision recommended</Badge>
        )}
      </div>

      <div className="grid gap-2 border-t border-border bg-slate-50 px-5 py-3 sm:grid-cols-2 sm:px-7 lg:grid-cols-5">
        {proofItems(session).map((item) => (
          <div
            key={item.label}
            className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-xs"
          >
            <span className="font-medium text-slate-600">{item.label}</span>
            <ProofBadge status={item.status} />
          </div>
        ))}
      </div>
    </div>
  );
}

function proofItems(session: Session): { label: string; status: ToolProofStatus }[] {
  const spec = session.generatedSpec;
  const compile = spec?.compile.status;
  const simulation = spec?.simulation.status;
  return [
    {
      label: "Fanar understood your brief",
      status: session.fanar.used ? "verified-live" : "fallback",
    },
    {
      label: "Circuit validated",
      status:
        spec?.validation.status === "blocked"
          ? "failed"
          : spec
            ? "passed"
            : "unavailable",
    },
    {
      label: "Arduino code compiled",
      status:
        compile === "passed"
          ? "verified-live"
          : compile === "failed"
            ? "failed"
            : "unavailable",
    },
    {
      label: "Wokwi simulation",
      status:
        simulation === "passed"
          ? "verified-live"
          : simulation === "failed"
            ? "failed"
            : simulation === "ready-only"
              ? "not-run"
              : "unavailable",
    },
    {
      label: "Qatar parts priced",
      status:
        spec?.provenance.pricing === "live"
          ? "verified-live"
          : spec?.provenance.pricing === "cached"
            ? "passed"
            : spec
              ? "fallback"
              : "unavailable",
    },
  ];
}

function ProofBadge({ status }: { status: ToolProofStatus }) {
  const label: Record<ToolProofStatus, string> = {
    "verified-live": "Verified live",
    passed: "Passed",
    "not-run": "Not run",
    unavailable: "Unavailable",
    fallback: "Fallback",
    failed: "Failed",
  };
  const tone: Record<ToolProofStatus, "safe" | "brand" | "neutral" | "warn" | "danger"> = {
    "verified-live": "safe",
    passed: "safe",
    "not-run": "neutral",
    unavailable: "neutral",
    fallback: "warn",
    failed: "danger",
  };
  return <Badge tone={tone[status]}>{label[status]}</Badge>;
}

function Meta({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Clock;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600">
        <Icon className="h-5 w-5" />
      </span>
      <span>
        <span className="block text-xs uppercase tracking-wide text-slate-400">
          {label}
        </span>
        <span className="block text-sm font-semibold text-slate-800">
          {value}
        </span>
      </span>
    </div>
  );
}
