import "server-only";
import type {
  AgentEvent,
  AgentStage,
  BuildPack,
  CandidateSummary,
  FanarDesignIntent,
  ProjectBriefInput,
  Session,
  UserBrief,
  ValidationStatus,
  BlueprintValidation,
} from "@/lib/types";
import { extractBrief, reconcileBrief } from "@/lib/planner";
import { screenRequestSafety } from "@/lib/safety";
import { resolveBuild } from "@/lib/resolve";
import { isFanarConfigured } from "@/lib/fanar";
import { uid } from "@/lib/utils";

function event(
  stage: AgentStage,
  label: string,
  status: AgentEvent["status"],
  detail: string,
  source: AgentEvent["source"],
): AgentEvent {
  return { stage, label, status, detail, source, at: Date.now() };
}

function userBriefFromInput(input: ProjectBriefInput): UserBrief {
  return {
    ideaText: input.rawRequest,
    role: input.mode,
    grade: input.grade?.trim() || null,
    skill: input.skillLevel,
    durationMinutes: Number.isFinite(input.timeMinutes) ? input.timeMinutes : null,
    budgetQar: input.budgetQar ?? null,
    inventory: input.materialsAvailable.length ? input.materialsAvailable : null,
    noSoldering: input.noSoldering,
    adultSupervision: input.adultSupervisionAvailable,
    learningFocus: input.learningFocus?.trim() || null,
    language: input.arabicExplanations ? "bilingual" : "en",
  };
}

function fanarIntentFromExtraction(
  extraction: Awaited<ReturnType<typeof extractBrief>>,
): FanarDesignIntent {
  const extracted = extraction.extracted;
  return {
    requestedProjectName: extracted.projectIntent,
    intendedPurpose: extracted.projectIntent,
    likelyInput: extracted.learningGoals.find((g) => /sensor|input|temperature|light|moisture|button/i.test(g)) ?? null,
    likelyOutput: extracted.learningGoals.find((g) => /output|led|buzzer|motor|fan|alarm|sound/i.test(g)) ?? null,
    desiredBehaviour: extracted.projectIntent,
    subjectGoal: extracted.learningGoals[0] ?? null,
    ambiguity: extracted.missingInfo,
    safetyRisks: [],
    categoryTags: [extracted.normalizedTopic, ...extracted.learningGoals],
    source:
      extraction.source === "fanar"
        ? "fanar"
        : isFanarConfigured()
          ? "fallback"
          : "unavailable",
    provider: extraction.source === "fanar" ? "Fanar" : undefined,
    model: extraction.model,
    latencyMs: extraction.latencyMs,
    errorCategory: extraction.source === "fanar" ? undefined : extraction.note,
  };
}

function candidateSummaries(
  matches: { familyId: string; familyName: string; score: number; supported: boolean }[],
): CandidateSummary[] {
  return matches.slice(0, 6).map((m) => ({
    blueprintId: m.familyId,
    title: m.familyName,
    score: Math.round(m.score),
    overall: m.supported ? "pass" : "warning",
  }));
}

function worst(a: ValidationStatus, b: ValidationStatus): ValidationStatus {
  if (a === "blocked" || b === "blocked") return "blocked";
  if (a === "warning" || b === "warning") return "warning";
  return "pass";
}

function validationFromBuild(
  familyId: string,
  built: Awaited<ReturnType<typeof resolveBuild>>,
): BlueprintValidation | null {
  if (!built.spec) return null;
  let overall: ValidationStatus = built.spec.validation.status;
  const budgetCheck = built.spec.validation.checks.find((c) => c.name === "budget");
  if (budgetCheck) overall = worst(overall, budgetCheck.status);
  return {
    blueprintId: familyId,
    overall,
    checks: built.spec.validation.checks.map((check) => ({
      check: check.name === "no-soldering" ? "no-soldering" : "feasibility",
      status: check.status,
      reasons: [check.detail],
    })),
    estimatedCostQar: built.spec.estimatedBudgetQar,
    estimatedTimeMinutes: built.spec.estimatedMinutes,
    missingMaterials: [],
    suggestedAlternatives: built.matches
      .filter((m) => m.familyId !== familyId)
      .slice(0, 3)
      .map((m) => m.familyName),
  };
}

