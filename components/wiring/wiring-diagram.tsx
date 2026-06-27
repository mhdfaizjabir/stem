import type { WiringDef } from "@/lib/types";

/**
 * Verified, static SVG wiring diagrams. These are hand-authored to match the
 * verified blueprint pin maps exactly — wiring is NEVER generated dynamically.
 */

const COLORS = {
  vcc: "#ef4444", // 5V — red
  gnd: "#334155", // GND — dark slate
  analog: "#10b981", // analog signal — emerald
  digital: "#3b82f6", // digital signal — blue
};

function Board({ label }: { label: string }) {
  return (
    <g>
      <rect x={40} y={120} width={170} height={210} rx={14} fill="#0f172a" />
      <rect
        x={40}
        y={120}
        width={170}
        height={210}
        rx={14}
        fill="none"
        stroke="#1e293b"
        strokeWidth={2}
      />
      <text
        x={125}
        y={150}
        textAnchor="middle"
        fontSize={15}
        fontWeight={600}
        fill="#e2e8f0"
      >
        {label}
      </text>
      <circle cx={70} cy={180} r={5} fill="#475569" />
      <circle cx={70} cy={300} r={5} fill="#475569" />
    </g>
  );
}

function Pin({
  y,
  label,
  color,
}: {
  y: number;
  label: string;
  color: string;
}) {
  return (
    <g>
      <circle cx={210} cy={y} r={6} fill={color} />
      <text x={196} y={y + 4} textAnchor="end" fontSize={12} fill="#cbd5e1">
        {label}
      </text>
    </g>
  );
}

function Wire({ d, color }: { d: string; color: string }) {
  return <path d={d} fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" />;
}

function Resistor({
  x,
  y,
  label,
}: {
  x: number;
  y: number;
  label?: string;
}) {
  const w = 48;
  const s = w / 6;
  const pts = [
    [x, y],
    [x + s * 0.5, y - 9],
    [x + s * 1.5, y + 9],
    [x + s * 2.5, y - 9],
    [x + s * 3.5, y + 9],
    [x + s * 4.5, y - 9],
    [x + s * 5.5, y],
    [x + w, y],
  ]
    .map((p) => p.join(","))
    .join(" ");
  return (
    <g>
      <polyline points={pts} fill="none" stroke="#1e293b" strokeWidth={2.5} />
      {label && (
        <text x={x + w / 2} y={y - 16} textAnchor="middle" fontSize={11} fill="#475569">
          {label}
        </text>
      )}
    </g>
  );
}

function ComponentBox({
  x,
  y,
  w,
  h,
  label,
  sub,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  sub?: string;
}) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={10} fill="#fff" stroke="#cbd5e1" strokeWidth={2} />
      <text x={x + w / 2} y={y + 24} textAnchor="middle" fontSize={13} fontWeight={600} fill="#0f172a">
        {label}
      </text>
      {sub && (
        <text x={x + w / 2} y={y + 42} textAnchor="middle" fontSize={11} fill="#64748b">
          {sub}
        </text>
      )}
    </g>
  );
}

