"use client";

import * as React from "react";
import { Plus, X, GraduationCap, User, Send } from "lucide-react";
import type { ProjectBriefInput, UserMode, SkillLevel } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Label, Input, Textarea, Select, Toggle } from "@/components/ui/field";
import { cn } from "@/lib/utils";

const DEMO_REQUEST =
  "Create a Grade 8 STEM project about saving water. Maximum 45 minutes. Beginner-friendly. No soldering. Budget under 90 QAR.";

const DEMO_MATERIALS = [
  "Arduino Uno",
  "Breadboard",
  "LED",
  "220 ohm resistor",
  "Jumper wires",
  "Soil moisture sensor",
];

const MATERIAL_SUGGESTIONS = [
  "Arduino Uno",
  "Breadboard",
  "LED",
  "220 ohm resistor",
  "10k ohm resistor",
  "Jumper wires",
  "Soil moisture sensor",
  "LDR (photoresistor)",
  "Push button",
  "Buzzer",
  "9V battery",
  "Cardboard",
];

export interface BriefFormPreset {
  intent?: "idea" | "class" | "fix" | null;
  blueprintRequest?: string | null;
  demo?: boolean;
}

function initialState(preset: BriefFormPreset): ProjectBriefInput {
  const useDemo =
    preset.demo || (!preset.intent && !preset.blueprintRequest);
  const isIdea = preset.intent === "idea" || preset.intent === "fix";
  return {
    mode: isIdea ? "student" : "teacher",
    rawRequest: preset.blueprintRequest
      ? preset.blueprintRequest
      : isIdea
        ? ""
        : DEMO_REQUEST,
    grade: useDemo || !isIdea ? "Grade 8" : "",
    skillLevel: "beginner",
    timeMinutes: 45,
    budgetQar: 90,
    materialsAvailable: useDemo ? [...DEMO_MATERIALS] : [],
    noSoldering: true,
    adultSupervisionAvailable: true,
    arabicExplanations: false,
    learningFocus: useDemo ? "Sensors & sustainability" : "",
  };
}

