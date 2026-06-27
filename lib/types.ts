/**
 * GenBuilders — shared domain types.
 *
 * Hardware facts (wiring, pins, code, materials, safety) are always sourced from
 * verified local blueprints (see `data/blueprints`). Fanar may only adapt prose
 * (intros, explanations, tutoring), never these grounded facts.
 */

export type UserMode = "teacher" | "student";
export type Language = "en" | "ar" | "bilingual";
export type SkillLevel = "beginner" | "intermediate" | "advanced";
export type ValidationStatus = "pass" | "warning" | "blocked";
export type Confidence = "low" | "medium" | "high";
export type ResultState =
  | "supported_build"
  | "needs_clarification"
  | "research_backed_concept"
  | "not_yet_verified"
  | "blocked";

export type BuildFamilyId =
  | "soil_moisture_monitor"
  | "automatic_streetlight"
  | "mini_alarm"
  | "low_voltage_motor_fan"
  | "temperature_monitor"
  | "beginner_melody_player";

export interface UserBrief {
  ideaText: string;
  role: UserMode;
  grade: string | null;
  skill: SkillLevel;
  durationMinutes: number | null;
  budgetQar: number | null;
  inventory: string[] | null;
  noSoldering: boolean | null;
  adultSupervision: boolean | null;
  learningFocus: string | null;
  language: Language;
}

export interface FanarDesignIntent {
  requestedProjectName: string;
  intendedPurpose: string;
  likelyInput: string | null;
  likelyOutput: string | null;
  desiredBehaviour: string;
  subjectGoal: string | null;
  ambiguity: string[];
  safetyRisks: string[];
  categoryTags: string[];
  source: "fanar" | "fallback" | "unavailable";
  provider?: string;
  model?: string;
  latencyMs: number;
  errorCategory?: string;
}

export interface CanonicalRequirements {
  canonicalIntent: BuildFamilyId | "unsupported" | "ambiguous_music";
  requestedProjectName: string;
  requiredInputs: string[];
  requiredOutputs: string[];
  desiredBehaviour: string;
  resultState: ResultState;
  clarificationQuestion: string | null;
  safeDefaultFamilyId: BuildFamilyId | null;
  unknowns: string[];
}

export interface CapabilityMatch {
  familyId: BuildFamilyId;
  familyName: string;
  score: number;
  reasons: string[];
  supported: boolean;
}

export interface CandidateBuildPlan {
  familyId: BuildFamilyId;
  familyName: string;
  tier: "simple" | "standard" | "advanced";
  moduleIds: string[];
  estimatedMinutes: number;
  adaptations: string[];
}

export interface VerificationBundle {
  compile: ArduinoCompileResult;
  simulation: WokwiSimulationResult;
  sourcing: PartsSearchResponse | null;
  statuses: {
    designIntent: "Passed" | "Failed" | "Unavailable";
    circuitValidation: "Passed" | "Failed" | "Blocked";
    arduinoCompile: "Passed" | "Failed" | "Unavailable" | "Not run";
    wokwiSimulation: "Passed" | "Failed" | "Unavailable" | "Not run";
    qatarSourcing: "Passed" | "Failed" | "Unavailable" | "Not run";
  };
}

/* ------------------------------------------------------------------ */
/* Project brief                                                       */
/* ------------------------------------------------------------------ */

/** Raw form input submitted from the project brief page. */
export interface ProjectBriefInput {
  mode: UserMode;
  rawRequest: string;
  grade?: string;
  age?: number;
  skillLevel: SkillLevel;
  timeMinutes: number;
  budgetQar?: number;
  materialsAvailable: string[];
  noSoldering: boolean;
  adultSupervisionAvailable: boolean;
  arabicExplanations: boolean;
  learningFocus?: string;
}

/** Structured brief extracted live by the Fanar planning agent. */
export interface ExtractedBrief {
  mode: UserMode;
  grade: string | null;
  age: number | null;
  skillLevel: SkillLevel;
  timeMinutes: number | null;
  budgetQar: number | null;
  materialsAvailable: string[];
  noSoldering: boolean;
  adultSupervisionAvailable: boolean | null;
  language: Language;
  learningGoals: string[];
  normalizedTopic: string;
  projectIntent: string;
  missingInfo: string[];
}