function Led({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={16} fill="#fef9c3" stroke="#eab308" strokeWidth={2} />
      <text x={x} y={y + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill="#a16207">
        LED
      </text>
      <text x={x - 22} y={y - 18} fontSize={11} fill="#ef4444">
        + (long)
      </text>
      <text x={x + 2} y={y + 34} fontSize={11} fill="#334155">
        − (short)
      </text>
    </g>
  );
}

function Legend() {
  const items = [
    { c: COLORS.vcc, t: "5V / VCC" },
    { c: COLORS.gnd, t: "GND" },
    { c: COLORS.analog, t: "Analog (A0)" },
    { c: COLORS.digital, t: "Digital (D-pin)" },
  ];
  return (
    <g>
      {items.map((it, i) => (
        <g key={it.t} transform={`translate(${50 + i * 165}, 400)`}>
          <rect x={0} y={-9} width={22} height={5} rx={2} fill={it.c} />
          <text x={30} y={-4} fontSize={12} fill="#475569">
            {it.t}
          </text>
        </g>
      ))}
    </g>
  );
}

function WaterSaverSVG() {
  return (
    <svg viewBox="0 0 760 430" className="h-auto w-full">
      <Board label="Arduino Uno" />
      <Pin y={170} label="5V" color={COLORS.vcc} />
      <Pin y={210} label="GND" color={COLORS.gnd} />
      <Pin y={260} label="A0" color={COLORS.analog} />
      <Pin y={300} label="D9" color={COLORS.digital} />

      <ComponentBox x={560} y={120} w={170} h={92} label="Soil Moisture" sub="VCC · GND · AO" />
      {/* sensor pin pads */}
      <circle cx={560} cy={150} r={5} fill={COLORS.vcc} />
      <circle cx={560} cy={178} r={5} fill={COLORS.gnd} />
      <circle cx={560} cy={205} r={5} fill={COLORS.analog} />

      <Resistor x={300} y={300} label="220 Ω" />
      <Led x={470} y={300} />

      {/* wires */}
      <Wire d="M210,170 C 360,150 430,150 560,150" color={COLORS.vcc} />
      <Wire d="M210,210 C 360,178 430,178 560,178" color={COLORS.gnd} />
      <Wire d="M210,260 C 380,205 440,205 560,205" color={COLORS.analog} />
      <Wire d="M210,300 L 300,300" color={COLORS.digital} />
      <Wire d="M348,300 L 454,300" color={COLORS.digital} />
      {/* LED cathode to GND rail */}
      <Wire d="M486,300 C 520,360 300,370 210,212" color={COLORS.gnd} />

      <Legend />
    </svg>
  );
}

function StreetlightSVG() {
  return (
    <svg viewBox="0 0 760 430" className="h-auto w-full">
      <Board label="Arduino Uno" />
      <Pin y={170} label="5V" color={COLORS.vcc} />
      <Pin y={210} label="A0" color={COLORS.analog} />
      <Pin y={250} label="GND" color={COLORS.gnd} />
      <Pin y={300} label="D9" color={COLORS.digital} />

      {/* voltage divider: LDR + 10k */}
      <ComponentBox x={540} y={130} w={150} h={70} label="LDR" sub="light sensor" />
      <circle cx={540} cy={150} r={5} fill={COLORS.vcc} />
      <circle cx={540} cy={185} r={5} fill={COLORS.analog} />
      <Resistor x={560} y={250} label="10 kΩ" />
      <text x={584} y={285} textAnchor="middle" fontSize={11} fill="#64748b">
        to GND
      </text>

      <Resistor x={300} y={300} label="220 Ω" />
      <Led x={470} y={300} />

      {/* wires */}
      <Wire d="M210,170 C 360,150 440,150 540,150" color={COLORS.vcc} />
      <Wire d="M210,210 C 360,185 440,185 540,185" color={COLORS.analog} />
      {/* divider junction down to 10k then GND */}
      <Wire d="M560,185 L 560,250" color={COLORS.analog} />
      <Wire d="M608,250 C 660,280 360,270 210,250" color={COLORS.gnd} />
      <Wire d="M210,300 L 300,300" color={COLORS.digital} />
      <Wire d="M348,300 L 454,300" color={COLORS.digital} />
      <Wire d="M486,300 C 520,360 300,360 210,252" color={COLORS.gnd} />

      <Legend />
    </svg>
  );
}

function AlarmSVG() {
  return (
    <svg viewBox="0 0 760 430" className="h-auto w-full">
      <Board label="Arduino Uno" />
      <Pin y={165} label="D2" color={COLORS.digital} />
      <Pin y={205} label="D8" color={COLORS.digital} />
      <Pin y={250} label="D9" color={COLORS.digital} />
      <Pin y={300} label="GND" color={COLORS.gnd} />

      <ComponentBox x={560} y={120} w={150} h={64} label="Push Button" sub="INPUT_PULLUP" />
      <circle cx={560} cy={152} r={5} fill={COLORS.digital} />
      <ComponentBox x={560} y={205} w={150} h={60} label="Buzzer" sub="+ / −" />
      <circle cx={560} cy={232} r={5} fill={COLORS.digital} />

      <Resistor x={310} y={250} label="220 Ω" />
      <Led x={470} y={250} />

      {/* wires */}
      <Wire d="M210,165 C 360,152 440,152 560,152" color={COLORS.digital} />
      <Wire d="M210,205 C 360,232 440,232 560,232" color={COLORS.digital} />
      <Wire d="M210,250 L 310,250" color={COLORS.digital} />
      <Wire d="M358,250 L 454,250" color={COLORS.digital} />
      {/* shared grounds */}
      <Wire d="M486,250 C 520,330 300,340 210,302" color={COLORS.gnd} />
      <Wire d="M560,232 C 540,360 320,360 210,302" color={COLORS.gnd} />
      <Wire d="M560,152 C 500,200 320,330 210,300" color={COLORS.gnd} />

      <Legend />
    </svg>
  );
}

export function WiringDiagram({ wiring }: { wiring: WiringDef }) {
  return (
    <div className="rounded-2xl border border-border bg-slate-50 p-4">
      {wiring.diagramId === "smart-water-saver" && <WaterSaverSVG />}
      {wiring.diagramId === "smart-streetlight" && <StreetlightSVG />}
      {wiring.diagramId === "mini-smart-alarm" && <AlarmSVG />}
    </div>
  );
}
