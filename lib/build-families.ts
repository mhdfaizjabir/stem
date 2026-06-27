import type {
  BuildFamilyId,
  CandidateBuildPlan,
  CapabilityMatch,
  CanonicalRequirements,
  DesignIntent,
  ResolvedBrief,
} from "@/lib/types";

export interface BuildFamilyDef {
  id: BuildFamilyId;
  name: string;
  canonicalIntent: BuildFamilyId;
  aliases: string[];
  inputs: string[];
  outputs: string[];
  title: string;
  behavior: string;
  trigger: string;
  learningOutcomes: string[];
  estimatedMinutes: number;
  safetyNotes: string[];
  guide: {
    title: string;
    instruction: string;
    why: string;
    safetyNote?: string;
  }[];
  quizBasis: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }[];
}

export const BUILD_FAMILIES: Record<BuildFamilyId, BuildFamilyDef> = {
  soil_moisture_monitor: {
    id: "soil_moisture_monitor",
    name: "Soil Moisture Monitor",
    canonicalIntent: "soil_moisture_monitor",
    aliases: ["water", "moisture", "soil", "plant", "irrigation", "dry"],
    inputs: ["moisture"],
    outputs: ["led"],
    title: "Soil Moisture Monitor",
    behavior: "Reads soil moisture and turns on an LED when the soil is dry.",
    trigger: "dry soil crosses the safe demo threshold",
    learningOutcomes: ["Explain what a moisture sensor reads", "Use analog input", "Connect sustainability to sensor decisions"],
    estimatedMinutes: 45,
    safetyNotes: ["Low-voltage USB/9V only.", "Keep electronics dry; only the probe touches soil."],
    guide: [
      { title: "Place the board and breadboard", instruction: "Put the Arduino and breadboard where every jumper can reach without strain.", why: "A stable layout makes pin checks easier." },
      { title: "Wire the moisture sensor", instruction: "Connect VCC to 5V, GND to GND, and AO to the assigned analog pin.", why: "The analog pin reads changing moisture values." },
      { title: "Add the LED indicator", instruction: "Connect the LED through the assigned resistor and output pin, with the short leg to GND.", why: "The resistor protects the LED and board pin." },
      { title: "Upload and test", instruction: "Upload the generated sketch and watch the LED respond to dry/wet readings.", why: "Testing links the physical sensor to conditional code." },
    ],
    quizBasis: [
      { question: "What does the moisture sensor provide to the Arduino?", options: ["A changing input value", "Mains power", "A fan blade"], correctIndex: 0, explanation: "The sensor turns moisture into an electrical value the Arduino can read." },
      { question: "Why does the LED need a resistor?", options: ["To limit current safely", "To make soil wetter", "To store code"], correctIndex: 0, explanation: "The resistor prevents too much current through the LED." },
    ],
  },
  automatic_streetlight: {
    id: "automatic_streetlight",
    name: "Automatic Streetlight",
    canonicalIntent: "automatic_streetlight",
    aliases: ["streetlight", "ldr", "photoresistor", "dark", "night", "light switches"],
    inputs: ["light"],
    outputs: ["led"],
    title: "Automatic Streetlight",
    behavior: "Reads light level and turns on an LED when the area is dark.",
    trigger: "low light crosses the darkness threshold",
    learningOutcomes: ["Build a voltage divider", "Use analog light sensing", "Explain energy-saving automation"],
    estimatedMinutes: 40,
    safetyNotes: ["Low-voltage only.", "Use the 10 kΩ divider resistor so A0 does not float."],
    guide: [
      { title: "Build the light divider", instruction: "Place the LDR and 10 kΩ resistor as a divider, with the junction going to the analog pin.", why: "The divider converts light changes into readable voltage." },
      { title: "Wire the streetlight LED", instruction: "Connect the LED through its resistor to the assigned output pin and GND.", why: "The LED represents the automated streetlight." },
      { title: "Shade and test", instruction: "Upload the code, cover the LDR, and confirm the LED turns on.", why: "The test proves the input controls the output." },
    ],
    quizBasis: [
      { question: "What happens to the LED when the LDR senses darkness?", options: ["It turns on", "It uploads code", "It becomes a battery"], correctIndex: 0, explanation: "The code turns the output on when the light reading is below the threshold." },
      { question: "Why use an LDR?", options: ["To sense light level", "To spin a motor", "To make sound"], correctIndex: 0, explanation: "An LDR changes resistance depending on light." },
    ],
  },
  mini_alarm: {
    id: "mini_alarm",
    name: "Mini Smart Alarm",
    canonicalIntent: "mini_alarm",
    aliases: ["alarm", "security", "button", "buzzer", "doorbell", "siren"],
    inputs: ["button"],
    outputs: ["buzzer", "led"],
    title: "Mini Smart Alarm",
    behavior: "Sounds a buzzer and lights an LED when the button is pressed.",
    trigger: "button press reads LOW with INPUT_PULLUP",
    learningOutcomes: ["Use digital input", "Use digital outputs", "Explain event-driven alarm logic"],
    estimatedMinutes: 35,
    safetyNotes: ["Low-voltage only.", "Keep the buzzer away from ears."],
    guide: [
      { title: "Place the button", instruction: "Put the push button across the breadboard gap and connect one side to GND.", why: "INPUT_PULLUP lets a button press become a clear LOW signal." },
      { title: "Connect buzzer and LED", instruction: "Wire the buzzer and LED to their assigned output pins, keeping the LED resistor in series.", why: "The alarm uses one sound output and one visual output." },
      { title: "Upload and trigger", instruction: "Upload the code and press the button to test the alarm.", why: "The test confirms the input event drives both outputs." },
    ],
    quizBasis: [
      { question: "With INPUT_PULLUP, what does a pressed button read?", options: ["LOW", "HIGH forever", "Analog temperature"], correctIndex: 0, explanation: "The button connects the pin to ground when pressed." },
      { question: "What are the alarm outputs?", options: ["Buzzer and LED", "Soil and water", "LDR only"], correctIndex: 0, explanation: "The alarm gives sound and light feedback." },
    ],
  },
  low_voltage_motor_fan: {
    id: "low_voltage_motor_fan",
    name: "Smart Mini Fan",
    canonicalIntent: "low_voltage_motor_fan",
    aliases: ["fan", "motor", "electric motor", "propeller", "air"],
    inputs: [],
    outputs: ["motor"],
    title: "Smart Mini Fan",
    behavior: "Runs a small low-voltage DC fan through a safe transistor or MOSFET driver.",
    trigger: "PWM output controls the motor driver",
    learningOutcomes: ["Explain why a motor needs a driver", "Use PWM output safely", "Identify shared ground and flyback diode protection"],
    estimatedMinutes: 55,
    safetyNotes: ["Adult supervision recommended for moving fan blades.", "Never connect the motor directly to an Arduino I/O pin.", "Use a driver, flyback diode, and shared ground."],
    guide: [
      { title: "Mount the mini fan safely", instruction: "Attach the small plastic fan blade to the low-voltage DC motor and keep the blade area clear.", why: "Mechanical safety matters before power is applied.", safetyNote: "Keep fingers and loose material away from the fan blade." },
      { title: "Build the motor driver stage", instruction: "Connect the Arduino PWM pin through the 1 kΩ resistor to the transistor/MOSFET control pin. Put the motor on the driver side, not directly on the Arduino pin.", why: "The driver handles motor current while the Arduino only sends a control signal.", safetyNote: "Absolute rule: never wire the motor directly to an Arduino I/O pin." },
      { title: "Add diode and shared ground", instruction: "Place the flyback diode across the motor terminals and connect all grounds together.", why: "The diode absorbs motor spikes and shared ground gives the control signal a reference." },
      { title: "Upload and start gently", instruction: "Upload the generated fan sketch and test at the default gentle PWM speed.", why: "A gentle start verifies wiring before higher-speed experiments." },
    ],
    quizBasis: [
      { question: "Why is the motor not connected directly to an Arduino I/O pin?", options: ["It needs more current than a pin can safely supply", "It needs soil", "It is an input sensor"], correctIndex: 0, explanation: "A driver safely switches the motor current." },
      { question: "What does the flyback diode protect against?", options: ["Voltage spikes from the motor", "Arabic translation errors", "Light readings"], correctIndex: 0, explanation: "Motors can kick back voltage when switched off." },
    ],
  },
  temperature_monitor: {
    id: "temperature_monitor",
    name: "Temperature Monitor",
    canonicalIntent: "temperature_monitor",
    aliases: ["temperature", "temp", "heat", "weather", "climate", "dht11"],
    inputs: ["temperature"],
    outputs: ["led"],
    title: "Temperature Monitor",
    behavior: "Reads a DHT11 temperature sensor, prints the temperature, and lights an LED above a safe threshold.",
    trigger: "temperature rises above the classroom threshold",
    learningOutcomes: ["Read digital sensor data", "Use a threshold", "Explain temperature monitoring"],
    estimatedMinutes: 40,
    safetyNotes: ["Low-voltage only.", "Install the DHT library before compiling this sketch."],
    guide: [
      { title: "Wire the DHT11", instruction: "Connect VCC to 5V, GND to GND, and DATA to the assigned digital input pin.", why: "The data pin carries the temperature reading." },
      { title: "Add the status LED", instruction: "Wire the LED through its resistor to the assigned output pin and GND.", why: "The LED gives a visible threshold alert." },
      { title: "Upload and read serial output", instruction: "Upload the sketch and open Serial Monitor at 9600 baud.", why: "The serial output shows the live temperature value." },
    ],
    quizBasis: [
      { question: "What does the DHT11 measure in this build?", options: ["Temperature", "Motor speed", "Mains voltage"], correctIndex: 0, explanation: "The DHT11 reports temperature and humidity data." },
      { question: "What does the threshold do?", options: ["Decides when the LED turns on", "Changes the board type", "Removes the sensor"], correctIndex: 0, explanation: "The code compares the reading to a threshold." },
    ],
  },
  beginner_melody_player: {
    id: "beginner_melody_player",
    name: "Beginner Melody Player",
    canonicalIntent: "beginner_melody_player",
    aliases: ["melody", "music", "song", "tone", "piezo", "buzzer"],
    inputs: [],
    outputs: ["buzzer"],
    title: "Beginner Melody Player",
    behavior: "Plays a short melody using a piezo buzzer and Arduino tone output.",
    trigger: "loop plays a known safe note sequence",
    learningOutcomes: ["Use tone frequency", "Explain output timing", "Connect code loops to sound patterns"],
    estimatedMinutes: 30,
    safetyNotes: ["Low-voltage only.", "Piezo buzzers can be loud; keep away from ears."],
    guide: [
      { title: "Place the buzzer", instruction: "Put the piezo buzzer on the breadboard with the positive leg on the assigned output pin and negative leg to GND.", why: "The buzzer converts pin pulses into sound." },
      { title: "Upload the melody", instruction: "Upload the generated melody sketch.", why: "The notes are frequency numbers played in sequence." },
      { title: "Change one note", instruction: "After the first test, change one frequency value and upload again.", why: "This shows how code controls pitch." },
    ],
    quizBasis: [
      { question: "What does tone() control?", options: ["Sound frequency", "Soil moisture", "Fan blade size"], correctIndex: 0, explanation: "tone() plays a frequency on the buzzer pin." },
      { question: "Why is this the safe music default?", options: ["It uses a low-voltage piezo buzzer", "It uses a mains amplifier", "It needs no board"], correctIndex: 0, explanation: "The piezo path is a validated beginner sound module." },
    ],
  },
};