/** Reconciled brief used by deterministic validators (form fields win on conflict). */
export interface ResolvedBrief {
  mode: UserMode;
  rawRequest: string;
  grade: string | null;
  gradeNumber: number | null;
  age: number | null;
  skillLevel: SkillLevel;
  timeMinutes: number;
  budgetQar: number | null;
  materialsAvailable: string[];
  noSoldering: boolean;
  adultSupervisionAvailable: boolean;
  language: Language;
  arabicExplanations: boolean;
  learningGoals: string[];
  topic: string;
  projectIntent: string;
}

/* ------------------------------------------------------------------ */
/* Blueprint library                                                   */
/* ------------------------------------------------------------------ */

export type MaterialCategory =
  | "electronics"
  | "structure"
  | "power"
  | "tools";

export interface Material {
  name: string;
  quantity: string;
  estimatedCostQar: number;
  required: boolean;
  category: MaterialCategory;
  substitutes?: string[];
  note?: string;
}

export interface SafetyProfile {
  voltageLevel: "low" | "mains" | "high";
  requiresSoldering: boolean;
  supervisionRecommended: boolean;
  hazards: string[];
  notes: string[];
}

export interface PinMapping {
  pin: string;
  connectedTo: string;
  mode?: string;
}

export interface WiringConnection {
  from: string;
  to: string;
  note?: string;
}

export interface WiringDef {
  summary: string;
  diagramId:
    | "smart-water-saver"
    | "smart-streetlight"
    | "mini-smart-alarm"
    | "dynamic-generated";
  pinMap: PinMapping[];
  connections: WiringConnection[];
  commonMistakes: string[];
}

export interface LineExplanation {
  lines: string;
  explanation: string;
}

export interface CodeBundle {
  filename: string;
  language: string;
  source: string;
  uploadWarning: string;
  lineExplanations: LineExplanation[];
}

