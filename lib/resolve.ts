import "server-only";
import type {
  BuildFamilyId,
  CapabilityMatch,
  CanonicalRequirements,
  CandidateBuildPlan,
  GeneratedProjectSpec,
  ResolvedBrief,
  ResultState,
  VerificationBundle,
} from "@/lib/types";
import {
  capabilityMatches,
  canonicalizeRequirements,
  familyById,
  planForFamily,
} from "@/lib/build-families";
import { generateProjectSpec } from "@/lib/generate";

export interface ResolvedBuild {
  resultState: ResultState;
  requirements: CanonicalRequirements;
  matches: CapabilityMatch[];
  plan: CandidateBuildPlan | null;
  familyId: BuildFamilyId | null;
  familyName: string | null;
  spec: GeneratedProjectSpec | null;
  verification: VerificationBundle | null;
  designSource: "fanar" | "deterministic";
  model?: string;
  latencyMs: number;
  adaptations: string[];
  messages: string[];
}

function toolStatuses(spec: GeneratedProjectSpec): VerificationBundle["statuses"] {
  return {
    designIntent: spec.provenance.design === "fanar" ? "Passed" : "Unavailable",
    circuitValidation:
      spec.validation.status === "blocked"
        ? "Blocked"
        : spec.validation.status === "pass"
          ? "Passed"
          : "Failed",
    arduinoCompile:
      spec.compile.status === "passed"
        ? "Passed"
        : spec.compile.status === "failed"
          ? "Failed"
          : "Unavailable",
    wokwiSimulation:
      spec.simulation.status === "passed"
        ? "Passed"
        : spec.simulation.status === "failed"
          ? "Failed"
          : "Not run",
    qatarSourcing: "Unavailable",
  };
}

function verificationFor(spec: GeneratedProjectSpec): VerificationBundle {
  return {
    compile: spec.compile,
    simulation: spec.simulation,
    sourcing: null,
    statuses: toolStatuses(spec),
  };
}

export async function resolveBuild(brief: ResolvedBrief): Promise<ResolvedBuild> {
  const requirements = canonicalizeRequirements(brief);
  const matches = capabilityMatches(requirements);

  if (requirements.resultState !== "supported_build") {
    return {
      resultState: requirements.resultState,
      requirements,
      matches,
      plan: null,
      familyId: requirements.safeDefaultFamilyId,
      familyName: requirements.safeDefaultFamilyId
        ? familyById(requirements.safeDefaultFamilyId).name
        : null,
      spec: null,
      verification: null,
      designSource: "deterministic",
      latencyMs: 0,
      adaptations: [],
      messages:
        requirements.resultState === "needs_clarification"
          ? [
              requirements.clarificationQuestion ??
                "Please clarify the output type.",
              "Safe default available: Beginner Melody Player using a piezo buzzer.",
            ]
          : [
              "No complete validated module family exists for this exact request yet.",
              "No wiring, code, compile, simulation, or sourcing result is claimed.",
            ],
    };
  }

  const familyId = requirements.canonicalIntent as BuildFamilyId;
  const plan = planForFamily(familyId, brief);
  const generation = await generateProjectSpec(brief, { familyId });
  const spec = {
    ...generation.spec,
    estimatedMinutes: plan.estimatedMinutes,
    compatibilityWarnings: [
      ...generation.spec.compatibilityWarnings,
      ...familyById(familyId).safetyNotes,
    ],
  };

  return {
    resultState: "supported_build",
    requirements,
    matches,
    plan,
    familyId,
    familyName: familyById(familyId).name,
    spec,
    verification: verificationFor(spec),
    designSource: generation.designSource,
    model: generation.model,
    latencyMs: generation.latencyMs,
    adaptations: plan.adaptations,
    messages: [],
  };
}