function buildPackFromBuild(
  input: ProjectBriefInput,
  built: Awaited<ReturnType<typeof resolveBuild>>,
): BuildPack | null {
  if (!built.spec || !built.familyId || !built.familyName || !built.plan) return null;
  return {
    blueprintId: built.familyId,
    title: built.familyName,
    tagline: built.spec.deviceBehavior,
    intro: `${built.familyName} was assembled for: "${input.rawRequest}". Pins, BOM, code, guide, quiz, and report come from the resolved build modules.`,
    introSource: "blueprint",
    whyChosen: [
      `Canonical intent: ${built.requirements.canonicalIntent}.`,
      `Resolved family: ${built.familyName}.`,
      `Required modules: ${built.plan.moduleIds.join(", ")}.`,
    ],
    satisfiedConstraints: [
      { label: "Result state", value: built.resultState, status: "pass" },
      {
        label: "Time",
        value: `${built.spec.estimatedMinutes} min`,
        status:
          input.timeMinutes >= built.spec.estimatedMinutes ? "pass" : "warning",
      },
      {
        label: "Budget",
        value:
          input.budgetQar == null
            ? "Unconstrained"
            : `${built.spec.estimatedBudgetQar}/${input.budgetQar} QAR`,
        status:
          input.budgetQar == null || built.spec.estimatedBudgetQar <= input.budgetQar
            ? "pass"
            : "warning",
      },
      {
        label: "Inventory",
        value: input.materialsAvailable.length ? "User supplied" : "Unknown",
        status: input.materialsAvailable.length ? "pass" : "warning",
      },
      {
        label: "No soldering",
        value: input.noSoldering ? "Requested" : "Not requested",
        status: "pass",
      },
    ],
    selectionReason: `The current request mapped to ${built.requirements.canonicalIntent}; no unrelated saved project was opened.`,
    adaptations: built.adaptations,
  };
}

