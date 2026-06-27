import Link from "next/link";
import { Sparkles, ArrowRight, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-border bg-grid">
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        aria-hidden
        style={{
          background:
            "radial-gradient(60% 50% at 50% 0%, rgba(99,102,241,0.14), transparent 70%)",
        }}
      />
      <div className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6 sm:py-28">
        <div className="animate-slide-up mx-auto inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50/80 px-3 py-1 text-xs font-medium text-brand-700">
          <Sparkles className="h-3.5 w-3.5" />
          Agentic STEM build studio · Powered by Fanar
        </div>

        <h1
          className="animate-slide-up mt-6 text-balance text-4xl font-bold tracking-tight sm:text-6xl"
          style={{ animationDelay: "60ms" }}
        >
          What do you want to{" "}
          <span className="text-brand-gradient">build today?</span>
        </h1>

        <p
          className="animate-slide-up mx-auto mt-4 text-balance text-xl font-medium text-slate-500"
          style={{ animationDelay: "120ms" }}
        >
          Imagine. Build. Understand.
        </p>

        <p
          className="animate-slide-up mx-auto mt-5 max-w-2xl text-balance text-base text-slate-600 sm:text-lg"
          style={{ animationDelay: "180ms" }}
        >
          GenBuilders turns a teacher&apos;s lesson goal or a student&apos;s idea
          into a safe, verified, age-appropriate engineering build — with live
          Fanar planning, a grounded tutor, and real safety, time, and budget
          checks.
        </p>

        <div
          className="animate-slide-up mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row"
          style={{ animationDelay: "240ms" }}
        >
          <Link href="/create">
            <Button size="lg" className="w-full sm:w-auto">
              Start a build
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link href="/create?demo=water">
            <Button size="lg" variant="outline" className="w-full sm:w-auto">
              Try the flagship demo
            </Button>
          </Link>
        </div>

        <div
          className="animate-slide-up mt-6 flex items-center justify-center gap-2 text-xs text-slate-500"
          style={{ animationDelay: "300ms" }}
        >
          <ShieldCheck className="h-4 w-4 text-emerald-500" />
          Verified blueprints · No soldering · Low-voltage only
        </div>
      </div>
    </section>
  );
}
