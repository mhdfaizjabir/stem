"use client";

import * as React from "react";
import { RotateCcw, Tags, ZoomIn, ZoomOut } from "lucide-react";
import type { GeneratedProjectSpec } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const SYMBOL_COLOR: Record<string, string> = {
  "arduino-uno": "#0f766e",
  "arduino-nano": "#0f766e",
  breadboard: "#f8fafc",
  led: "#ef4444",
  buzzer: "#f59e0b",
  "dc-motor": "#64748b",
  "motor-driver": "#334155",
  "flyback-diode": "#8b5cf6",
  "fan-blade": "#38bdf8",
  dht11: "#22c55e",
  ldr: "#eab308",
  "push-button": "#3b82f6",
  "soil-moisture": "#84cc16",
};

export function ConceptScene({ spec }: { spec: GeneratedProjectSpec }) {
  const [rotation, setRotation] = React.useState(0);
  const [zoom, setZoom] = React.useState(1);
  const [labels, setLabels] = React.useState(true);
  const [active, setActive] = React.useState<string | null>(null);
  const items = spec.bom.slice(0, 10);

  return (
    <div className="rounded-2xl border border-border bg-slate-50 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-slate-700">
          Concept preview - use the verified wiring blueprint for exact electrical connections.
        </p>
        <div className="flex gap-1">
          <Button type="button" variant="outline" size="sm" onClick={() => setRotation((r) => r - 12)} aria-label="Rotate left">
            <RotateCcw className="h-4 w-4" />
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => setZoom((z) => Math.max(0.75, z - 0.1))} aria-label="Zoom out">
            <ZoomOut className="h-4 w-4" />
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => setZoom((z) => Math.min(1.35, z + 0.1))} aria-label="Zoom in">
            <ZoomIn className="h-4 w-4" />
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => setLabels((v) => !v)} aria-label="Toggle labels">
            <Tags className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <svg viewBox="0 0 820 360" className="h-auto w-full">
        <defs>
          <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="10" stdDeviation="8" floodColor="#0f172a" floodOpacity="0.16" />
          </filter>
        </defs>
        <g transform={`translate(410 190) scale(${zoom}) rotate(${rotation}) translate(-410 -190)`}>
          <polygon points="110,240 410,90 710,240 410,330" fill="#e2e8f0" stroke="#cbd5e1" strokeWidth="2" />
          {items.map((item, index) => {
            const row = Math.floor(index / 5);
            const col = index % 5;
            const x = 180 + col * 120 + row * 35;
            const y = 220 - row * 70 - (col % 2) * 18;
            const color = SYMBOL_COLOR[item.componentId] ?? "#94a3b8";
            const isActive = active === item.componentId;
            return (
              <g
                key={item.componentId}
                onClick={() => setActive(item.componentId)}
                className="cursor-pointer"
                filter="url(#softShadow)"
              >
                <ellipse cx={x + 36} cy={y + 34} rx={42} ry={16} fill="#94a3b8" opacity="0.25" />
                <rect
                  x={x}
                  y={y}
                  width={74}
                  height={46}
                  rx={8}
                  fill={isActive ? "#fef3c7" : "#fff"}
                  stroke={isActive ? "#f59e0b" : "#cbd5e1"}
                  strokeWidth={isActive ? 3 : 2}
                />
                <rect x={x + 10} y={y + 10} width={54} height={20} rx={6} fill={color} opacity="0.92" />
                {item.componentId === "fan-blade" && (
                  <g transform={`translate(${x + 37} ${y + 22})`}>
                    <path d="M0,-4 C26,-26 36,-10 9,0 C36,10 26,26 0,4 C-26,26 -36,10 -9,0 C-36,-10 -26,-26 0,-4" fill="#38bdf8" opacity="0.9" />
                  </g>
                )}
                {labels && (
                  <text x={x + 37} y={y + 66} textAnchor="middle" fontSize="10" fontWeight="600" fill="#334155">
                    {item.name.length > 18 ? `${item.name.slice(0, 16)}...` : item.name}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      </svg>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {items.map((item) => (
          <button
            key={item.componentId}
            type="button"
            onClick={() => setActive(item.componentId)}
            className={cn(
              "rounded-full border px-2.5 py-1 text-xs transition-colors",
              active === item.componentId
                ? "border-amber-300 bg-amber-50 text-amber-800"
                : "border-slate-200 bg-white text-slate-500 hover:border-brand-200",
            )}
          >
            {item.name}
          </button>
        ))}
      </div>
    </div>
  );
}