export function familyById(id: BuildFamilyId): BuildFamilyDef {
  return BUILD_FAMILIES[id];
}

export function canonicalizeRequirements(brief: ResolvedBrief): CanonicalRequirements {
  const text = `${brief.rawRequest} ${brief.topic} ${brief.projectIntent} ${brief.learningGoals.join(" ")}`.toLowerCase();

  const musicIsAmbiguous =
    /\b(music system|speaker|amplifier|audio system|sound system)\b/.test(text) &&
    !/\b(piezo|buzzer|melody|tone)\b/.test(text);

  if (musicIsAmbiguous) {
    return {
      canonicalIntent: "ambiguous_music",
      requestedProjectName: brief.rawRequest,
      requiredInputs: [],
      requiredOutputs: ["sound"],
      desiredBehaviour: "Create a music or sound project.",
      resultState: "needs_clarification",
      clarificationQuestion:
        "Do you mean a beginner melody player using a piezo buzzer, or a speaker/amplifier project?",
      safeDefaultFamilyId: "beginner_melody_player",
      unknowns: ["music output type"],
    };
  }

  if (/\b(melody|music|song|tone|piezo)\b/.test(text)) {
    const family = BUILD_FAMILIES.beginner_melody_player;
    return {
      canonicalIntent: family.canonicalIntent,
      requestedProjectName: family.name,
      requiredInputs: family.inputs,
      requiredOutputs: family.outputs,
      desiredBehaviour: family.behavior,
      resultState: "supported_build",
      clarificationQuestion: null,
      safeDefaultFamilyId: null,
      unknowns: [
        ...(brief.grade ? [] : ["grade"]),
        ...(brief.budgetQar == null ? ["budget"] : []),
        ...(brief.materialsAvailable.length ? [] : ["inventory"]),
      ],
    };
  }

  for (const family of Object.values(BUILD_FAMILIES)) {
    if (family.aliases.some((alias) => text.includes(alias))) {
      return {
        canonicalIntent: family.canonicalIntent,
        requestedProjectName: family.name,
        requiredInputs: family.inputs,
        requiredOutputs: family.outputs,
        desiredBehaviour: family.behavior,
        resultState: "supported_build",
        clarificationQuestion: null,
        safeDefaultFamilyId: null,
        unknowns: [
          ...(brief.grade ? [] : ["grade"]),
          ...(brief.budgetQar == null ? ["budget"] : []),
          ...(brief.materialsAvailable.length ? [] : ["inventory"]),
        ],
      };
    }
  }

  const unsafeButKnown = /\b(robot|drone|rocket|laser|speaker amplifier|amplifier)\b/.test(text);
  return {
    canonicalIntent: "unsupported",
    requestedProjectName: brief.rawRequest,
    requiredInputs: [],
    requiredOutputs: [],
    desiredBehaviour: brief.projectIntent,
    resultState: unsafeButKnown ? "not_yet_verified" : "research_backed_concept",
    clarificationQuestion: null,
    safeDefaultFamilyId: null,
    unknowns: ["verified module family"],
  };
}

