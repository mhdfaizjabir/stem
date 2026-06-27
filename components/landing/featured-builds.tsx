import Link from "next/link";
import { Clock, Wallet, GraduationCap, ShieldCheck, ArrowRight } from "lucide-react";
import { blueprints } from "@/data/blueprints";
import { Badge } from "@/components/ui/badge";

export function FeaturedBuilds() {
  return (
    <section className="border-y border-border bg-white/60">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="mb-8 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <Badge tone="safe">
              <ShieldCheck className="h-3.5 w-3.5" />
              Verified library
            </Badge>
            <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
              Featured verified builds
            </h2>
            <p className="mt-1.5 max-w-xl text-sm text-slate-600">
              Every build below ships with tested wiring, tested code, safety
              notes, and a teacher report — the agent only ever recommends from
              this verified set.
            </p>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {blueprints.map((b, i) => (
            <Link
              key={b.id}
              href={`/create?blueprint=${b.id}`}
              className="group animate-slide-up flex flex-col overflow-hidden rounded-2xl border border-border bg-surface card-shadow transition-all hover:-translate-y-1 hover:card-shadow-lg"
              style={{ animationDelay: `${i * 90}ms` }}
            >
              <div className="bg-brand-gradient p-5">
                <h3 className="text-lg font-semibold text-white">{b.title}</h3>
                <p className="mt-1 text-sm text-white/85">{b.tagline}</p>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <p className="text-sm text-slate-600">{b.shortDescription}</p>
                <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
                  <Meta icon={Clock} label={`${b.estimatedMinutes} min`} />
                  <Meta icon={Wallet} label={`~${b.estimatedCostQar} QAR`} />
                  <Meta
                    icon={GraduationCap}
                    label={`Gr ${b.gradeMin}–${b.gradeMax}`}
                  />
                </div>
                <span className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-brand-600">
                  Build this
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function Meta({
  icon: Icon,
  label,
}: {
  icon: typeof Clock;
  label: string;
}) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-lg bg-slate-50 py-2 text-center text-slate-600">
      <Icon className="h-4 w-4 text-brand-500" />
      <span className="font-medium">{label}</span>
    </div>
  );
}
