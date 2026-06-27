import Link from "next/link";
import { Lightbulb, GraduationCap, Wrench, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

const entries = [
  {
    href: "/create?intent=idea",
    icon: Lightbulb,
    title: "Build from an Idea",
    description:
      "Start from curiosity — “something that tells me when a plant needs water.”",
    accent: "from-amber-400/20 to-amber-500/5 text-amber-600",
  },
  {
    href: "/create?intent=class",
    icon: GraduationCap,
    title: "Create a Class Project",
    description:
      "Enter a lesson objective and get a classroom-ready, timed activity.",
    accent: "from-brand-400/20 to-brand-500/5 text-brand-600",
  },
  {
    href: "/create?intent=fix",
    icon: Wrench,
    title: "Fix My Prototype",
    description:
      "Stuck on a wire or a stubborn LED? Get cautious, grounded troubleshooting.",
    accent: "from-emerald-400/20 to-emerald-500/5 text-emerald-600",
  },
];

export function EntryCards() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <div className="grid gap-4 sm:grid-cols-3">
        {entries.map((e, i) => (
          <Link
            key={e.href}
            href={e.href}
            className="group animate-slide-up relative overflow-hidden rounded-2xl border border-border bg-surface p-6 card-shadow transition-all hover:-translate-y-1 hover:card-shadow-lg"
            style={{ animationDelay: `${i * 80}ms` }}
          >
            <div
              className={cn(
                "mb-4 grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br",
                e.accent,
              )}
            >
              <e.icon className="h-6 w-6" />
            </div>
            <h3 className="text-base font-semibold">{e.title}</h3>
            <p className="mt-1.5 text-sm text-slate-600">{e.description}</p>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-brand-600">
              Get started
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
