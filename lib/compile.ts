import "server-only";

import { initialCompileStatus } from "@/lib/arduino-cli";

export function compileStatus(boardTarget = "arduino:avr:uno") {
  return initialCompileStatus(boardTarget);
}
