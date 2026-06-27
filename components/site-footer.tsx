import { Logo } from "@/components/brand";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-border bg-surface">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6">
        <div className="flex flex-col items-center gap-1 sm:items-start">
          <Logo />
          <p className="text-xs text-slate-500">
            Imagine. Build. Understand. · Fanar Hackathon 2026
          </p>
        </div>
        <p className="max-w-sm text-center text-xs text-slate-500 sm:text-right">
          Educational reasoning &amp; bilingual tutoring by Fanar. Hardware facts
          are grounded in verified local blueprints — never invented.
        </p>
      </div>
    </footer>
  );
}
