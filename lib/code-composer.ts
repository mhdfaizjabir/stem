import type { CodeBundle, DesignIntent, LineExplanation } from "@/lib/types";
import type { CircuitComposition, PlacedConcrete } from "@/lib/circuit";

/**
 * Deterministic Arduino code composer.
 *
 * Assembles a sketch from APPROVED per-component modules using the pins chosen
 * by the Circuit Composer, so the code always matches the wiring. No LLM writes
 * or edits this code.
 */

const CONST = (refId: string) => refId.toUpperCase().replace(/[^A-Z0-9]+/g, "_");

/** Arduino pin literal: digital "D9" -> 9, analog "A0" -> A0. */
function pinLiteral(pin: string): string {
  return pin.startsWith("A") ? pin : pin.replace(/^D/, "");
}

interface ReadBlock {
  lines: string[];
  trigger: string;
}

function readBlock(p: PlacedConcrete): ReadBlock {
  const c = p.component;
  const base = CONST(p.refId);
  switch (c.id) {
    case "soil-moisture":
      return {
        lines: [
          `  int ${base}_VAL = analogRead(${base}_PIN);`,
          `  Serial.print("${c.name}: "); Serial.println(${base}_VAL);`,
        ],
        trigger: `${base}_VAL > ${base}_DRY`,
      };
    case "ldr":
      return {
        lines: [
          `  int ${base}_VAL = analogRead(${base}_PIN);`,
          `  Serial.print("Light: "); Serial.println(${base}_VAL);`,
        ],
        trigger: `${base}_VAL < ${base}_DARK`,
      };
    case "push-button":
      return {
        lines: [`  bool ${base}_PRESSED = (digitalRead(${base}_PIN) == LOW);`],
        trigger: `${base}_PRESSED`,
      };
    case "ultrasonic":
      return {
        lines: [
          `  digitalWrite(${base}_TRIG, LOW); delayMicroseconds(2);`,
          `  digitalWrite(${base}_TRIG, HIGH); delayMicroseconds(10);`,
          `  digitalWrite(${base}_TRIG, LOW);`,
          `  long ${base}_DUR = pulseIn(${base}_ECHO, HIGH);`,
          `  int ${base}_CM = ${base}_DUR * 0.034 / 2;`,
          `  Serial.print("Distance cm: "); Serial.println(${base}_CM);`,
        ],
        trigger: `(${base}_CM > 0 && ${base}_CM < ${base}_NEAR)`,
      };
    case "dht11":
      return {
        lines: [
          `  float ${base}_T = dht.readTemperature();`,
          `  Serial.print("Temp C: "); Serial.println(${base}_T);`,
        ],
        trigger: `${base}_T > ${base}_HOT`,
      };
    default:
      return { lines: [], trigger: "false" };
  }
}