export interface BuildStep {
  index: number;
  title: string;
  instruction: string;
  why: string;
  estimatedMinutes: number;
  safetyNote?: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface TeacherMeta {
  subjectAreas: string[];
  standards: string[];
  assessmentFocus: string[];
  suggestedNextProjectId?: string;
}

export interface Blueprint {
  id: string;
  title: string;
  tagline: string;
  shortDescription: string;
  topic: string;
  topicKeywords: string[];
  gradeMin: number;
  gradeMax: number;
  skillLevel: SkillLevel;
  estimatedMinutes: number;
  estimatedCostQar: number;
  materials: Material[];
  /** Canonical lower-case material names that MUST be available (or substitutable). */
  requiredMaterials: string[];
  noSolderingCompatible: boolean;
  safety: SafetyProfile;
  learningOutcomes: string[];
  wiring: WiringDef;
  code: CodeBundle;
  steps: BuildStep[];
  commonMistakes: string[];
  quiz: QuizQuestion[];
  teacherMeta: TeacherMeta;
}

/* ------------------------------------------------------------------ */
/* Validation                                                          */
/* ------------------------------------------------------------------ */

export type CheckName =
  | "safety"
  | "age"
  | "time"
  | "budget"
  | "materials"
  | "no-soldering"
  | "supervision"
  | "feasibility";

export interface ValidationResult {
  check: CheckName;
  status: ValidationStatus;
  reasons: string[];
  data?: Record<string, unknown>;
}

export interface BlueprintValidation {
  blueprintId: string;
  overall: ValidationStatus;
  checks: ValidationResult[];
  estimatedCostQar: number;
  estimatedTimeMinutes: number;
  missingMaterials: string[];
  suggestedAlternatives: string[];
}

export interface RankedCandidate {
  blueprint: Blueprint;
  score: number;
  matchReasons: string[];
  validation: BlueprintValidation;
}

/* ------------------------------------------------------------------ */
/* Agent workflow / orchestrator output                                */
/* ------------------------------------------------------------------ */

export type AgentStage =
  | "understand"
  | "extract"
  | "curriculum"
  | "retrieve"
  | "safety"
  | "feasibility"
  | "engineer"
  | "compose"
  | "ready";

export interface AgentEvent {
  stage: AgentStage;
  label: string;
  status: "ok" | "warning" | "blocked";
  detail: string;
  source: "fanar" | "deterministic" | "local";
  at: number;
}

export interface SafetyScreen {
  status: ValidationStatus;
  reasons: string[];
  redirectTo?: string;
  redirectMessage?: string;
}

export interface SatisfiedConstraint {
  label: string;
  value: string;
  status: ValidationStatus;
}

export interface BuildPack {
  blueprintId: string;
  title: string;
  tagline: string;
  intro: string;
  introSource: "fanar" | "blueprint";
  whyChosen: string[];
  satisfiedConstraints: SatisfiedConstraint[];
  /** Why this verified base blueprint was selected for the request. */
  selectionReason: string;
  /** Dynamic adaptations applied within the selected base blueprint. */
  adaptations: string[];
}

export interface FanarStatus {
  configured: boolean;
  used: boolean;
  model?: string;
  note?: string;
}

export type SessionOutcome = "selected" | "redirected" | "blocked";
export type DynamicSessionOutcome =
  | SessionOutcome
  | "needs_clarification"
  | "research_backed_concept"
  | "not_yet_verified";

export interface SessionProgress {
  currentStep: number;
  completedSteps: number[];
}

export interface SessionQuizState {
  answers: Record<string, number>;
  score: number | null;
  completedAt: number | null;
}

export interface CandidateSummary {
  blueprintId: string;
  title: string;
  score: number;
  overall: ValidationStatus;
}

export interface Session {
  sessionId: string;
  createdAt: number;
  input: ProjectBriefInput;
  /** Safe structured planner output before app-side canonical normalization. */
  rawExtracted?: ExtractedBrief | null;
  extracted: ExtractedBrief;
  resolved: ResolvedBrief;
  selectedBlueprintId: string | null;
  outcome: DynamicSessionOutcome;
  resultState: ResultState;
  canonicalIntent: string;
  resolvedFamilyId: BuildFamilyId | null;
  resolvedFamilyName: string | null;
  clarificationQuestion: string | null;
  userBrief: UserBrief;
  designIntent: FanarDesignIntent | null;
  requirements: CanonicalRequirements | null;
  verification: VerificationBundle | null;
  buildPack: BuildPack | null;
  validation: BlueprintValidation | null;
  candidates: CandidateSummary[];
  audit: AgentEvent[];
  fanar: FanarStatus;
  safetyScreen: SafetyScreen;
  progress: SessionProgress;
  quiz: SessionQuizState;
  /** Dynamically generated, validated engineering spec for the user's request. */
  generatedSpec: GeneratedProjectSpec | null;
}

/* ------------------------------------------------------------------ */
/* API responses                                                       */
/* ------------------------------------------------------------------ */

export interface CreateProjectResponse {
  session: Session;
}

export interface TutorResponse {
  answer: string;
  nextStep: string | null;
  clarifyingQuestion: string | null;
  uncertainty: string | null;
  language: "en" | "ar";
  source: "fanar" | "fallback";
}

export interface DiagnosisResponse {
  issue: string;
  likelyCause: string;
  confidence: Confidence;
  safeNextChecks: string[];
  teacherCheckRecommended: boolean;
  groundedNote: string;
  source: "deterministic" | "fanar-augmented";
}

/* ------------------------------------------------------------------ */
/* Dynamic engineering generation (generate → validate pipeline)       */
/* ------------------------------------------------------------------ */

/** Fanar designs the INTENT only (behaviour + component categories), never pins. */
export interface DesignIntent {
  title: string;
  deviceBehavior: string;
  /** Behaviour tags for inputs, e.g. ["moisture"], ["light"], ["distance"]. */
  inputs: string[];
  /** Behaviour tags for outputs, e.g. ["led"], ["buzzer"], ["servo"]. */
  outputs: string[];
  preferredBoard: string | null;
  triggerDescription: string;
  learningOutcomes: string[];
  complexity: "simple" | "moderate";
  safeSimplification: string | null;
}

export type NetKind = "vcc" | "gnd" | "signal";

export interface CircuitResistor {
  id: string;
  ohms: number;
  mode: "series" | "divider";
  between: [string, string];
}

export interface PlacedPart {
  refId: string;
  componentId: string;
  name: string;
  symbol: string;
  role: "input" | "output" | "passive";
  pins: string[];
}

export interface CircuitWire {
  from: string;
  to: string;
  net: NetKind;
  note?: string;
}

export interface CircuitGraph {
  boardId: string;
  boardName: string;
  parts: PlacedPart[];
  pinMap: PinMapping[];
  wires: CircuitWire[];
  resistors: CircuitResistor[];
}

export interface PricedComponent {
  componentId: string;
  name: string;
  quantity: number;
  unitPriceQar: number;
  /** Honest provenance for the price. */
  source: "demo-catalog" | "cached" | "live";
  retailer: string | null;
  productUrl: string | null;
  fetchedAt: number | null;
  substitutes: string[];
}

export interface GeneratedValidationCheck {
  name: string;
  status: ValidationStatus;
  detail: string;
}

export interface ToolStatus<S extends string> {
  status: S;
  detail: string;
}

export type ToolProofStatus =
  | "verified-live"
  | "passed"
  | "not-run"
  | "unavailable"
  | "fallback"
  | "failed";

export interface ArduinoMemoryUsage {
  sketchBytes?: number;
  sketchPercent?: number;
  globalBytes?: number;
  globalPercent?: number;
}

export interface ArduinoCompileResult {
  status: "passed" | "failed" | "unavailable";
  boardTarget: string;
  stdoutSummary: string;
  compilerErrors: string[];
  memoryUsage: ArduinoMemoryUsage | null;
  timestamp: number;
  provenance: "arduino-cli";
  detail: string;
}

export interface WokwiArtifact {
  sessionId: string;
  artifactDir: string;
  diagramPath: string;
  sketchPath: string;
  diagramJson: WokwiDiagram;
  sketchSource: string;
  generatedAt: number;
}

export interface WokwiSimulationResult {
  status: "passed" | "failed" | "unavailable" | "ready-only";
  logsSummary: string;
  timestamp: number;
  reason?: string;
  artifact?: WokwiArtifact;
  cliAvailable: boolean;
  tokenPresent: boolean;
  provenance: "wokwi-artifact" | "wokwi-cli";
}

export interface PartsOffer {
  canonicalComponentName: string;
  retailer: string;
  productTitle: string;
  priceQar: number;
  productUrl: string;
  availability: string | null;
  fetchedAt: number;
  sourceProvider: "brave" | "serper" | "tavily";
  confidence: "low" | "medium" | "high";
  provenance: "live Qatar price";
}

export interface ComponentSourcingResult {
  componentId: string;
  name: string;
  quantity: number;
  estimateUnitPriceQar: number;
  substitutes: string[];
  offers: PartsOffer[];
  status:
    | "live"
    | "cached"
    | "no-verified-offer"
    | "provider-unavailable"
    | "fallback";
  label:
    | "Live Qatar price"
    | "Cached Qatar price"
    | "No verified local offer found"
    | "Demo catalog estimate";
  checkedAt: number;
}

export interface PartsSearchResponse {
  provider: "brave" | "serper" | "tavily" | "none";
  configured: boolean;
  checkedAt: number;
  ttlMs: number;
  results: ComponentSourcingResult[];
  liveTotalQar: number | null;
  estimateTotalQar: number;
  provenance: "live Qatar price" | "demo-catalog" | "cached";
  note: string;
}

export interface GeneratedProjectSpec {
  title: string;
  learningGoal: string;
  grade: string | null;
  skillLevel: SkillLevel;
  board: { id: string; name: string; fqbn: string };
  deviceBehavior: string;
  circuit: CircuitGraph;
  code: CodeBundle;
  bom: PricedComponent[];
  estimatedBudgetQar: number;
  estimatedMinutes: number;
  safetyRequirements: string[];
  compatibilityWarnings: string[];
  validation: {
    status: ValidationStatus;
    checks: GeneratedValidationCheck[];
  };
  compile: ArduinoCompileResult;
  simulation: WokwiSimulationResult;
  wokwiDiagram: WokwiDiagram;
  provenance: {
    design: "fanar" | "deterministic";
    circuit: "deterministic";
    code: "deterministic";
    pricing: "demo-catalog" | "cached" | "live";
  };
}

export interface WokwiPart {
  type: string;
  id: string;
  top: number;
  left: number;
  attrs: Record<string, string>;
}

export interface WokwiDiagram {
  version: number;
  author: string;
  editor: string;
  parts: WokwiPart[];
  connections: [string, string, string, string[]][];
}

export interface AssessResponse {
  score: number;
  total: number;
  percent: number;
  perQuestion: {
    id: string;
    correct: boolean;
    selectedIndex: number;
    correctIndex: number;
    explanation: string;
  }[];
  feedback: string;
  feedbackSource: "fanar" | "fallback";
}
