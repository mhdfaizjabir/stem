import Link from "next/link";
import { Boxes } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({
  className,
  withWordmark = true,
}: {
  className?: string;
  withWordmark?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-gradient text-white shadow-sm shadow-brand-600/30">
        <Boxes className="h-5 w-5" />
      </span>
      {withWordmark && (
        <span className="text-lg font-semibold tracking-tight">
          Gen<span className="text-brand-gradient">Builders</span>
        </span>
      )}
    </span>
  );
}

export function SiteHeader({ active }: { active?: "home" | "create" }) {
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-surface/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" aria-label="GenBuilders home">
          <Logo />
        </Link>
        <nav className="flex items-center gap-1 text-sm">
          <Link
            href="/"
            className={cn(
              "rounded-lg px-3 py-2 font-medium transition-colors hover:bg-brand-50",
              active === "home" ? "text-brand-700" : "text-slate-600",
            )}
          >
            Home
          </Link>
          <Link
            href="/create"
            className={cn(
              "rounded-lg px-3 py-2 font-medium transition-colors hover:bg-brand-50",
              active === "create" ? "text-brand-700" : "text-slate-600",
            )}
          >
            Start a build
          </Link>
        </nav>
      </div>
    </header>
  );
}
