"use client";

import * as React from "react";
import { Copy, Check } from "lucide-react";
import { cn } from "@/lib/utils";

const KEYWORDS = new Set([
  "const",
  "int",
  "void",
  "if",
  "else",
  "for",
  "while",
  "return",
  "true",
  "false",
  "HIGH",
  "LOW",
  "OUTPUT",
  "INPUT",
  "INPUT_PULLUP",
]);

const BUILTINS = new Set([
  "pinMode",
  "digitalWrite",
  "digitalRead",
  "analogRead",
  "delay",
  "Serial",
  "begin",
  "print",
  "println",
  "setup",
  "loop",
]);

const TOKEN = /(\s+)|("(?:[^"\\]|\\.)*")|(\b\d+\b)|([A-Za-z_]\w*)|([^\sA-Za-z_0-9]+)/g;

function renderLine(line: string, key: number): React.ReactNode {
  const commentIdx = line.indexOf("//");
  const codePart = commentIdx === -1 ? line : line.slice(0, commentIdx);
  const comment = commentIdx === -1 ? "" : line.slice(commentIdx);

  const nodes: React.ReactNode[] = [];
  let match: RegExpExecArray | null;
  TOKEN.lastIndex = 0;
  let i = 0;
  while ((match = TOKEN.exec(codePart)) !== null) {
    const [, ws, str, num, ident, punct] = match;
    if (ws) nodes.push(ws);
    else if (str) nodes.push(<span key={i} className="text-amber-300">{str}</span>);
    else if (num) nodes.push(<span key={i} className="text-sky-300">{num}</span>);
    else if (ident) {
      if (KEYWORDS.has(ident))
        nodes.push(<span key={i} className="text-violet-300">{ident}</span>);
      else if (BUILTINS.has(ident))
        nodes.push(<span key={i} className="text-blue-300">{ident}</span>);
      else nodes.push(<span key={i} className="text-slate-200">{ident}</span>);
    } else if (punct) {
      nodes.push(<span key={i} className="text-slate-400">{punct}</span>);
    }
    i += 1;
  }

  return (
    <div key={key} className="whitespace-pre">
      {nodes}
      {comment && <span className="text-emerald-400/80">{comment}</span>}
      {line === "" && "\n"}
    </div>
  );
}

export function CodeBlock({
  code,
  filename,
  className,
}: {
  code: string;
  filename?: string;
  className?: string;
}) {
  const [copied, setCopied] = React.useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  }

  const lines = code.replace(/\n$/, "").split("\n");

  return (
    <div className={cn("overflow-hidden rounded-2xl border border-slate-800 bg-slate-900", className)}>
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2.5">
        <span className="font-mono text-xs text-slate-400">
          {filename ?? "sketch.ino"}
        </span>
        <button
          onClick={copy}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-slate-300 transition-colors hover:bg-slate-800"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" /> Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" /> Copy
            </>
          )}
        </button>
      </div>
      <div className="overflow-x-auto p-4 font-mono text-[13px] leading-relaxed">
        {lines.map((l, idx) => (
          <div key={idx} className="flex">
            <span className="mr-4 w-6 flex-shrink-0 select-none text-right text-slate-600">
              {idx + 1}
            </span>
            {renderLine(l, idx)}
          </div>
        ))}
      </div>
    </div>
  );
}
