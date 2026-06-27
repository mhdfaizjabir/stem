#!/usr/bin/env node
/**
 * Live Fanar smoke test for a running GenBuilders dev server.
 *
 * Safe-output rule: this script never prints API keys, request headers, raw env
 * values, raw response bodies, or provider error payloads. It reports only
 * provenance, PASS/FAIL/FALLBACK status, model/provider labels, and latency.
 */

import { readFile } from "node:fs/promises";
import path from "node:path";

const DEFAULT_BASE_URL = "http://localhost:3000";
const baseUrl = (process.env.BASE_URL || process.argv[2] || DEFAULT_BASE_URL).replace(
  /\/$/,
  "",
);

const CREATE_PROMPT =
  "Create a Grade 8 STEM project about saving water. Maximum 45 minutes. Beginner-friendly. No soldering. Budget under 90 QAR.";
const ENGLISH_TUTOR_PROMPT =
  "Why do I need a resistor? Explain like I am 10.";
const ARABIC_TUTOR_PROMPT = "اشرح لي ما هو المستشعر بطريقة بسيطة";

const createPayload = {
  mode: "teacher",
  rawRequest: CREATE_PROMPT,
  skillLevel: "beginner",
  timeMinutes: 45,
  materialsAvailable: [],
  noSoldering: true,
  adultSupervisionAvailable: true,
  arabicExplanations: false,
  learningFocus: "water conservation and sustainability",
};

function statusLabel(result) {
  if (result.source === "fallback") return "FALLBACK";
  return result.ok ? "PASS" : "FAIL";
}

function hasArabicText(value) {
  return /[\u0600-\u06ff]/.test(value || "");
}

function around90(value) {
  return typeof value === "number" && value >= 80 && value <= 95;
}

function gradeNumber(value) {
  if (value == null) return null;
  const match = String(value).match(/\d+/);
  return match ? Number(match[0]) : null;
}

function providerHost(baseUrlValue) {
  if (!baseUrlValue) return "unavailable";
  try {
    return new URL(baseUrlValue).host || "custom";
  } catch {
    return "custom";
  }
}

function classifyCreateFailure(session, keyConfigured) {
  if (!keyConfigured) return "Fanar absent";
  const extract = session?.audit?.find?.((event) => event.stage === "extract");
  const detail = `${extract?.detail ?? ""}`.toLowerCase();
  if (detail.includes("not configured") || detail.includes("not set")) {
    return "Fanar absent";
  }
  if (
    detail.includes("http") ||
    detail.includes("timed out") ||
    detail.includes("fetch") ||
    detail.includes("network")
  ) {
    return "Fanar API/network failed";
  }
  if (extract?.source !== "fanar") return "fallback was used";
  return "validation failed";
}

async function localKeyPresent() {
  if (process.env.FANAR_API_KEY?.trim()) return true;

  for (const filename of [".env.local", ".env"]) {
    try {
      const text = await readFile(path.join(process.cwd(), filename), "utf8");
      for (const rawLine of text.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith("#")) continue;
        const match = line.match(/^FANAR_API_KEY\s*=\s*(.*)$/);
        if (!match) continue;
        const value = match[1].trim().replace(/^['"]|['"]$/g, "");
        if (value.length > 0) return true;
      }
    } catch {
      // Missing env files are fine; the server status endpoint is authoritative.
    }
  }
  return false;
}

async function requestJson(endpoint, options = {}, timeoutMs = 120_000) {
  const started = Date.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${baseUrl}${endpoint}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers ?? {}),
      },
      signal: controller.signal,
    });
    const latencyMs = Date.now() - started;
    const json = await response.json().catch(() => null);
    return { ok: response.ok, status: response.status, json, latencyMs };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      json: null,
      latencyMs: Date.now() - started,
      error: error instanceof Error && error.name === "AbortError" ? "timeout" : "request-failed",
    };
  } finally {
    clearTimeout(timeout);
  }
}

async function postJson(endpoint, body, timeoutMs) {
  return requestJson(
    endpoint,
    {
      method: "POST",
      body: JSON.stringify(body),
    },
    timeoutMs,
  );
}

function check(label, ok, actual) {
  return { label, status: ok ? "PASS" : "FAIL", actual };
}