export function composeCode(
  comp: CircuitComposition,
  intent: DesignIntent,
): CodeBundle {
  const inputs = comp.placed.filter((p) => p.component.role === "input");
  const outputs = comp.placed.filter((p) => p.component.role === "output");
  const needServo = outputs.some((p) => p.component.id === "servo");
  const needDht = inputs.some((p) => p.component.id === "dht11");

  const lines: string[] = [];
  const explanations: LineExplanation[] = [];
  const sectionStart = (): number => lines.length + 1;
  const motor = outputs.find((p) => p.component.id === "dc-motor");
  const melodyBuzzer =
    outputs.find((p) => p.component.id === "buzzer") &&
    inputs.length === 0 &&
    /\b(melody|music|song|tone|piezo)\b/i.test(
      `${intent.title} ${intent.deviceBehavior} ${intent.triggerDescription}`,
    );

  lines.push(`// ${intent.title || "GenBuilders Custom Build"}`);
  lines.push(`// ${intent.deviceBehavior}`);
  lines.push(`// Auto-composed for ${comp.board.name} from verified modules.`);
  lines.push("");

  if (needServo) lines.push("#include <Servo.h>");
  if (needDht) lines.push("#include <DHT.h>");
  if (needServo || needDht) lines.push("");

  // ---- constants ----
  const constStart = sectionStart();
  for (const p of comp.placed) {
    const base = CONST(p.refId);
    if (p.component.id === "ultrasonic") {
      lines.push(`const int ${base}_TRIG = ${pinLiteral(p.pins[0])};`);
      lines.push(`const int ${base}_ECHO = ${pinLiteral(p.pins[1])};`);
      lines.push(`const int ${base}_NEAR = 15;   // cm — trigger distance`);
    } else {
      lines.push(`const int ${base}_PIN = ${pinLiteral(p.pins[0])};`);
      if (p.component.id === "soil-moisture")
        lines.push(`const int ${base}_DRY = 600;   // calibrate: higher = drier`);
      if (p.component.id === "ldr")
        lines.push(`const int ${base}_DARK = 400;  // calibrate: lower = darker`);
      if (p.component.id === "dht11")
        lines.push(`const int ${base}_HOT = 30;    // °C threshold`);
    }
  }
  if (needDht) {
    const dht = inputs.find((p) => p.component.id === "dht11")!;
    lines.push(`#define DHTTYPE DHT11`);
    lines.push(`DHT dht(${CONST(dht.refId)}_PIN, DHTTYPE);`);
  }
  if (melodyBuzzer) {
    lines.push("int melody[] = {262, 294, 330, 349, 392, 440, 392, 349};");
    lines.push("int noteMs = 180;");
  }
  if (motor) {
    lines.push("const int FAN_SPEED = 160;  // 0-255 PWM, start gently");
  }
  for (const s of outputs.filter((p) => p.component.id === "servo")) {
    lines.push(`Servo ${CONST(s.refId).toLowerCase()};`);
  }
  explanations.push({
    lines: `${constStart}-${lines.length}`,
    explanation:
      "Pin numbers come straight from the validated circuit, so the code always matches your wiring. Threshold constants are safe defaults you can calibrate.",
  });
  lines.push("");

  // ---- setup ----
  const setupStart = sectionStart();
  lines.push("void setup() {");
  lines.push("  Serial.begin(9600);");
  for (const p of comp.placed) {
    const base = CONST(p.refId);
    if (p.component.role === "output" && p.component.id !== "servo")
      lines.push(`  pinMode(${base}_PIN, OUTPUT);`);
    if (p.component.id === "push-button")
      lines.push(`  pinMode(${base}_PIN, INPUT_PULLUP);`);
    if (p.component.id === "ultrasonic") {
      lines.push(`  pinMode(${base}_TRIG, OUTPUT);`);
      lines.push(`  pinMode(${base}_ECHO, INPUT);`);
    }
    if (p.component.id === "servo")
      lines.push(`  ${base.toLowerCase()}.attach(${base}_PIN);`);
  }
  if (needDht) lines.push("  dht.begin();");
  lines.push("}");
  explanations.push({
    lines: `${setupStart}-${lines.length}`,
    explanation:
      "setup() runs once: it sets each pin's direction (inputs read, outputs drive) and starts the sensors and serial monitor.",
  });
  lines.push("");

  // ---- loop ----
  const loopStart = sectionStart();
  lines.push("void loop() {");
  if (melodyBuzzer) {
    const buzzer = outputs.find((p) => p.component.id === "buzzer")!;
    const base = CONST(buzzer.refId);
    lines.push("  for (int i = 0; i < 8; i++) {");
    lines.push(`    tone(${base}_PIN, melody[i], noteMs);`);
    lines.push("    delay(noteMs + 60);");
    lines.push("  }");
    lines.push(`  noTone(${base}_PIN);`);
    lines.push("  delay(700);");
    lines.push("}");
    explanations.push({
      lines: `${loopStart}-${lines.length}`,
      explanation:
        "loop() plays a short beginner melody on the piezo buzzer. The frequency numbers are musical notes in hertz.",
    });

    return {
      filename: "generated_build.ino",
      language: "cpp",
      uploadWarning:
        "This sketch was composed for the pins above. Confirm Board and Port in the Arduino IDE before uploading.",
      source: lines.join("\n") + "\n",
      lineExplanations: explanations,
    };
  }

  if (motor && inputs.length === 0) {
    const base = CONST(motor.refId);
    lines.push("  // The Arduino pin controls the motor driver, not the motor directly.");
    lines.push(`  analogWrite(${base}_PIN, FAN_SPEED);`);
    lines.push(`  Serial.println("Fan running through driver");`);
    lines.push("  delay(1000);");
    lines.push("}");
    explanations.push({
      lines: `${loopStart}-${lines.length}`,
      explanation:
        "loop() keeps the fan running at a gentle PWM speed through the transistor/MOSFET driver. The motor is never powered directly from an I/O pin.",
    });

    return {
      filename: "generated_build.ino",
      language: "cpp",
      uploadWarning:
        "Confirm the driver, flyback diode, and shared ground before powering the motor. Do not connect the motor directly to an Arduino pin.",
      source: lines.join("\n") + "\n",
      lineExplanations: explanations,
    };
  }

  const triggers: string[] = [];
  for (const p of inputs) {
    const rb = readBlock(p);
    lines.push(...rb.lines);
    triggers.push(rb.trigger);
  }
  const alert = triggers.length ? triggers.join(" || ") : "false";
  lines.push("");
  lines.push(`  bool alert = ${alert};`);
  lines.push("");
  lines.push("  if (alert) {");
  for (const p of outputs) {
    const base = CONST(p.refId);
    if (p.component.id === "servo")
      lines.push(`    ${base.toLowerCase()}.write(90);   // move`);
    else lines.push(`    digitalWrite(${base}_PIN, HIGH); // ${p.component.name} ON`);
  }
  lines.push("  } else {");
  for (const p of outputs) {
    const base = CONST(p.refId);
    if (p.component.id === "servo")
      lines.push(`    ${base.toLowerCase()}.write(0);    // rest`);
    else lines.push(`    digitalWrite(${base}_PIN, LOW);  // ${p.component.name} OFF`);
  }
  lines.push("  }");
  lines.push("");
  lines.push("  delay(300);");
  lines.push("}");
  explanations.push({
    lines: `${loopStart}-${lines.length}`,
    explanation: `loop() repeats forever: it reads the sensor(s), computes one decision (${intent.triggerDescription}), and drives the output(s) accordingly.`,
  });

  return {
    filename: "generated_build.ino",
    language: "cpp",
    uploadWarning:
      "This sketch was composed for the pins above. Confirm Board and Port in the Arduino IDE before uploading. Install the Servo/DHT library if used.",
    source: lines.join("\n") + "\n",
    lineExplanations: explanations,
  };
}
