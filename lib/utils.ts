import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Tailwind-aware className combiner. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/** Parse a grade label like "Grade 8" / "8" / "Year 9" into a number. */
export function parseGradeNumber(grade?: string | null): number | null {
  if (!grade) return null;
  const match = grade.match(/\d+/);
  return match ? Number(match[0]) : null;
}

/** Estimate an age band for a grade (used when only grade is provided). */
export function gradeToApproxAge(gradeNumber: number | null): number | null {
  if (gradeNumber == null) return null;
  return gradeNumber + 5; // Grade 8 ≈ 13 years old
}

export function clampNumber(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function uid(prefix = "sess"): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 7)}`;
}

/** Normalise a free-text material name for loose matching. */
export function normaliseMaterial(name: string): string {
  return name
    .toLowerCase()
    .replace(/[()]/g, " ")
    .replace(/\b(a|an|the|module|sensor|board|pcs|pieces|set)\b/g, " ")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