export function ProjectBriefForm({
  preset,
  onSubmit,
  submitting,
}: {
  preset: BriefFormPreset;
  onSubmit: (input: ProjectBriefInput) => void;
  submitting: boolean;
}) {
  const [state, setState] = React.useState<ProjectBriefInput>(() =>
    initialState(preset),
  );
  const [materialInput, setMaterialInput] = React.useState("");

  function set<K extends keyof ProjectBriefInput>(
    key: K,
    value: ProjectBriefInput[K],
  ) {
    setState((s) => ({ ...s, [key]: value }));
  }

  function addMaterial(name: string) {
    const trimmed = name.trim();
    if (!trimmed) return;
    setState((s) =>
      s.materialsAvailable.some(
        (m) => m.toLowerCase() === trimmed.toLowerCase(),
      )
        ? s
        : { ...s, materialsAvailable: [...s.materialsAvailable, trimmed] },
    );
    setMaterialInput("");
  }

  function removeMaterial(name: string) {
    set(
      "materialsAvailable",
      state.materialsAvailable.filter((m) => m !== name),
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit({
      ...state,
      rawRequest: state.rawRequest.trim() || DEMO_REQUEST,
      grade: state.grade?.trim() || undefined,
      learningFocus: state.learningFocus?.trim() || undefined,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Mode toggle */}
      <div>
        <Label>I am a…</Label>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              { value: "teacher", label: "Teacher", icon: GraduationCap },
              { value: "student", label: "Student", icon: User },
            ] as { value: UserMode; label: string; icon: typeof User }[]
          ).map((m) => (
            <button
              key={m.value}
              type="button"
              onClick={() => set("mode", m.value)}
              className={cn(
                "flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-all",
                state.mode === m.value
                  ? "border-brand-300 bg-brand-50 text-brand-700"
                  : "border-border bg-surface text-slate-600 hover:border-brand-200",
              )}
            >
              <m.icon className="h-4 w-4" />
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Request */}
      <div>
        <Label htmlFor="request">
          {state.mode === "teacher"
            ? "Lesson objective or project request"
            : "What do you want to build?"}
        </Label>
        <Textarea
          id="request"
          value={state.rawRequest}
          onChange={(e) => set("rawRequest", e.target.value)}
          placeholder="e.g. Create a Grade 8 STEM project about saving water in 45 minutes, beginner-friendly, no soldering, under 90 QAR."
          rows={3}
        />
        <p className="mt-1 text-xs text-slate-500">
          Write freely — Fanar reads this live to extract your constraints.
        </p>
      </div>

      {/* Grade + skill */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="grade">Grade / age band</Label>
          <Select
            id="grade"
            value={state.grade ?? ""}
            onChange={(e) => set("grade", e.target.value)}
          >
            <option value="">Not specified</option>
            {[4, 5, 6, 7, 8, 9, 10, 11, 12].map((g) => (
              <option key={g} value={`Grade ${g}`}>
                Grade {g}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="skill">Skill level</Label>
          <Select
            id="skill"
            value={state.skillLevel}
            onChange={(e) =>
              set("skillLevel", e.target.value as SkillLevel)
            }
          >
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </Select>
        </div>
      </div>

      {/* Time + budget */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="time">Time available (minutes)</Label>
          <Input
            id="time"
            type="number"
            min={10}
            max={300}
            value={state.timeMinutes}
            onChange={(e) =>
              set("timeMinutes", Number(e.target.value) || 0)
            }
          />
        </div>
        <div>
          <Label htmlFor="budget">Budget (QAR, optional)</Label>
          <Input
            id="budget"
            type="number"
            min={0}
            value={state.budgetQar ?? ""}
            onChange={(e) =>
              set(
                "budgetQar",
                e.target.value === "" ? undefined : Number(e.target.value),
              )
            }
            placeholder="e.g. 90"
          />
        </div>
      </div>

      {/* Learning focus */}
      <div>
        <Label htmlFor="focus">Learning focus / subject area (optional)</Label>
        <Input
          id="focus"
          value={state.learningFocus ?? ""}
          onChange={(e) => set("learningFocus", e.target.value)}
          placeholder="e.g. Sensors & sustainability"
        />
      </div>

      {/* Materials */}
      <div>
        <Label>Available materials</Label>
        <div className="flex gap-2">
          <Input
            value={materialInput}
            onChange={(e) => setMaterialInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addMaterial(materialInput);
              }
            }}
            placeholder="Type a material and press Enter"
          />
          <Button
            type="button"
            variant="secondary"
            onClick={() => addMaterial(materialInput)}
            aria-label="Add material"
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        {state.materialsAvailable.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {state.materialsAvailable.map((m) => (
              <span
                key={m}
                className="inline-flex items-center gap-1 rounded-full border border-brand-100 bg-brand-50 px-2.5 py-1 text-xs text-brand-700"
              >
                {m}
                <button
                  type="button"
                  onClick={() => removeMaterial(m)}
                  aria-label={`Remove ${m}`}
                  className="rounded-full hover:text-brand-900"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}
        <div className="mt-2 flex flex-wrap gap-1.5">
          {MATERIAL_SUGGESTIONS.filter(
            (s) => !state.materialsAvailable.includes(s),
          )
            .slice(0, 8)
            .map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => addMaterial(s)}
                className="rounded-full border border-dashed border-slate-300 px-2.5 py-1 text-xs text-slate-500 transition-colors hover:border-brand-300 hover:text-brand-600"
              >
                + {s}
              </button>
            ))}
        </div>
      </div>

      {/* Toggles */}
      <div className="grid gap-3">
        <Toggle
          checked={state.noSoldering}
          onChange={(v) => set("noSoldering", v)}
          label="No soldering"
          description="Only breadboard-friendly builds will be considered."
        />
        <Toggle
          checked={state.adultSupervisionAvailable}
          onChange={(v) => set("adultSupervisionAvailable", v)}
          label="Adult supervision available"
          description="Affects safety checks for younger learners."
        />
        <Toggle
          checked={state.arabicExplanations}
          onChange={(v) => set("arabicExplanations", v)}
          label="Offer Arabic explanations"
          description="Enables optional Arabic tutoring through Fanar."
        />
      </div>

      <Button type="submit" size="lg" disabled={submitting} className="w-full">
        {submitting ? (
          "Building your project…"
        ) : (
          <>
            Generate my Build Pack
            <Send className="h-4 w-4" />
          </>
        )}
      </Button>
    </form>
  );
}
