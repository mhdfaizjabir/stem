"use client";

import * as React from "react";
import { Send, Loader2, Sparkles, MessageSquare } from "lucide-react";
import type { Blueprint, Session, TutorResponse } from "@/lib/types";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Toggle } from "@/components/ui/field";
import { FanarPill } from "@/components/fanar-pill";
import { cn } from "@/lib/utils";

interface Msg {
  role: "user" | "assistant";
  text: string;
  source?: "fanar" | "fallback";
  nextStep?: string | null;
  lang?: "en" | "ar";
}

const SUGGESTIONS = [
  "Why do I need a resistor?",
  "What does the sensor do?",
  "My LED is not turning on.",
  "Explain this like I am 10.",
];

export function TutorTab({
  session,
  blueprint,
}: {
  session: Session;
  blueprint: Blueprint;
}) {
  const [messages, setMessages] = React.useState<Msg[]>([
    {
      role: "assistant",
      text: `Hi! I'm your build tutor for the ${blueprint.title}. Ask me anything about the wiring, code, or any step — I'll keep it grounded in this verified build.`,
      source: undefined,
    },
  ]);
  const [input, setInput] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [arabic, setArabic] = React.useState(session.resolved.arabicExplanations);
  const endRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function send(question: string) {
    const q = question.trim();
    if (!q || loading) return;
    setMessages((m) => [...m, { role: "user", text: q }]);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: session.sessionId,
          blueprintId: blueprint.id,
          question: q,
          currentStep: session.progress.currentStep,
          completedSteps: session.progress.completedSteps,
          grade: session.resolved.grade,
          skillLevel: session.resolved.skillLevel,
          materialsAvailable: session.resolved.materialsAvailable,
          arabic,
          projectTitle: blueprint.title,
          projectSummary: blueprint.shortDescription,
          materialNames: blueprint.materials.map((m) => m.name),
          pinMap: blueprint.wiring.pinMap,
          safetyNotes: [...blueprint.safety.notes, ...blueprint.safety.hazards],
          currentStepText:
            blueprint.steps[session.progress.currentStep - 1]?.instruction,
        }),
      });
      const data = (await res.json()) as TutorResponse;
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          text: data.answer,
          source: data.source,
          nextStep: data.nextStep,
          lang: data.language,
        },
      ]);
    } catch {
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          text: "Sorry — I couldn't reach the tutor. Please try again.",
          source: "fallback",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <Card className="flex flex-col lg:col-span-2">
        <div className="flex items-center gap-2 border-b border-border px-5 py-3">
          <MessageSquare className="h-4 w-4 text-brand-600" />
          <span className="text-sm font-semibold">Fanar tutor</span>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4" style={{ maxHeight: 460 }}>
          {messages.map((m, i) => (
            <div
              key={i}
              className={cn(
                "flex",
                m.role === "user" ? "justify-end" : "justify-start",
              )}
            >
              <div
                className={cn(
                  "max-w-[85%] rounded-2xl px-4 py-2.5 text-sm",
                  m.role === "user"
                    ? "bg-brand-600 text-white"
                    : "bg-slate-100 text-slate-700",
                )}
                dir={m.lang === "ar" ? "rtl" : "ltr"}
              >
                <p className="whitespace-pre-wrap">{m.text}</p>
                {m.role === "assistant" && m.nextStep && (
                  <p className="mt-2 rounded-lg bg-white/70 px-2 py-1.5 text-xs text-slate-600">
                    <span className="font-medium text-brand-600">Next: </span>
                    {m.nextStep}
                  </p>
                )}
                {m.role === "assistant" && m.source && (
                  <div className="mt-2">
                    <FanarPill mode={m.source === "fanar" ? "fanar" : "fallback"} />
                  </div>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin" /> Fanar is thinking…
            </div>
          )}
          <div ref={endRef} />
        </div>
        <div className="border-t border-border p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="flex gap-2"
          >
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={arabic ? "اسأل عن أي خطوة…" : "Ask about any step…"}
              dir={arabic ? "rtl" : "ltr"}
            />
            <Button type="submit" disabled={loading || !input.trim()}>
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </Card>

      <div className="space-y-5">
        <Card>
          <div className="p-5">
            <Toggle
              checked={arabic}
              onChange={setArabic}
              label="Arabic answers"
              description="Ask Fanar to reply in Arabic."
            />
          </div>
        </Card>
        <Card>
          <div className="p-5">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
              <Sparkles className="h-4 w-4 text-brand-600" />
              Try asking
            </h3>
            <div className="flex flex-col gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  disabled={loading}
                  className="rounded-xl border border-border px-3 py-2 text-left text-sm text-slate-600 transition-colors hover:border-brand-200 hover:bg-brand-50"
                >
                  {s}
                </button>
              ))}
              {arabic && (
                <button
                  onClick={() => send("اشرح لي ما هو المستشعر بطريقة بسيطة")}
                  disabled={loading}
                  dir="rtl"
                  className="rounded-xl border border-border px-3 py-2 text-right text-sm text-slate-600 transition-colors hover:border-brand-200 hover:bg-brand-50"
                >
                  اشرح لي ما هو المستشعر بطريقة بسيطة
                </button>
              )}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
