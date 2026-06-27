import type { Blueprint } from "@/lib/types";

/**
 * VERIFIED BLUEPRINT — Mini Smart Alarm.
 * Verified hardware facts; do not alter wiring, pins, code, or safety.
 */
export const miniSmartAlarm: Blueprint = {
  id: "mini-smart-alarm-v1",
  title: "Mini Smart Alarm",
  tagline: "Press the button — light and sound respond instantly.",
  shortDescription:
    "Build a button-triggered alarm that flashes an LED and sounds a buzzer — teaching digital inputs, pull-up resistors, outputs, and simple programming logic.",
  topic: "alarm-logic",
  topicKeywords: [
    "alarm",
    "button",
    "buzzer",
    "security",
    "sound",
    "trigger",
    "switch",
    "doorbell",
    "warning",
    "simple",
  ],
  gradeMin: 5,
  gradeMax: 9,
  skillLevel: "beginner",
  estimatedMinutes: 40,
  estimatedCostQar: 49,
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
      name: "Push button (tactile switch)",
      quantity: "1",
      estimatedCostQar: 1,
      required: true,
      category: "electronics",
      substitutes: ["Tilt switch", "Reed switch"],
    },
    {
      name: "Piezo buzzer (active)",
      quantity: "1",
      estimatedCostQar: 3,
      required: true,
      category: "electronics",
      substitutes: ["Passive buzzer"],
    },
    {
      name: "White or red LED (5mm)",
      quantity: "1",
      estimatedCostQar: 1,
      required: true,
      category: "electronics",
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
  ],
  requiredMaterials: ["arduino", "button", "led", "220 ohm resistor"],
  noSolderingCompatible: true,
  safety: {
    voltageLevel: "low",
    requiresSoldering: false,
    supervisionRecommended: false,
    hazards: ["The buzzer can be loud — keep it away from ears."],
    notes: [
      "Low-voltage USB or 9V battery only.",
      "No soldering, mains power, heat, or sharp tools.",
    ],
  },
  learningOutcomes: [
    "Explain a digital input (button) versus an analog input.",
    "Describe what the internal pull-up resistor does.",
    "Drive two outputs (LED and buzzer) from one condition.",
    "Write and trace simple if/else trigger logic.",
  ],
  wiring: {
    summary:
      "A push button on D2 uses the Arduino's internal pull-up resistor (no external resistor for the button). When pressed, the program flashes an LED on D9 (via a 220 Ω resistor) and sounds a buzzer on D8.",
    diagramId: "mini-smart-alarm",
    pinMap: [
      {
        pin: "D2",
        connectedTo: "Push button leg A (other leg to GND)",
        mode: "INPUT_PULLUP",
      },
      {
        pin: "D9",
        connectedTo: "220 Ω resistor → LED anode (long leg)",
        mode: "OUTPUT",
      },
      {
        pin: "D8",
        connectedTo: "Buzzer (+) terminal",
        mode: "OUTPUT",
      },
      {
        pin: "GND",
        connectedTo: "Button leg B, LED cathode, buzzer (−)",
        mode: "ground",
      },
    ],
    connections: [
      { from: "Button leg A", to: "Arduino D2" },
      {
        from: "Button leg B",
        to: "Arduino GND",
        note: "INPUT_PULLUP means the button reads LOW only when pressed.",
      },
      { from: "Arduino D9", to: "220 Ω resistor" },
      { from: "220 Ω resistor", to: "LED anode (long leg)" },
      { from: "LED cathode (short leg)", to: "Arduino GND" },
      { from: "Buzzer (+)", to: "Arduino D8" },
      { from: "Buzzer (−)", to: "Arduino GND" },
    ],
    commonMistakes: [
      "Wiring the button across the breadboard gap incorrectly (its legs are paired).",
      "Expecting HIGH when pressed — with INPUT_PULLUP a press reads LOW.",
      "LED inserted backwards or missing its 220 Ω resistor.",
      "Buzzer polarity reversed (an active buzzer has + and −).",
    ],
  },
  code: {
    filename: "mini_smart_alarm.ino",
    language: "cpp",
    uploadWarning:
      "Confirm Board = Arduino Uno and the correct Port in Tools before uploading.",
    source: `// Mini Smart Alarm
// When the button is pressed, flash an LED and sound a buzzer.

const int BUTTON_PIN = 2;  // push button (uses internal pull-up)
const int LED_PIN = 9;     // alarm LED (through a 220 ohm resistor)
const int BUZZER_PIN = 8;  // piezo buzzer

void setup() {
  pinMode(BUTTON_PIN, INPUT_PULLUP); // built-in resistor, reads HIGH when idle
  pinMode(LED_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);
}

void loop() {
  int pressed = digitalRead(BUTTON_PIN); // LOW = pressed, HIGH = released

  if (pressed == LOW) {
    digitalWrite(LED_PIN, HIGH);   // alarm on
    digitalWrite(BUZZER_PIN, HIGH);
  } else {
    digitalWrite(LED_PIN, LOW);    // alarm off
    digitalWrite(BUZZER_PIN, LOW);
  }
}
`,
    lineExplanations: [
      {
        lines: "4-6",
        explanation:
          "Name the three pins: one input (button) and two outputs (LED and buzzer).",
      },
      {
        lines: "9",
        explanation:
          "INPUT_PULLUP switches on a resistor inside the Arduino, so the button needs no external resistor. The pin reads HIGH when idle and LOW when pressed.",
      },
      {
        lines: "15-22",
        explanation:
          "The trigger logic: IF the button is pressed (LOW), turn both outputs on; otherwise turn them off. One condition drives two outputs.",
      },
    ],
  },
  steps: [
    {
      index: 1,
      title: "Gather and identify parts",
      instruction:
        "Lay out the Arduino, breadboard, push button, buzzer, LED, 220 Ω resistor, and jumper wires. Note the LED's legs and the buzzer's + and −.",
      why: "The button and buzzer both have orientation rules worth checking first.",
      estimatedMinutes: 5,
    },
    {
      index: 2,
      title: "Set up the ground rail",
      instruction:
        "Connect an Arduino GND pin to the breadboard (−) rail. The button, LED, and buzzer all share this ground.",
      why: "A shared ground keeps the three components' wiring simple.",
      estimatedMinutes: 4,
    },
    {
      index: 3,
      title: "Wire the push button",
      instruction:
        "Place the button across the breadboard gap. Connect one leg to D2 and the diagonal leg to the GND rail.",
      why: "With INPUT_PULLUP, pressing the button connects D2 to GND, which the code reads as LOW.",
      estimatedMinutes: 8,
    },
    {
      index: 4,
      title: "Wire the LED",
      instruction:
        "Connect D9 → 220 Ω resistor → LED long leg (anode); LED short leg (cathode) → GND rail.",
      why: "The resistor protects the LED and correct polarity makes it light.",
      estimatedMinutes: 7,
      safetyNote: "Keep the 220 Ω resistor in series with the LED.",
    },
    {
      index: 5,
      title: "Wire the buzzer",
      instruction:
        "Connect the buzzer (+) to D8 and (−) to the GND rail.",
      why: "An active buzzer sounds whenever its + pin is driven HIGH.",
      estimatedMinutes: 4,
      safetyNote: "The buzzer can be loud — keep it away from ears during tests.",
    },
    {
      index: 6,
      title: "Upload the program",
      instruction:
        "Connect USB, select Board = Arduino Uno and the correct Port, then upload the Mini Smart Alarm code.",
      why: "The program reads the button and drives both outputs.",
      estimatedMinutes: 7,
      safetyNote: "Confirm board and port before uploading.",
    },
    {
      index: 7,
      title: "Test the alarm",
      instruction:
        "Press the button — the LED should light and the buzzer should sound. Release — both should stop.",
      why: "Testing pressed and released states proves the trigger logic works.",
      estimatedMinutes: 5,
    },
  ],
  commonMistakes: [
    "Button legs misaligned across the breadboard gap.",
    "Expecting HIGH when pressed (INPUT_PULLUP makes a press read LOW).",
    "LED backwards or missing its resistor.",
    "Buzzer + and − reversed.",
  ],
  quiz: [
    {
      id: "q1",
      question: "What kind of input is the push button in this project?",
      options: [
        "Analog input (a range of values)",
        "Digital input (on/off)",
        "An output",
        "A power source",
      ],
      correctIndex: 1,
      explanation:
        "A button is a digital input — it is either pressed (on) or not (off).",
    },
    {
      id: "q2",
      question: "What does INPUT_PULLUP do?",
      options: [
        "Adds an external resistor",
        "Turns on a resistor inside the Arduino so the pin reads HIGH when idle",
        "Makes the LED brighter",
        "Powers the buzzer",
      ],
      correctIndex: 1,
      explanation:
        "INPUT_PULLUP enables a built-in resistor; the pin idles HIGH and reads LOW when the button connects it to GND.",
    },
    {
      id: "q3",
      question:
        "With INPUT_PULLUP, what value does digitalRead give when the button is pressed?",
      options: ["HIGH", "LOW", "A number from 0–1023", "Nothing"],
      correctIndex: 1,
      explanation:
        "Pressing connects the pin to GND, so it reads LOW.",
    },
    {
      id: "q4",
      question:
        "In the loop, one condition controls how many outputs?",
      options: ["Zero", "One", "Two (the LED and the buzzer)", "Three"],
      correctIndex: 2,
      explanation:
        "A single if/else drives both the LED and the buzzer together.",
    },
  ],
  teacherMeta: {
    subjectAreas: ["Electronics", "Computing"],
    standards: [
      "Digital inputs",
      "Pull-up resistors",
      "Multiple outputs",
      "Selection / if-else logic",
    ],
    assessmentFocus: [
      "Digital input",
      "Pull-up resistor",
      "Outputs",
      "Trigger logic",
    ],
    suggestedNextProjectId: "smart-water-saver-v1",
  },
};