export async function runOrchestrator(
  input: ProjectBriefInput,
): Promise<Session> {
  const audit: AgentEvent[] = [];
  const userBrief = userBriefFromInput(input);

  audit.push(
    event(
      "understand",
      "Understanding your goal",
      "ok",
      `Received current request: "${input.rawRequest.slice(0, 120)}"`,
      "local",
    ),
  );

  const extraction = await extractBrief(input);
  const designIntent = fanarIntentFromExtraction(extraction);
  audit.push(
    event(
      "extract",
      "Extracting design intent",
      extraction.source === "fanar" ? "ok" : "warning",
      extraction.source === "fanar"
        ? `Fanar extracted structured intent in ${extraction.latencyMs} ms.`
        : `Fanar unavailable or invalid; deterministic extraction used. ${extraction.note ?? ""}`.trim(),
      extraction.source === "fanar" ? "fanar" : "deterministic",
    ),
  );

  const resolved = reconcileBrief(input, extraction.extracted);
  const screen = screenRequestSafety(resolved.rawRequest, resolved.topic);

  audit.push(
    event(
      "safety",
      "Checking safety restrictions",
      screen.status === "blocked"
        ? "blocked"
        : screen.status === "warning"
          ? "warning"
          : "ok",
      screen.status === "pass"
        ? "No blocked high-risk category detected."
        : screen.reasons.join(" "),
      "deterministic",
    ),
  );

  const fanarStatus = {
    configured: isFanarConfigured(),
    used: extraction.source === "fanar",
    model: extraction.model,
    note:
      extraction.source === "fanar"
        ? "Fanar generated the structured brief."
        : extraction.note,
  };

  if (screen.status === "blocked") {
    audit.push(
      event(
        "ready",
        "Blocked",
        "blocked",
        "No Build Pack was created because the request is unsafe.",
        "deterministic",
      ),
    );
    return baseSession({
      input,
      rawExtracted: extraction.rawExtracted ?? null,
      extracted: extraction.extracted,
      resolved,
      selectedBlueprintId: null,
      outcome: "blocked",
      resultState: "blocked",
      canonicalIntent: "blocked",
      resolvedFamilyId: null,
      resolvedFamilyName: null,
      clarificationQuestion: null,
      userBrief,
      designIntent,
      requirements: null,
      verification: null,
      buildPack: null,
      validation: null,
      candidates: [],
      audit,
      fanar: fanarStatus,
      safetyScreen: screen,
      generatedSpec: null,
    });
  }

  const built = await resolveBuild(resolved);
  audit.push(
    event(
      "curriculum",
      "Normalizing requirements",
      built.resultState === "supported_build" ? "ok" : "warning",
      `Canonical intent: ${built.requirements.canonicalIntent}; result state: ${built.resultState}.`,
      "deterministic",
    ),
  );
  audit.push(
    event(
      "retrieve",
      "Searching module registry",
      built.resultState === "supported_build" ? "ok" : "warning",
      built.matches
        .slice(0, 3)
        .map((m) => `${m.familyName}: ${Math.round(m.score)}`)
        .join("; "),
      "local",
    ),
  );

  if (built.resultState !== "supported_build") {
    audit.push(
      event(
        "ready",
        built.resultState === "needs_clarification"
          ? "Needs clarification"
          : built.resultState,
        "warning",
        built.messages.join(" "),
        "deterministic",
      ),
    );
    return baseSession({
      input,
      rawExtracted: extraction.rawExtracted ?? null,
      extracted: extraction.extracted,
      resolved,
      selectedBlueprintId: null,
      outcome: built.resultState,
      resultState: built.resultState,
      canonicalIntent: String(built.requirements.canonicalIntent),
      resolvedFamilyId: built.familyId,
      resolvedFamilyName: built.familyName,
      clarificationQuestion: built.requirements.clarificationQuestion,
      userBrief,
      designIntent,
      requirements: built.requirements,
      verification: built.verification,
      buildPack: null,
      validation: null,
      candidates: candidateSummaries(built.matches),
      audit,
      fanar: fanarStatus,
      safetyScreen: screen,
      generatedSpec: null,
    });
  }

  const validation = validationFromBuild(built.familyId!, built);
  const buildPack = buildPackFromBuild(input, built);
  audit.push(
    event(
      "engineer",
      "Composing circuit and code",
      built.spec?.validation.status === "pass" ? "ok" : "warning",
      `Resolved ${built.familyName}: ${built.spec?.circuit.parts.map((p) => p.componentId).join(", ")}.`,
      built.designSource === "fanar" ? "fanar" : "deterministic",
    ),
  );
  audit.push(
    event(
      "feasibility",
      "Validating build constraints",
      validation?.overall === "pass" ? "ok" : "warning",
      validation
        ? `Cost ${validation.estimatedCostQar} QAR; time ${validation.estimatedTimeMinutes} min.`
        : "Validation unavailable.",
      "deterministic",
    ),
  );
  audit.push(
    event(
      "compose",
      "Preparing dynamic Build Pack",
      "ok",
      "Every panel is rendered from the active ResolvedBuild.",
      "local",
    ),
  );
  audit.push(
    event(
      "ready",
      "Supported build",
      "ok",
      "Build Pack completed for the current user request.",
      "local",
    ),
  );

  if (built.designSource === "fanar") fanarStatus.used = true;

  return baseSession({
    input,
    rawExtracted: extraction.rawExtracted ?? null,
    extracted: extraction.extracted,
    resolved,
    selectedBlueprintId: built.familyId,
    outcome: "selected",
    resultState: "supported_build",
    canonicalIntent: built.familyId!,
    resolvedFamilyId: built.familyId,
    resolvedFamilyName: built.familyName,
    clarificationQuestion: null,
    userBrief,
    designIntent,
    requirements: built.requirements,
    verification: built.verification,
    buildPack,
    validation,
    candidates: candidateSummaries(built.matches),
    audit,
    fanar: fanarStatus,
    safetyScreen: screen,
    generatedSpec: built.spec,
  });
}

function baseSession(
  partial: Omit<Session, "sessionId" | "createdAt" | "progress" | "quiz">,
): Session {
  return {
    sessionId: uid("gb"),
    createdAt: Date.now(),
    progress: { currentStep: 1, completedSteps: [] },
    quiz: { answers: {}, score: null, completedAt: null },
    ...partial,
  };
}
