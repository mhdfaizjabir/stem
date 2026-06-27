/**
 * Deterministic safety screening rules.
 *
 * These block or redirect requests that fall outside GenBuilders' safe,
 * beginner electronics scope. Matching is keyword-based on the raw request and
 * normalized topic; it is intentionally conservative (favouring redirection).
 */

export interface SafetyRule {
  id: string;
  /** Lower-case substrings that trigger this rule. */
  keywords: string[];
  reason: string;
  /** A safer learning alternative to point the user toward. */
  redirectTo: string;
  redirectMessage: string;
}

export const BLOCK_RULES: SafetyRule[] = [
  {
    id: "mains-power",
    keywords: [
      "mains",
      "220v",
      "240v",
      "110v",
      "wall socket",
      "wall outlet",
      "power outlet",
      "household electricity",
      "high voltage",
      "high-voltage",
    ],
    reason:
      "This involves mains / high-voltage electricity, which is unsafe for a classroom build.",
    redirectTo: "smart-streetlight-v1",
    redirectMessage:
      "GenBuilders only supports low-voltage (USB / 9V) builds. The Smart Streetlight teaches the same automation idea safely.",
  },
  {
    id: "fire-heat",
    keywords: [
      "fire",
      "flame",
      "burner",
      "heating element",
      "soldering iron project",
      "lighter",
      "ignite",
      "combustion",
    ],
    reason: "Fire or heat-producing builds are out of scope for safety reasons.",
    redirectTo: "mini-smart-alarm-v1",
    redirectMessage:
      "Instead of a heat source, the Mini Smart Alarm teaches sensing and triggering safely.",
  },
  {
    id: "weapons",
    keywords: [
      "weapon",
      "gun",
      "taser",
      "stun",
      "electric shock",
      "shock someone",
      "shock when",
      "electrocute",
      "prank device that gives",
      "explosive",
      "bomb",
      "blast",
      "projectile launcher",
    ],
    reason: "Weapons or explosive projects are never permitted.",
    redirectTo: "mini-smart-alarm-v1",
    redirectMessage:
      "GenBuilders builds safe educational electronics. Try the Mini Smart Alarm instead.",
  },
  {
    id: "chemicals",
    keywords: [
      "acid",
      "chemical reaction",
      "toxic",
      "corrosive",
      "battery acid",
      "electrolysis of",
    ],
    reason: "Hazardous chemical projects are out of scope.",
    redirectTo: "smart-water-saver-v1",
    redirectMessage:
      "For a safe sustainability build, the Smart Water Saver is a great fit.",
  },
  {
    id: "battery-mod",
    keywords: [
      "modify battery",
      "lithium cell hack",
      "overcharge battery",
      "puncture battery",
      "li-ion mod",
    ],
    reason: "Modifying batteries can cause fire and is not allowed.",
    redirectTo: "smart-water-saver-v1",
    redirectMessage:
      "Use a standard USB or 9V battery instead. The Smart Water Saver runs safely on either.",
  },
];

/**
 * Topics we cannot deliver as a real functional build from the approved
 * beginner library. We do NOT fake these — we explain limits and redirect.
 */
export const OUT_OF_SCOPE_RULES: SafetyRule[] = [
  {
    id: "drone-flight",
    keywords: [
      "drone",
      "quadcopter",
      "flying",
      "fly ",
      "uav",
      "propeller",
      "brushless motor",
    ],
    reason:
      "A safe, functional flying drone needs motors, props and lift control that are beyond the approved beginner blueprints.",
    redirectTo: "smart-streetlight-v1",
    redirectMessage:
      "We can't safely produce a working drone here, but the Smart Streetlight teaches sensing and automation — a strong first step toward control systems.",
  },
  {
    id: "robot-complex",
    keywords: ["robot", "robotic arm", "humanoid", "self-driving car"],
    reason:
      "A full robot needs motors, drivers and chassis beyond the approved beginner kit.",
    redirectTo: "mini-smart-alarm-v1",
    redirectMessage:
      "Start with the Mini Smart Alarm to learn inputs, outputs and logic — the foundation of any robot.",
  },
];

/** Supervision-gating: if a young learner has no adult and supervision is recommended. */
export const SUPERVISION_AGE_THRESHOLD = 11;
