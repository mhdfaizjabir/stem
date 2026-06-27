import type { Blueprint } from "@/lib/types";

/**
 * VERIFIED BLUEPRINT — Smart Streetlight.
 * Verified hardware facts; do not alter wiring, pins, code, or safety.
 */
export const smartStreetlight: Blueprint = {
  id: "smart-streetlight-v1",
  title: "Smart Streetlight",
  tagline: "A light that switches itself on when it gets dark.",
  shortDescription:
    "Use a light-dependent resistor (LDR) to detect darkness and automatically switch on an LED — teaching light sensing, voltage dividers, and energy-saving automation.",
  topic: "energy-automation",
  topicKeywords: [
    "streetlight",
    "street light",
    "light sensor",
    "ldr",
    "photoresistor",
    "automatic light",
    "energy saving",
    "dark",
    "night",
    "automation",
  ],
  gradeMin: 7,
  gradeMax: 11,
  skillLevel: "beginner",
  estimatedMinutes: 50,
  estimatedCostQar: 54,
  materials: [
    {
      name: "Arduino Uno board",
      quantity: "1",
      estimatedCostQar: 35,
      required: true,
      category: "electronics",
      substitutes: ["Arduino-compatible Uno clone"],
    },
    {
      name: "LDR (photoresistor)",
      quantity: "1",
      estimatedCostQar: 2,
      required: true,
      category: "electronics",
    },
    {
      name: "10k ohm resistor",
      quantity: "1",
      estimatedCostQar: 1,
      required: true,
      category: "electronics",
      note: "Forms a voltage divider with the LDR.",
    },
    {
      name: "White LED (5mm)",
      quantity: "1",
      estimatedCostQar: 1,
      required: true,
      category: "electronics",
      substitutes: ["Yellow LED (5mm)"],
    },
    {
      name: "220 ohm resistor",
      quantity: "1",
      estimatedCostQar: 1,
      required: true,
      category: "electronics",
      substitutes: ["330 ohm resistor"],
    },
    {
      name: "Mini breadboard",
      quantity: "1",
      estimatedCostQar: 6,
      required: true,
      category: "structure",
    },
    {
      name: "Jumper wires (male-to-male)",
      quantity: "1 set",
      estimatedCostQar: 4,
      required: true,
      category: "electronics",
    },
    {
      name: "USB cable or 9V battery + clip",
      quantity: "1",
      estimatedCostQar: 4,
      required: true,
      category: "power",
    },
    {
      name: "Cardboard streetlight model",
      quantity: "1",
      estimatedCostQar: 0,
      required: false,
      category: "structure",
    },
  ],
  requiredMaterials: ["arduino", "ldr", "led", "220 ohm resistor", "10k"],
  noSolderingCompatible: true,
  safety: {
    voltageLevel: "low",
    requiresSoldering: false,
    supervisionRecommended: true,
    hazards: ["Handle the thin LDR legs gently so they do not snap."],
    notes: [
      "Low-voltage USB or 9V battery only.",
      "No soldering, mains power, heat, or sharp tools.",
    ],
  },
  learningOutcomes: [
    "Explain how an LDR changes resistance with light.",
    "Describe how a voltage divider turns resistance into a readable voltage.",
    "Use a threshold to make an automated on/off decision.",
    "Connect automation to saving energy.",
  ],
  wiring: {
    summary:
      "The LDR and a 10 kΩ resistor form a voltage divider feeding A0. When it gets dark, the reading crosses a threshold and the Arduino turns the LED (on D9 via a 220 Ω resistor) on.",
    diagramId: "smart-streetlight",
    pinMap: [
      { pin: "5V", connectedTo: "LDR top leg", mode: "power" },
      {
        pin: "A0",
        connectedTo: "Junction of LDR and 10 kΩ resistor",
        mode: "INPUT (analog)",
      },
      {
        pin: "GND",
        connectedTo: "10 kΩ resistor and LED cathode (short leg)",
        mode: "ground",
      },
      {
        pin: "D9",
        connectedTo: "220 Ω resistor → LED anode (long leg)",
        mode: "OUTPUT",
      },
    ],
    connections: [
      { from: "LDR leg 1", to: "Arduino 5V" },
      {
        from: "LDR leg 2",
        to: "Arduino A0 and 10 kΩ resistor",
        note: "This junction is the voltage divider output.",
      },
      { from: "10 kΩ resistor other leg", to: "Arduino GND" },
      { from: "Arduino D9", to: "220 Ω resistor" },
      { from: "220 Ω resistor", to: "LED anode (long leg)" },
      { from: "LED cathode (short leg)", to: "Arduino GND" },
    ],
    commonMistakes: [
      "Leaving out the 10 kΩ resistor — A0 then 'floats' and readings are random.",
      "Reading A0 as digital instead of analog.",
      "LED inserted backwards.",
      "Threshold not calibrated for the room's brightness.",
    ],
  },
  code: {
    filename: "smart_streetlight.ino",
    language: "cpp",
    uploadWarning:
      "Confirm Board = Arduino Uno and the correct Port in Tools before uploading.",
    source: `// Smart Streetlight
// Turns an LED on automatically when the room gets dark.

const int LDR_PIN = A0;        // light sensor (voltage divider output)
const int LED_PIN = 9;         // streetlight LED (through a 220 ohm resistor)
const int DARK_THRESHOLD = 400; // lower light reading = darker (calibrate below)

void setup() {
  pinMode(LED_PIN, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int light = analogRead(LDR_PIN);  // 0 (dark) .. 1023 (bright)
  Serial.print("Light: ");
  Serial.println(light);

  if (light < DARK_THRESHOLD) {
    digitalWrite(LED_PIN, HIGH);    // it is dark -> streetlight ON
  } else {
    digitalWrite(LED_PIN, LOW);     // it is bright -> streetlight OFF
  }

  delay(300);
}
`,
    lineExplanations: [
      {
        lines: "4-6",
        explanation:
          "Name the pins and set DARK_THRESHOLD. Calibrate it by covering the LDR (dark) and shining light on it (bright) while watching the Serial Monitor.",
      },
      {
        lines: "13-16",
        explanation:
          "analogRead() turns the light level into a number. Bright light lowers the LDR's resistance, which changes the voltage at A0.",
      },
      {
        lines: "18-22",
        explanation:
          "The decision: IF the reading is below the threshold (dark), turn the streetlight on; otherwise keep it off — saving energy during daylight.",
      },
    ],
  },
  steps: [
    {
      index: 1,
      title: "Gather and identify parts",
      instruction:
        "Lay out the Arduino, breadboard, LDR, 10 kΩ resistor, LED, 220 Ω resistor, and jumper wires. Note the LED's long and short legs.",
      why: "Two resistors are used for different jobs — knowing which is which avoids confusion.",
      estimatedMinutes: 5,
    },
    {
      index: 2,
      title: "Set up power rails",
      instruction:
        "Connect Arduino 5V to the breadboard (+) rail and GND to the (−) rail.",
      why: "A shared power/ground keeps the divider and LED wiring neat.",
      estimatedMinutes: 5,
    },
    {
      index: 3,
      title: "Build the light-sensing voltage divider",
      instruction:
        "Put the LDR and 10 kΩ resistor in series: LDR top to 5V, the LDR–resistor junction to A0, and the resistor's other end to GND.",
      why: "The divider converts the LDR's changing resistance into a voltage the Arduino can read on A0.",
      estimatedMinutes: 10,
    },
    {
      index: 4,
      title: "Wire the streetlight LED",
      instruction:
        "Connect D9 → 220 Ω resistor → LED long leg (anode); LED short leg (cathode) → GND.",
      why: "The resistor protects the LED and the polarity must be correct to light up.",
      estimatedMinutes: 8,
      safetyNote: "Keep the 220 Ω resistor in series with the LED.",
    },
    {
      index: 5,
      title: "Upload the program",
      instruction:
        "Connect USB, select Board = Arduino Uno and the correct Port, then upload the Smart Streetlight code.",
      why: "The program reads the light level and decides when to switch the LED on.",
      estimatedMinutes: 7,
      safetyNote: "Confirm board and port before uploading.",
    },
    {
      index: 6,
      title: "Calibrate for your room",
      instruction:
        "Open Serial Monitor. Cover the LDR and note the dark reading; shine light and note the bright reading. Set DARK_THRESHOLD in between.",
      why: "Rooms differ in brightness, so calibration makes the automation reliable.",
      estimatedMinutes: 8,
    },
    {
      index: 7,
      title: "Test and mount",
      instruction:
        "Cover the LDR — the LED should turn on. Uncover it — it should turn off. Mount on a cardboard streetlight model.",
      why: "Testing both light conditions confirms the automation loop works.",
      estimatedMinutes: 5,
    },
  ],
  commonMistakes: [
    "10 kΩ resistor missing — A0 floats and gives random values.",
    "LED inserted backwards.",
    "Threshold not calibrated for the room.",
    "LDR legs touching, causing a short.",
  ],
  quiz: [
    {
      id: "q1",
      question: "What happens to an LDR's resistance when more light hits it?",
      options: [
        "It increases",
        "It decreases",
        "It stays the same",
        "It becomes infinite",
      ],
      correctIndex: 1,
      explanation:
        "An LDR's resistance falls as light increases — that change is what we measure.",
    },
    {
      id: "q2",
      question: "Why is the 10 kΩ resistor needed with the LDR?",
      options: [
        "To protect the LED",
        "To form a voltage divider so A0 reads a usable voltage",
        "To power the Arduino",
        "To store light",
      ],
      correctIndex: 1,
      explanation:
        "The LDR and 10 kΩ resistor form a voltage divider; without it, A0 would float.",
    },
    {
      id: "q3",
      question:
        "The code turns the LED on when light < DARK_THRESHOLD. When is that?",
      options: [
        "When it is bright",
        "When it is dark",
        "Always",
        "Never",
      ],
      correctIndex: 1,
      explanation:
        "A low light reading means darkness, so the streetlight switches on.",
    },
    {
      id: "q4",
      question: "How does an automatic streetlight save energy?",
      options: [
        "It uses a bigger battery",
        "It only lights up when needed (at night), not during the day",
        "It charges itself",
        "It never turns off",
      ],
      correctIndex: 1,
      explanation:
        "Automation avoids wasting power by lighting only when it is actually dark.",
    },
  ],
  teacherMeta: {
    subjectAreas: ["Physics / Electronics", "Computing", "Energy"],
    standards: [
      "Light-dependent resistors",
      "Voltage dividers",
      "Thresholds and selection",
      "Energy efficiency",
    ],
    assessmentFocus: [
      "Light sensing",
      "Voltage divider",
      "Threshold logic",
      "Energy saving",
    ],
    suggestedNextProjectId: "mini-smart-alarm-v1",
  },
};
