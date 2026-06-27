import type { Blueprint } from "@/lib/types";

/**
 * VERIFIED BLUEPRINT — Smart Water Saver (flagship).
 *
 * All wiring, pin mappings, code, materials and safety facts below are verified
 * and must NOT be altered by any model. Fanar may adapt surrounding prose only.
 */
export const smartWaterSaver: Blueprint = {
  id: "smart-water-saver-v1",
  title: "Smart Water Saver",
  tagline: "A plant that tells you when it is thirsty.",
  shortDescription:
    "Build a soil-moisture monitor that lights an LED when a plant's soil is too dry — teaching sensors, inputs/outputs, conditional logic, and water conservation.",
  topic: "water-conservation",
  topicKeywords: [
    "water",
    "saving water",
    "water conservation",
    "soil",
    "moisture",
    "irrigation",
    "plant",
    "drought",
    "sustainability",
    "garden",
  ],
  gradeMin: 6,
  gradeMax: 10,
  skillLevel: "beginner",
  estimatedMinutes: 45,
  estimatedCostQar: 56,
  materials: [
    {
      name: "Arduino Uno board",
      quantity: "1",
      estimatedCostQar: 35,
      required: true,
      category: "electronics",
      substitutes: ["Arduino-compatible Uno clone", "Elegoo Uno R3"],
    },
    {
      name: "Soil moisture sensor module",
      quantity: "1",
      estimatedCostQar: 8,
      required: true,
      category: "electronics",
      substitutes: ["Push button (simulates dry soil for the demo)"],
      note: "Capacitive or resistive analog soil sensor with an analog (A0) output.",
    },
    {
      name: "White LED (5mm)",
      quantity: "1",
      estimatedCostQar: 1,
      required: true,
      category: "electronics",
      substitutes: ["Red LED (5mm)", "Any 5mm LED"],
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
      substitutes: ["Half-size breadboard"],
    },
    {
      name: "Jumper wires (male-to-male)",
      quantity: "1 set",
      estimatedCostQar: 4,
      required: true,
      category: "electronics",
    },
    {
      name: "USB cable (A to B) or 9V battery + clip",
      quantity: "1",
      estimatedCostQar: 4,
      required: true,
      category: "power",
      note: "USB to a laptop is simplest and safest for the classroom.",
    },
    {
      name: "Cardboard or a small plant / cup of soil",
      quantity: "1",
      estimatedCostQar: 0,
      required: false,
      category: "structure",
    },
  ],
  requiredMaterials: ["arduino", "soil moisture", "led", "220 ohm resistor"],
  noSolderingCompatible: true,
  safety: {
    voltageLevel: "low",
    requiresSoldering: false,
    supervisionRecommended: true,
    hazards: [
      "Keep water away from the Arduino board and USB connector.",
      "Only the sensor probe touches soil/water — never the electronics.",
    ],
    notes: [
      "Runs on 5V USB or a 9V battery — low voltage and beginner-safe.",
      "No soldering, no mains electricity, no heat, no sharp tools required.",
    ],
  },
  learningOutcomes: [
    "Explain what a sensor does and how it turns a physical quantity into a number.",
    "Distinguish an input (soil sensor) from an output (LED).",
    "Read and reason about a conditional (if/else) that drives a decision.",
    "Connect engineering to real-world water conservation.",
  ],
  wiring: {
    summary:
      "The soil sensor feeds an analog reading into A0. When the reading shows dry soil, the Arduino turns on an LED wired to pin D9 through a 220 Ω resistor.",
    diagramId: "smart-water-saver",
    pinMap: [
      { pin: "5V", connectedTo: "Soil sensor VCC", mode: "power" },
      {
        pin: "GND",
        connectedTo: "Soil sensor GND and LED cathode (short leg)",
        mode: "ground",
      },
      {
        pin: "A0",
        connectedTo: "Soil sensor analog output (AO)",
        mode: "INPUT (analog)",
      },
      {
        pin: "D9",
        connectedTo: "220 Ω resistor → LED anode (long leg)",
        mode: "OUTPUT",
      },
    ],
    connections: [
      { from: "Soil sensor VCC", to: "Arduino 5V" },
      { from: "Soil sensor GND", to: "Arduino GND" },
      { from: "Soil sensor AO (analog out)", to: "Arduino A0" },
      {
        from: "Arduino D9",
        to: "220 Ω resistor",
        note: "The resistor limits current so the LED is not damaged.",
      },
      { from: "220 Ω resistor", to: "LED anode (long leg)" },
      { from: "LED cathode (short leg)", to: "Arduino GND" },
    ],
    commonMistakes: [
      "LED inserted backwards — the long leg (anode) must go to the resistor/D9 side.",
      "Forgetting the 220 Ω resistor, which can damage the LED.",
      "Swapping the sensor's VCC and GND pins.",
      "Using a digital pin instead of A0 for the analog sensor output.",
    ],
  },
  code: {
    filename: "smart_water_saver.ino",
    language: "cpp",
    uploadWarning:
      "Before uploading, confirm the correct board (Arduino Uno) and serial port are selected in the Arduino IDE (Tools → Board / Port).",
    source: `// Smart Water Saver
// Reads soil moisture and lights an LED when the soil is too dry.

const int SOIL_PIN = A0;        // soil moisture sensor analog output
const int LED_PIN = 9;          // indicator LED (through a 220 ohm resistor)
const int DRY_THRESHOLD = 600;  // higher reading = drier soil (calibrate below)

void setup() {
  pinMode(LED_PIN, OUTPUT);     // the LED pin sends signals OUT
  Serial.begin(9600);           // open a link to see sensor numbers
}

void loop() {
  int moisture = analogRead(SOIL_PIN);  // read a value from 0 (wet) to 1023 (dry)
  Serial.print("Moisture: ");
  Serial.println(moisture);

  if (moisture > DRY_THRESHOLD) {
    digitalWrite(LED_PIN, HIGH);  // soil is dry -> turn LED on, plant needs water
  } else {
    digitalWrite(LED_PIN, LOW);   // soil is moist -> turn LED off
  }

  delay(500);                     // wait half a second, then check again
}
`,
    lineExplanations: [
      {
        lines: "4-6",
        explanation:
          "We give friendly names to the pins and set a threshold number. Calibrate DRY_THRESHOLD by watching the Serial Monitor: note the value for dry soil and the value for wet soil, then pick a number in between.",
      },
      {
        lines: "8-11",
        explanation:
          "setup() runs once. We tell the board pin 9 is an OUTPUT (it controls the LED) and start the Serial link so we can see the sensor numbers on screen.",
      },
      {
        lines: "13-16",
        explanation:
          "analogRead() asks the sensor for a number. Dry soil and wet soil give different numbers — this is the 'sense' part of the project.",
      },
      {
        lines: "18-22",
        explanation:
          "This is the decision (conditional logic): IF the soil is drier than our threshold, turn the LED on; otherwise keep it off.",
      },
      {
        lines: "24",
        explanation:
          "delay(500) pauses for half a second so the readings are steady and easy to read.",
      },
    ],
  },
  steps: [
    {
      index: 1,
      title: "Gather and check your parts",
      instruction:
        "Lay out the Arduino Uno, breadboard, soil moisture sensor, LED, 220 Ω resistor, and jumper wires. Identify the LED's long leg (anode) and short leg (cathode).",
      why: "Knowing each part before wiring prevents the most common mistakes later.",
      estimatedMinutes: 5,
    },
    {
      index: 2,
      title: "Set up power rails on the breadboard",
      instruction:
        "Connect a jumper from the Arduino 5V pin to the breadboard's red (+) rail, and from a GND pin to the blue (−) rail.",
      why: "Shared power and ground rails make the rest of the wiring simple and tidy.",
      estimatedMinutes: 6,
    },
    {
      index: 3,
      title: "Wire the indicator LED",
      instruction:
        "Place the LED on the breadboard. Connect Arduino D9 to the 220 Ω resistor, the resistor to the LED's long leg (anode), and the LED's short leg (cathode) to the GND rail.",
      why: "The resistor protects the LED; the long leg must face the signal side or the LED will not light.",
      estimatedMinutes: 8,
      safetyNote: "Always include the resistor — without it the LED can burn out.",
    },
    {
      index: 4,
      title: "Connect the soil moisture sensor",
      instruction:
        "Wire the sensor VCC to 5V, GND to GND, and the analog output (AO) to Arduino A0.",
      why: "VCC/GND power the sensor; A0 carries the moisture reading the program will use.",
      estimatedMinutes: 8,
    },
    {
      index: 5,
      title: "Upload the program",
      instruction:
        "Connect the Arduino by USB. In the Arduino IDE select Board = Arduino Uno and the correct Port, then upload the Smart Water Saver code.",
      why: "The code is the 'brain' that reads the sensor and decides when to light the LED.",
      estimatedMinutes: 7,
      safetyNote:
        "Confirm the board and port before uploading to avoid upload errors.",
    },
    {
      index: 6,
      title: "Calibrate the dry threshold",
      instruction:
        "Open the Serial Monitor (9600 baud). Note the reading in dry air and again in moist soil, then set DRY_THRESHOLD to a value between them.",
      why: "Every sensor and soil is a little different, so calibration makes the alert accurate.",
      estimatedMinutes: 7,
    },
    {
      index: 7,
      title: "Test and finish",
      instruction:
        "Place the probe in dry soil — the LED should turn on. Add water — it should turn off. Mount everything on cardboard or beside your plant.",
      why: "Testing both states proves the full sense → decide → act loop works.",
      estimatedMinutes: 4,
    },
  ],
  commonMistakes: [
    "LED is in backwards (swap the long and short legs).",
    "Missing or wrong resistor placement.",
    "Sensor output wired to a digital pin instead of A0.",
    "Threshold never calibrated, so the LED is always on or always off.",
  ],
  quiz: [
    {
      id: "q1",
      question: "What is the main job of the soil moisture sensor?",
      options: [
        "To power the Arduino",
        "To turn a physical condition (moisture) into a number the Arduino can read",
        "To light up the LED directly",
        "To store the program",
      ],
      correctIndex: 1,
      explanation:
        "A sensor converts a real-world quantity (how wet the soil is) into an electrical signal/number the microcontroller can use.",
    },
    {
      id: "q2",
      question: "In this project, which part is an OUTPUT?",
      options: ["The soil sensor", "The A0 pin", "The LED", "The breadboard"],
      correctIndex: 2,
      explanation:
        "The LED is an output — the Arduino controls it. The soil sensor is the input.",
    },
    {
      id: "q3",
      question: "Why do we use a 220 Ω resistor with the LED?",
      options: [
        "To make the LED brighter",
        "To limit the current so the LED is not damaged",
        "To measure the soil",
        "To store electricity",
      ],
      correctIndex: 1,
      explanation:
        "Resistors limit current. Without one, too much current can flow and burn out the LED.",
    },
    {
      id: "q4",
      question:
        "The code says: if (moisture > DRY_THRESHOLD) turn the LED on. What does this represent?",
      options: [
        "A loop that repeats forever",
        "A conditional decision based on the sensor reading",
        "A way to power the sensor",
        "A calibration step",
      ],
      correctIndex: 1,
      explanation:
        "This is conditional logic: the LED turns on only when the condition (dry soil) is true.",
    },
    {
      id: "q5",
      question: "How does this project help save water?",
      options: [
        "It waters the plant automatically with no limit",
        "It signals exactly when a plant needs water, so we avoid over-watering",
        "It cleans dirty water",
        "It stores rainwater",
      ],
      correctIndex: 1,
      explanation:
        "By alerting only when soil is dry, it prevents wasteful over-watering — a real conservation strategy.",
    },
  ],
  teacherMeta: {
    subjectAreas: ["Physics / Electronics", "Computing", "Sustainability"],
    standards: [
      "Sensors and transducers",
      "Inputs and outputs",
      "Conditional logic / selection",
      "Environmental stewardship",
    ],
    assessmentFocus: [
      "Sensor concept",
      "Input vs output",
      "Conditional logic",
      "Real-world application",
    ],
    suggestedNextProjectId: "smart-streetlight-v1",
  },
};
