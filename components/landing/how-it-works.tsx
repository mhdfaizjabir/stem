import {
  MessageSquare,
  ListChecks,
  Database,
  ShieldCheck,
  Calculator,
  CircuitBoard,
  PackageCheck,
} from "lucide-react";

const stages = [
  { icon: MessageSquare, title: "Understand", text: "Read the goal and mode." },
  {
    icon: ListChecks,
    title: "Extract with Fanar",
    text: "Pull structured constraints.",
  },
  { icon: Database, title: "Retrieve", text: "Rank verified blueprints." },
  { icon: ShieldCheck, title: "Safety", text: "Screen & supervise." },
  { icon: Calculator, title: "Validate", text: "Time, materials, budget." },
  {
    icon: CircuitBoard,
    title: "Engineer",
    text: "Generate & validate circuit + code.",
  },
  { icon: PackageCheck, title: "Build Pack", text: "Adapt & guide." },
];

export function HowItWorks() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
          A visible, auditable agent workflow
        </h2>
        <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-600">
          Fanar reasons about your request; deterministic tools guarantee the
          build is safe, feasible, and grounded in verified hardware facts.
        </p>
      </div>

      <ol className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
        {stages.map((s, i) => (
          <li
            key={s.title}
            className="animate-slide-up relative rounded-2xl border border-border bg-surface p-4 text-center card-shadow"
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <div className="mx-auto grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600">
              <s.icon className="h-5 w-5" />
            </div>
            <div className="mt-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
              Step {i + 1}
            </div>
            <div className="mt-0.5 text-sm font-semibold">{s.title}</div>
            <div className="mt-1 text-xs text-slate-500">{s.text}</div>
          </li>
        ))}
      </ol>
    </section>
  );
}
