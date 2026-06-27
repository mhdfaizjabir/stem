"use client";

import {
  GraduationCap,
  Gauge,
  Clock,
  Wallet,
  Tag,
  Languages,
  Wrench,
  Package,
  ShieldQuestion,
} from "lucide-react";
import type { Session } from "@/lib/types";
import { FanarPill } from "@/components/fanar-pill";

function Chip({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Clock;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-border bg-surface px-3 py-2.5">
      <span className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600">
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0">
        <span className="block text-[11px] uppercase tracking-wide text-slate-400">
          {label}
        </span>
        <span className="block truncate text-sm font-medium text-slate-700">
          {value}
        </span>
      </span>
    </div>
  );
}

export function BriefUnderstanding({ session }: { session: Session }) {
  const { resolved, extracted, fanar } = session;
  const languageLabel =
    resolved.language === "ar"
      ? "Arabic"
      : resolved.language === "bilingual"
        ? "English + Arabic"
        : "English";

  return (
    <div className="rounded-2xl border border-brand-200 bg-brand-50/40 p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-brand-900">
          Fanar understood your learning brief
        </h3>
        <FanarPill
          mode={fanar.used ? "fanar" : "fallback"}
          model={fanar.model}
        />
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        <Chip icon={GraduationCap} label="Learner" value={`${resolved.mode} · ${resolved.grade ?? "any grade"}`} />
        <Chip icon={Gauge} label="Skill" value={resolved.skillLevel} />
        <Chip icon={Clock} label="Time" value={`${resolved.timeMinutes} min`} />
        <Chip
          icon={Wallet}
          label="Budget"
          value={resolved.budgetQar != null ? `${resolved.budgetQar} QAR` : "No limit"}
        />
        <Chip
          icon={Tag}
          label="Topic"
          value={resolved.topic.replace(/-/g, " ")}
        />
        <Chip
          icon={Wrench}
          label="Soldering"
          value={resolved.noSoldering ? "None allowed" : "Optional"}
        />
        <Chip
          icon={Package}
          label="Materials listed"
          value={
            resolved.materialsAvailable.length
              ? `${resolved.materialsAvailable.length} items`
              : "Assume kit"
          }
        />
        <Chip icon={Languages} label="Language" value={languageLabel} />
        <Chip
          icon={ShieldQuestion}
          label="Supervision"
          value={resolved.adultSupervisionAvailable ? "Available" : "Not set"}
        />
      </div>

      {resolved.learningGoals.length > 0 && (
        <div className="mt-4">
          <span className="text-xs font-medium uppercase tracking-wide text-slate-400">
            Learning goals
          </span>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {resolved.learningGoals.map((g) => (
              <span
                key={g}
                className="rounded-full bg-white px-2.5 py-1 text-xs text-slate-600 ring-1 ring-border"
              >
                {g}
              </span>
            ))}
          </div>
        </div>
      )}

      {extracted.missingInfo.length > 0 && (
        <p className="mt-4 text-xs text-amber-700">
          Fanar flagged missing/ambiguous info:{" "}
          {extracted.missingInfo.join(", ")}.
        </p>
      )}
    </div>
  );
}
