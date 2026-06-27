import { Sparkles, WifiOff } from "lucide-react";
import { cn } from "@/lib/utils";

type Mode = "fanar" | "fallback";

/**
 * Honest provenance label. Only show "Powered by Fanar" when a genuine live
 * Fanar response was received; otherwise clearly mark offline fallback.
 */
export function FanarPill({
  mode,
  model,
  className,
}: {
  mode: Mode;
  model?: string | null;
  className?: string;
}) {
  if (mode === "fanar") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-700",
          className,
        )}
      >
        <Sparkles className="h-3.5 w-3.5" />
        Powered by Fanar
        {model ? <span className="text-brand-400">· {model}</span> : null}
      </span>
    );
  }
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700",
        className,
      )}
    >
      <WifiOff className="h-3.5 w-3.5" />
      Offline fallback — Fanar unavailable
    </span>
  );
}