function plannerChecks(session, statusInfo, response) {
  const extracted = session?.extracted;
  const resolved = session?.resolved;
  const extractAudit = session?.audit?.find?.((event) => event.stage === "extract");
  const intentText = [
    extracted?.normalizedTopic,
    extracted?.projectIntent,
    ...(extracted?.learningGoals ?? []),
  ].join(" ");
  const bomIds = (session?.generatedSpec?.bom ?? []).map((part) => part.componentId);
  const pinIds = (session?.generatedSpec?.circuit?.pinMap ?? []).map((pin) => pin.pin);

  return [
    check(
      "live Fanar source",
      response.ok && session?.fanar?.used === true && extractAudit?.source === "fanar",
      `${session?.fanar?.used === true}/${extractAudit?.source ?? "missing"}`,
    ),
    check(
      "selected Soil Moisture Monitor family",
      session?.selectedBlueprintId === "soil_moisture_monitor" &&
        session?.resultState === "supported_build",
      session?.selectedBlueprintId ?? "missing",
    ),
    check(
      "Grade 8",
      gradeNumber(extracted?.grade) === 8 || gradeNumber(resolved?.grade) === 8,
      `${extracted?.grade ?? "null"} / ${resolved?.grade ?? "null"}`,
    ),
    check(
      "45 minute maximum",
      extracted?.timeMinutes === 45 || resolved?.timeMinutes === 45,
      `${extracted?.timeMinutes ?? "null"} / ${resolved?.timeMinutes ?? "null"}`,
    ),
    check(
      "budget around 90 QAR",
      around90(extracted?.budgetQar ?? resolved?.budgetQar),
      `${extracted?.budgetQar ?? "null"} / ${resolved?.budgetQar ?? "null"}`,
    ),
    check(
      "no soldering",
      extracted?.noSoldering === true || resolved?.noSoldering === true,
      `${extracted?.noSoldering ?? "null"} / ${resolved?.noSoldering ?? "null"}`,
    ),
    check(
      "water/sustainability intent",
      /water|save|saving|sustain|plant|soil|moisture|irrigation/i.test(intentText),
      intentText || "missing",
    ),
    check("BOM includes soil sensor", bomIds.includes("soil-moisture"), bomIds.join(",")),
    check("BOM includes LED", bomIds.includes("led"), bomIds.join(",")),
    check(
      "resolved pins coherent",
      pinIds.includes("A0") &&
        session?.generatedSpec?.circuit?.pinMap?.some?.((pin) =>
          /led/i.test(pin.connectedTo || ""),
        ),
      pinIds.join(","),
    ),
    check("model provenance", Boolean(session?.fanar?.model || statusInfo.model), session?.fanar?.model || statusInfo.model || "missing"),
    check("provider provenance", Boolean(statusInfo.provider), statusInfo.provider || "missing"),
  ];
}

function validatePlanner(response, statusInfo) {
  const session = response.json?.session;
  const extractAudit = session?.audit?.find?.((event) => event.stage === "extract");

  const fanarUsed =
    response.ok &&
    session?.fanar?.used === true &&
    extractAudit?.source === "fanar";
  const checks = plannerChecks(session, statusInfo, response);

  return {
    ok: checks.every((item) => item.status === "PASS"),
    source: fanarUsed ? "fanar" : "fallback",
    latencyMs: response.latencyMs,
    session,
    checks,
  };
}

function validateEnglishTutor(response) {
  const source = response.json?.source === "fanar" ? "fanar" : "fallback";
  return {
    ok:
      response.ok &&
      source === "fanar" &&
      response.json?.language === "en" &&
      typeof response.json?.answer === "string" &&
      response.json.answer.trim().length > 0,
    source,
    latencyMs: response.latencyMs,
  };
}

function validateArabicTutor(response) {
  const source = response.json?.source === "fanar" ? "fanar" : "fallback";
  const language = response.json?.language ?? "unavailable";
  const rtl =
    typeof response.json?.dir === "string"
      ? response.json.dir
      : typeof response.json?.rtl === "boolean"
        ? String(response.json.rtl)
        : "n/a";

  return {
    ok:
      response.ok &&
      source === "fanar" &&
      language === "ar" &&
      typeof response.json?.answer === "string" &&
      hasArabicText(response.json.answer),
    source,
    latencyMs: response.latencyMs,
    language,
    rtl,
  };
}

function safePlannerError(planner, keyConfigured) {
  if (planner.ok) return "none";
  const failed = planner.checks
    .filter((item) => item.status === "FAIL")
    .map((item) => item.label);
  const category = classifyCreateFailure(planner.session, keyConfigured);
  return failed.length ? `${category}; failed checks: ${failed.join(", ")}` : category;
}