export function capabilityMatches(requirements: CanonicalRequirements): CapabilityMatch[] {
  return Object.values(BUILD_FAMILIES)
    .map((family) => {
      const exact = requirements.canonicalIntent === family.id;
      const safeDefault = requirements.safeDefaultFamilyId === family.id;
      return {
        familyId: family.id,
        familyName: family.name,
        score: exact ? 100 : safeDefault ? 70 : 10,
        reasons: exact
          ? [`Canonical intent ${family.id} is supported.`]
          : safeDefault
            ? ["Safe default for the ambiguous request."]
            : ["Available validated family, but not the user's current intent."],
        supported: exact || safeDefault,
      };
    })
    .sort((a, b) => b.score - a.score);
}

export function planForFamily(
  familyId: BuildFamilyId,
  brief: ResolvedBrief,
): CandidateBuildPlan {
  const family = familyById(familyId);
  const shortDuration = brief.timeMinutes < family.estimatedMinutes;
  const tier =
    brief.skillLevel === "advanced" && !shortDuration
      ? "advanced"
      : brief.skillLevel === "intermediate" && !shortDuration
        ? "standard"
        : "simple";
  const moduleIds = ["arduino-uno", "breadboard", "jumper-wires"];
  if (family.inputs.includes("moisture")) moduleIds.push("soil-moisture");
  if (family.inputs.includes("light")) moduleIds.push("ldr");
  if (family.inputs.includes("button")) moduleIds.push("push-button");
  if (family.inputs.includes("temperature")) moduleIds.push("dht11");
  if (family.outputs.includes("led")) moduleIds.push("led");
  if (family.outputs.includes("buzzer")) moduleIds.push("buzzer");
  if (family.outputs.includes("motor")) {
    moduleIds.push("dc-motor", "motor-driver", "flyback-diode", "fan-blade");
  }

  const adaptations = [
    brief.grade
      ? `Grade ${brief.grade} supplied - explanations use ${brief.skillLevel} pacing.`
      : "Grade not specified - beginner scaffolding selected.",
    brief.budgetQar == null
      ? "Budget not specified - showing estimate only."
      : `Budget ${brief.budgetQar} QAR supplied - required parts are checked against it.`,
    brief.materialsAvailable.length
      ? "Inventory supplied - matching parts are marked as already available."
      : "Inventory unknown - all required components are unconfirmed.",
    brief.noSoldering
      ? "No-soldering preference supplied - breadboard-compatible topology selected."
      : "No-soldering is off - still using a breadboard-safe validated topology.",
    brief.adultSupervisionAvailable
      ? "Adult supervision available - approved low-voltage moving/sound parts may be included."
      : "No adult supervision selected - simplest low-voltage configuration used.",
  ];

  if (shortDuration) {
    adaptations.push("Short duration constraint - optional calibration and extensions removed.");
  }
  if (tier === "advanced") {
    adaptations.push("Advanced skill selected - code comments include deeper reasoning while hardware stays within approved modules.");
  }

  return {
    familyId,
    familyName: family.name,
    tier,
    moduleIds,
    estimatedMinutes: shortDuration ? brief.timeMinutes : family.estimatedMinutes,
    adaptations,
  };
}

export function designIntentForFamily(
  familyId: BuildFamilyId,
  brief: ResolvedBrief,
): DesignIntent {
  const family = familyById(familyId);
  return {
    title: family.title,
    deviceBehavior: family.behavior,
    inputs: family.inputs,
    outputs: family.outputs,
    preferredBoard: "arduino-uno",
    triggerDescription: family.trigger,
    learningOutcomes: family.learningOutcomes,
    complexity: brief.skillLevel === "advanced" ? "moderate" : "simple",
    safeSimplification: null,
  };
}
