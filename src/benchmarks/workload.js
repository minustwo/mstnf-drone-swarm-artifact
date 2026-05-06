import { createPrng, shuffle } from "../core/prng.js";
import { swarmCommand } from "../domain/commands.js";

export function defaultRules() {
  return {
    windowMs: 1000,
    sectors: {
      "urban-core": {
        capacity: {
          low: 14000,
          mid: 12000,
          high: 8500
        }
      },
      "corridor-a": {
        capacity: {
          low: 4500,
          mid: 6500,
          high: 7000
        }
      },
      "rural-grid": {
        capacity: {
          low: 9000,
          mid: 8000,
          high: 6000
        }
      },
      "no-fly-test": {
        geofenced: true,
        capacity: {
          low: 100,
          mid: 100,
          high: 100
        }
      }
    }
  };
}

export function generateWorkload(options = {}) {
  const total = options.total ?? 150000;
  const duplicateRate = options.duplicateRate ?? 0.06;
  const retryRate = options.retryRate ?? 0.09;
  const seed = options.seed ?? 42;
  const random = createPrng(seed);
  const commands = [];
  const originals = [];

  for (let i = 0; i < total; i += 1) {
    const duplicateKind = pickDuplicateKind(random(), duplicateRate, retryRate, originals);
    if (duplicateKind) {
      const original = originals[Math.floor(random() * originals.length)];
      commands.push(swarmCommand({
        ...original,
        commandId: `cmd-${String(i).padStart(6, "0")}`,
        operation: isSafetyOperation(original.operation) ? original.operation : duplicateKind,
        timestampMs: Math.min(999, original.timestampMs + Math.floor(random() * 25))
      }));
      continue;
    }

    const placement = pickPlacement(random());
    const priority = pickPriority(placement, random);
    const operation = pickOperation(placement, priority, random);
    const command = swarmCommand({
      commandId: `cmd-${String(i).padStart(6, "0")}`,
      intentId: `intent-${String(i).padStart(6, "0")}`,
      droneId: `drone-${String(Math.floor(random() * 12000)).padStart(5, "0")}`,
      operation,
      sector: placement.sector,
      altitudeBand: placement.altitudeBand,
      timestampMs: Math.floor(random() * 1000),
      priority,
      resources: { slots: 1 }
    });
    originals.push(command);
    commands.push(command);
  }

  return shuffle(commands, seed + 1009);
}

function pickDuplicateKind(value, duplicateRate, retryRate, originals) {
  if (originals.length === 0) return null;
  if (value < retryRate) return "retryReserve";
  if (value < retryRate + duplicateRate) return "duplicateReserve";
  return null;
}

function pickPlacement(value) {
  if (value < 0.64) return { sector: "urban-core", altitudeBand: "low" };
  if (value < 0.78) return { sector: "urban-core", altitudeBand: "mid" };
  if (value < 0.86) return { sector: "corridor-a", altitudeBand: "mid" };
  if (value < 0.94) return { sector: "rural-grid", altitudeBand: "low" };
  if (value < 0.985) return { sector: "corridor-a", altitudeBand: "high" };
  return { sector: "no-fly-test", altitudeBand: "low" };
}

function pickPriority(placement, random) {
  const value = random();
  if (placement.sector === "urban-core") {
    if (value < 0.025) return "emergency";
    if (value < 0.11) return "safety";
    if (value < 0.20) return "medical";
    if (value < 0.42) return "inspection";
    if (value < 0.88) return "survey";
    return "routine";
  }
  if (placement.sector === "no-fly-test") {
    if (value < 0.60) return "routine";
    if (value < 0.82) return "survey";
    if (value < 0.94) return "safety";
    return "emergency";
  }
  if (value < 0.015) return "emergency";
  if (value < 0.07) return "safety";
  if (value < 0.12) return "medical";
  if (value < 0.32) return "inspection";
  if (value < 0.82) return "survey";
  return "routine";
}

function pickOperation(placement, priority, random) {
  if (priority === "emergency" && random() < 0.55) return "emergencyLand";
  if (priority === "safety" && random() < 0.35) return "returnHome";
  if (priority === "medical" && random() < 0.45) return "deconflict";
  if (placement.sector === "corridor-a" && random() < 0.10) return "handoff";
  if (random() < 0.24) return "assignSurvey";
  return "reserveAirspace";
}

function isSafetyOperation(operation) {
  return operation === "emergencyLand" || operation === "returnHome";
}
