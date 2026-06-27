"use client";

import * as React from "react";
import {
  LayoutGrid,
  Package,
  ListChecks,
  Cable,
  Code2,
  MessageSquare,
  Stethoscope,
  GraduationCap,
  ClipboardList,
  CircuitBoard,
} from "lucide-react";
import type { Blueprint, Session } from "@/lib/types";
import { saveSession } from "@/lib/storage";
import { cn } from "@/lib/utils";
import { BuildPackHeader } from "@/components/buildpack/build-pack-header";
import { OverviewTab } from "@/components/buildpack/tabs/overview-tab";
import { MaterialsTab } from "@/components/buildpack/tabs/materials-tab";
import { BuildGuideTab } from "@/components/buildpack/tabs/build-guide-tab";
import { WiringTab } from "@/components/buildpack/tabs/wiring-tab";
import { CodeTab } from "@/components/buildpack/tabs/code-tab";
import { TutorTab } from "@/components/buildpack/tabs/tutor-tab";
import { DiagnosisTab } from "@/components/buildpack/tabs/diagnosis-tab";
import { QuizTab } from "@/components/buildpack/tabs/quiz-tab";
import { TeacherReportTab } from "@/components/buildpack/tabs/teacher-report-tab";
import { EngineeringTab } from "@/components/buildpack/tabs/engineering-tab";

type TabId =
  | "overview"
  | "engineering"
  | "materials"
  | "guide"
  | "wiring"
  | "code"
  | "tutor"
  | "check"
  | "quiz"
  | "report";

const TABS: { id: TabId; label: string; icon: typeof LayoutGrid }[] = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "engineering", label: "Engineering (Live)", icon: CircuitBoard },
  { id: "materials", label: "Materials", icon: Package },
  { id: "guide", label: "Build Guide", icon: ListChecks },
  { id: "wiring", label: "Wiring", icon: Cable },
  { id: "code", label: "Code", icon: Code2 },
  { id: "tutor", label: "Tutor", icon: MessageSquare },
  { id: "check", label: "Check My Build", icon: Stethoscope },
  { id: "quiz", label: "Quiz", icon: GraduationCap },
  { id: "report", label: "Teacher Report", icon: ClipboardList },
];

export function BuildPackView({
  initialSession,
  blueprint,
}: {
  initialSession: Session;
  blueprint: Blueprint;
}) {
  const [session, setSession] = React.useState<Session>(initialSession);
  const [tab, setTab] = React.useState<TabId>("overview");

  const update = React.useCallback(
    (patch: (s: Session) => Session) => {
      setSession((prev) => {
        const next = patch(prev);
        saveSession(next);
        return next;
      });
    },
    [],
  );

  return (
    <div className="space-y-6">
      <BuildPackHeader session={session} blueprint={blueprint} />

      <div className="sticky top-16 z-30 -mx-4 border-b border-border bg-background/85 px-4 backdrop-blur-md sm:mx-0 sm:rounded-xl sm:border sm:px-2 sm:py-1.5">
        <div
          className="flex gap-1 overflow-x-auto py-1.5"
          role="tablist"
          aria-label="Build Pack sections"
        >
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                "inline-flex flex-shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                tab === t.id
                  ? "bg-brand-600 text-white"
                  : "text-slate-600 hover:bg-brand-50 hover:text-brand-700",
              )}
            >
              <t.icon className="h-4 w-4" />
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="animate-fade-in">
        {tab === "overview" && (
          <OverviewTab session={session} blueprint={blueprint} />
        )}
        {tab === "engineering" && <EngineeringTab session={session} />}
        {tab === "materials" && (
          <MaterialsTab session={session} blueprint={blueprint} update={update} />
        )}
        {tab === "guide" && (
          <BuildGuideTab
            session={session}
            blueprint={blueprint}
            update={update}
            onStuck={() => setTab("check")}
          />
        )}
        {tab === "wiring" && <WiringTab session={session} blueprint={blueprint} />}
        {tab === "code" && (
          <CodeTab session={session} blueprint={blueprint} update={update} />
        )}
        {tab === "tutor" && <TutorTab session={session} blueprint={blueprint} />}
        {tab === "check" && <DiagnosisTab blueprint={blueprint} />}
        {tab === "quiz" && (
          <QuizTab session={session} blueprint={blueprint} update={update} />
        )}
        {tab === "report" && (
          <TeacherReportTab session={session} blueprint={blueprint} />
        )}
      </div>
    </div>
  );
}
