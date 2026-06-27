import * as React from "react";
import { Check, AlertTriangle, ShieldX, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ValidationStatus } from "@/lib/types";

type Tone = "brand" | "neutral" | "safe" | "warn" | "danger";

const tones: Record<Tone, string> = {
  brand: "bg-brand-50 text-brand-700 border-brand-100",
  neutral: "bg-slate-100 text-slate-600 border-slate-200",
  safe: "bg-emerald-50 text-emerald-700 border-emerald-200",
  warn: "bg-amber-50 text-amber-700 border-amber-200",
  danger: "bg-rose-50 text-rose-700 border-rose-200",
};

export function Badge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: Tone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

const statusMap: Record<
  ValidationStatus,
  { tone: Tone; label: string; Icon: typeof Check }
> = {
  pass: { tone: "safe", label: "Pass", Icon: Check },
  warning: { tone: "warn", label: "Warning", Icon: AlertTriangle },
  blocked: { tone: "danger", label: "Blocked", Icon: ShieldX },
};

export function StatusBadge({
  status,
  label,
  className,
}: {
  status: ValidationStatus;
  label?: string;
  className?: string;
}) {
  const { tone, label: defaultLabel, Icon } = statusMap[status];
  return (
    <Badge tone={tone} className={className}>
      <Icon className="h-3.5 w-3.5" />
      {label ?? defaultLabel}
    </Badge>
  );
}

export function SafetyBadge({ status }: { status: ValidationStatus }) {
  if (status === "pass") {
    return (
      <Badge tone="safe">
        <ShieldCheck className="h-3.5 w-3.5" />
        Safety checked
      </Badge>
    );
  }
  return <StatusBadge status={status} label="Safety review" />;
}
