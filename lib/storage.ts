"use client";

import type { Session } from "@/lib/types";

/**
 * Client-side session persistence in localStorage.
 * Keeps the active session, plus per-session progress and quiz state, so a
 * learner can refresh or come back without losing their place.
 */

const ACTIVE_KEY = "genbuilders:active";
const sessionKey = (id: string) => `genbuilders:session:${id}`;

function isBrowser(): boolean {
  return typeof window !== "undefined" && !!window.localStorage;
}

export function saveSession(session: Session): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(sessionKey(session.sessionId), JSON.stringify(session));
    window.localStorage.setItem(ACTIVE_KEY, session.sessionId);
  } catch {
    // storage full / disabled — non-fatal
  }
}

export function loadSession(id: string): Session | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(sessionKey(id));
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

export function loadActiveSession(): Session | null {
  if (!isBrowser()) return null;
  const id = window.localStorage.getItem(ACTIVE_KEY);
  return id ? loadSession(id) : null;
}

export function getActiveSessionId(): string | null {
  if (!isBrowser()) return null;
  return window.localStorage.getItem(ACTIVE_KEY);
}

export function updateSession(
  id: string,
  patch: (s: Session) => Session,
): Session | null {
  const current = loadSession(id);
  if (!current) return null;
  const next = patch(current);
  saveSession(next);
  return next;
}

export function clearActiveSession(): void {
  if (!isBrowser()) return;
  window.localStorage.removeItem(ACTIVE_KEY);
}
