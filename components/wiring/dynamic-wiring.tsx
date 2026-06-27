import type { CircuitGraph } from "@/lib/types";

/**
 * Renders an SVG wiring schematic directly from a generated circuit graph.
 * Unlike the verified per-blueprint SVGs, this changes with the board, parts,
 * and pin assignments the Circuit Composer produced.
 */

const NET = {
  vcc: "#ef4444",
  gnd: "#334155",
  analog: "#10b981",
  pwm: "#8b5cf6",
  digital: "#3b82f6",
};

const POWER_SYMBOLS = new Set(["sensor", "ldr", "ultrasonic", "dht", "servo"]);

function signalColor(mode: string | undefined): string {
  const m = (mode ?? "").toLowerCase();
  if (m.includes("analog")) return NET.analog;
  if (m.includes("pwm")) return NET.pwm;
  return NET.digital;
}

export function DynamicWiring({ graph }: { graph: CircuitGraph }) {
  const parts = graph.parts;
  const H = Math.max(320, 110 + parts.length * 96);
  const boardX = 40;
  const boardW = 150;
  const boardRight = boardX + boardW;
  const boardTop = 60;
  const boardH = H - 110;
  const v5Y = boardTop + 24;
  const gndY = boardTop + boardH - 24;
  const partX = 560;
  const partW = 190;

  // y position for each part row
  const partGap = (H - 120) / Math.max(parts.length, 1);
  const rowY = (i: number) => 90 + i * partGap;

  // find a pin's mode from the pin map
  const modeOf = (pin: string) =>
    graph.pinMap.find((pm) => pm.pin === pin)?.mode;

  return (
    <div className="rounded-2xl border border-border bg-slate-50 p-4">
      <svg viewBox={`0 0 ${partX + partW + 20} ${H}`} className="h-auto w-full">
        {/* board */}
        <rect x={boardX} y={boardTop} width={boardW} height={boardH} rx={14} fill="#0f172a" />
        <text x={boardX + boardW / 2} y={boardTop + 26} textAnchor="middle" fontSize={14} fontWeight={600} fill="#e2e8f0">
          {graph.boardName}
        </text>
        {/* power ports */}
        <circle cx={boardRight} cy={v5Y} r={5} fill={NET.vcc} />
        <text x={boardRight - 10} y={v5Y + 4} textAnchor="end" fontSize={11} fill="#fca5a5">5V</text>
        <circle cx={boardRight} cy={gndY} r={5} fill={NET.gnd} />
        <text x={boardRight - 10} y={gndY + 4} textAnchor="end" fontSize={11} fill="#94a3b8">GND</text>

        {parts.map((p, i) => {
          const y = rowY(i);
          const needsPower = POWER_SYMBOLS.has(p.symbol);
          return (
            <g key={p.refId}>
              {/* power wires */}
              {needsPower && (
                <path d={`M${boardRight},${v5Y} C ${boardRight + 120},${v5Y} ${partX - 120},${y - 14} ${partX},${y - 14}`} fill="none" stroke={NET.vcc} strokeWidth={2} />
              )}
              <path d={`M${boardRight},${gndY} C ${boardRight + 120},${gndY} ${partX - 120},${y + 14} ${partX},${y + 14}`} fill="none" stroke={NET.gnd} strokeWidth={2} />

              {/* signal wires for each board pin this part uses */}
              {p.pins.map((pin, j) => {
                const color = signalColor(modeOf(pin));
                const sy = boardTop + 50 + ((i * 2 + j) % Math.max(boardH - 90, 1)) + j * 16;
                return (
                  <g key={pin}>
                    <circle cx={boardRight} cy={sy} r={4} fill={color} />
                    <text x={boardRight - 9} y={sy + 4} textAnchor="end" fontSize={10} fill="#cbd5e1">{pin}</text>
                    <path d={`M${boardRight},${sy} C ${boardRight + 130},${sy} ${partX - 110},${y} ${partX},${y}`} fill="none" stroke={color} strokeWidth={2.5} />
                  </g>
                );
              })}

              {/* part box */}
              <rect x={partX} y={y - 26} width={partW} height={52} rx={10} fill="#fff" stroke="#cbd5e1" strokeWidth={2} />
              <text x={partX + partW / 2} y={y - 4} textAnchor="middle" fontSize={12} fontWeight={600} fill="#0f172a">
                {p.name.length > 24 ? p.name.slice(0, 22) + "…" : p.name}
              </text>
              <text x={partX + partW / 2} y={y + 14} textAnchor="middle" fontSize={10} fill="#64748b">
                {p.role} · {p.pins.join(", ") || "no pin"}
              </text>
            </g>
          );
        })}

        {/* legend */}
        {[
          { c: NET.vcc, t: "5V" },
          { c: NET.gnd, t: "GND" },
          { c: NET.analog, t: "Analog" },
          { c: NET.digital, t: "Digital" },
          { c: NET.pwm, t: "PWM" },
        ].map((it, i) => (
          <g key={it.t} transform={`translate(${40 + i * 90}, ${H - 14})`}>
            <rect x={0} y={-8} width={18} height={4} rx={2} fill={it.c} />
            <text x={24} y={-4} fontSize={10} fill="#475569">{it.t}</text>
          </g>
        ))}
      </svg>
      {graph.resistors.length > 0 && (
        <p className="mt-2 text-xs text-slate-500">
          Includes {graph.resistors.length} resistor(s):{" "}
          {graph.resistors.map((r) => `${r.ohms} Ω (${r.mode})`).join(", ")}.
        </p>
      )}
    </div>
  );
}
