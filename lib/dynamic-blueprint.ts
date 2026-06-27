import type {
  Blueprint,
  BuildStep,
  GeneratedProjectSpec,
  Material,
  QuizQuestion,
  Session,
} from "@/lib/types";
import { familyById } from "@/lib/build-families";

function categoryFor(componentId: string): Material["category"] {
  if (componentId.includes("arduino") || componentId === "dc-motor") return "electronics";
  if (componentId.includes("battery")) return "power";
  if (componentId === "breadboard" || componentId === "jumper-wires" || componentId === "fan-blade") return "structure";
  return "electronics";
}

function materialFromBom(item: GeneratedProjectSpec["bom"][number]): Material {
  return {
    name: item.name,
    quantity: String(item.quantity),
    estimatedCostQar: item.unitPriceQar * item.quantity,
    required: true,
    category: categoryFor(item.componentId),
    substitutes: item.substitutes,
    note:
      item.source === "live"
        ? "Live Qatar price"
        : item.source === "cached"
          ? "Cached Qatar price"
          : "Demo catalog estimate",
  };
}

function stepsFor(session: Session): BuildStep[] {
  const family = session.resolvedFamilyId
    ? familyById(session.resolvedFamilyId)
    : null;
  const spec = session.generatedSpec;
  const base = family?.guide ?? [];
  return base.map((step, index) => ({
    index: index + 1,
    title: step.title,
    instruction: step.instruction,
    why: step.why,
    estimatedMinutes: Math.max(5, Math.round((spec?.estimatedMinutes ?? 30) / Math.max(base.length, 1))),
    safetyNote: step.safetyNote,
  }));
}

function quizFor(session: Session): QuizQuestion[] {
  const family = session.resolvedFamilyId
    ? familyById(session.resolvedFamilyId)
    : null;
  return (family?.quizBasis ?? []).map((q, index) => ({
    id: `${session.resolvedFamilyId ?? "dynamic"}-q${index + 1}`,
    question: q.question,
    options: q.options,
    correctIndex: q.correctIndex,
    explanation: q.explanation,
  }));
}

export function blueprintFromSession(session: Session): Blueprint | null {
  const spec = session.generatedSpec;
  if (!spec || !session.resolvedFamilyId) return null;
  const family = familyById(session.resolvedFamilyId);
  const materials = spec.bom.map(materialFromBom);

  return {
    id: session.resolvedFamilyId,
    title: family.name,
    tagline: family.behavior,
    shortDescription: spec.deviceBehavior,
    topic: session.canonicalIntent,
    topicKeywords: family.aliases,
    gradeMin: 4,
    gradeMax: 12,
    skillLevel: spec.skillLevel,
    estimatedMinutes: spec.estimatedMinutes,
    estimatedCostQar: spec.estimatedBudgetQar,
    materials,
    requiredMaterials: materials.map((m) => m.name.toLowerCase()),
    noSolderingCompatible: true,
    safety: {
      voltageLevel: "low",
      requiresSoldering: false,
      supervisionRecommended:
        session.resolvedFamilyId === "low_voltage_motor_fan" ||
        session.resolved.adultSupervisionAvailable,
      hazards: spec.compatibilityWarnings,
      notes: spec.safetyRequirements,
    },
    learningOutcomes: family.learningOutcomes,
    wiring: {
      summary: `${family.name}: ${spec.circuit.pinMap
        .map((pin) => `${pin.pin} to ${pin.connectedTo}`)
        .join("; ")}`,
      diagramId: "dynamic-generated",
      pinMap: spec.circuit.pinMap,
      connections: spec.circuit.wires.map((wire) => ({
        from: wire.from,
        to: wire.to,
        note: wire.note ?? wire.net,
      })),
      commonMistakes: [
        "Confirm every ground is shared before powering the circuit.",
        ...(session.resolvedFamilyId === "low_voltage_motor_fan"
          ? ["Do not connect the motor directly to an Arduino I/O pin."]
          : []),
      ],
    },
    code: spec.code,
    steps: stepsFor(session),
    commonMistakes: [
      "Using a different pin in code than in the blueprint.",
      "Forgetting the shared GND connection.",
      ...(session.resolvedFamilyId === "low_voltage_motor_fan"
        ? ["Missing the flyback diode or motor driver."]
        : []),
    ],
    quiz: quizFor(session),
    teacherMeta: {
      subjectAreas: ["Engineering design", "Physical computing"],
      standards: ["Input-output systems", "Safe prototype testing"],
      assessmentFocus: family.learningOutcomes,
    },
  };
}