function printPlannerDiagnostic(planner, statusInfo) {
  const session = planner.session;
  const extracted = session?.extracted;
  const resolved = session?.resolved;
  const extractAudit = session?.audit?.find?.((event) => event.stage === "extract");

  console.log("Planner diagnostic (redacted):");
  console.log(`  source: ${extractAudit?.source ?? "missing"}`);
  console.log(`  model: ${session?.fanar?.model || statusInfo.model || "unavailable"}`);
  console.log(`  selected base: ${session?.selectedBlueprintId ?? "missing"} / ${session?.buildPack?.title ?? "missing"}`);
  console.log(`  match reason: ${session?.buildPack?.selectionReason ?? "missing"}`);
  console.log(`  extracted grade: ${extracted?.grade ?? "null"} (resolved=${resolved?.grade ?? "null"})`);
  console.log(`  extracted duration: ${extracted?.timeMinutes ?? "null"} (resolved=${resolved?.timeMinutes ?? "null"})`);
  console.log(`  extracted budget: ${extracted?.budgetQar ?? "null"} (resolved=${resolved?.budgetQar ?? "null"})`);
  console.log(`  extracted no-soldering: ${extracted?.noSoldering ?? "null"} (resolved=${resolved?.noSoldering ?? "null"})`);
  console.log(`  extracted topic: ${extracted?.normalizedTopic ?? "null"} (resolved=${resolved?.topic ?? "null"})`);
  console.log(`  sustainability intent: ${extracted?.projectIntent ?? "null"}`);
  console.log("  validation checks:");
  for (const item of planner.checks) {
    console.log(`    ${item.status} - ${item.label}: ${item.actual}`);
  }
}

async function main() {
  const localKey = await localKeyPresent();

  const statusResponse = await requestJson("/api/fanar-status", { method: "GET" }, 20_000);
  const serverConfigured = statusResponse.ok
    ? statusResponse.json?.configured === true
    : localKey;
  const statusInfo = {
    configured: serverConfigured,
    model: statusResponse.ok ? statusResponse.json?.model || null : null,
    provider: statusResponse.ok
      ? providerHost(statusResponse.json?.baseUrl)
      : "unavailable",
  };

  const createResponse = await postJson("/api/projects/create", createPayload, 120_000);
  const planner = validatePlanner(createResponse, statusInfo);

  const session = planner.session;
  const tutorBase = {
    sessionId: session?.sessionId ?? "smoke-session",
    blueprintId: session?.selectedBlueprintId ?? "smart-water-saver-v1",
    currentStep: 1,
    completedSteps: [],
    grade: session?.resolved?.grade ?? "Grade 8",
    skillLevel: session?.resolved?.skillLevel ?? "beginner",
    materialsAvailable: session?.resolved?.materialsAvailable ?? [],
    projectTitle: session?.resolvedFamilyName ?? session?.buildPack?.title,
    projectSummary: session?.generatedSpec?.deviceBehavior,
    materialNames: (session?.generatedSpec?.bom ?? []).map((item) => item.name),
    pinMap: session?.generatedSpec?.circuit?.pinMap ?? [],
    safetyNotes: session?.generatedSpec?.safetyRequirements ?? [],
    currentStepText: session?.generatedSpec?.deviceBehavior,
  };

  const englishResponse = await postJson(
    "/api/tutor",
    { ...tutorBase, question: ENGLISH_TUTOR_PROMPT, arabic: false },
    60_000,
  );
  const englishTutor = validateEnglishTutor(englishResponse);

  const arabicResponse = await postJson(
    "/api/tutor",
    { ...tutorBase, question: ARABIC_TUTOR_PROMPT, arabic: true },
    60_000,
  );
  const arabicTutor = validateArabicTutor(arabicResponse);

  const model = session?.fanar?.model || statusInfo.model || "unavailable";
  const keyStatus = statusInfo.configured ? "configured" : "absent";
  const allLive =
    statusInfo.configured &&
    planner.ok &&
    planner.source === "fanar" &&
    englishTutor.ok &&
    englishTutor.source === "fanar" &&
    arabicTutor.ok &&
    arabicTutor.source === "fanar";

  const reason = allLive
    ? "all live Fanar checks passed"
    : classifyCreateFailure(session, statusInfo.configured);
  const plannerError = safePlannerError(planner, statusInfo.configured);

  console.log(`Fanar key: ${keyStatus}`);
  console.log(`Model/provider: ${model} / ${statusInfo.provider}`);
  console.log(
    `Planner: ${statusLabel(planner)} (${planner.latencyMs}ms)`,
  );
  console.log(
    `English tutor: ${statusLabel(englishTutor)} (${englishTutor.latencyMs}ms)`,
  );
  console.log(
    `Arabic tutor: ${statusLabel(arabicTutor)} (${arabicTutor.latencyMs}ms, language=${arabicTutor.language}, rtl=${arabicTutor.rtl})`,
  );
  printPlannerDiagnostic(planner, statusInfo);
  console.log(`Safe planner error: ${plannerError}`);
  console.log(`Overall: ${allLive ? "PASS" : "FAIL"} (${reason})`);

  process.exitCode = allLive ? 0 : 1;
}

main().catch(() => {
  console.log("Fanar key: absent");
  console.log("Model/provider: unavailable / unavailable");
  console.log("Planner: FAIL (0ms)");
  console.log("English tutor: FAIL (0ms)");
  console.log("Arabic tutor: FAIL (0ms, language=unavailable, rtl=n/a)");
  console.log("Overall: FAIL (request failed)");
  process.exitCode = 1;
});
