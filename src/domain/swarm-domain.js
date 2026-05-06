import { stableHash } from "../core/hash.js";
import { emptyResidue, residueKind } from "./residue.js";

export const PRIORITY_RANK = {
  emergency: 0,
  safety: 1,
  medical: 2,
  inspection: 3,
  survey: 4,
  routine: 5
};

export const PRIORITY_SCORE = {
  emergency: 13,
  safety: 8,
  medical: 5,
  inspection: 3,
  survey: 1,
  routine: 0
};

const OPERATION_RANK = {
  emergencyLand: 0,
  returnHome: 1,
  deconflict: 2,
  reserveAirspace: 3,
  assignSurvey: 4,
  handoff: 5,
  retryReserve: 6,
  duplicateReserve: 7
};

export function canonicalKey(command) {
  return `${command.sector}:${command.altitudeBand}:${windowOf(command.timestampMs)}`;
}

export function windowOf(timestampMs) {
  return Math.floor(timestampMs / 1000);
}

export function normalizeBatch(commands, rules) {
  const state = initialState(rules);
  const representatives = canonicalIntentRepresentatives(commands);
  const groups = new Map();

  for (const duplicate of representatives.duplicates) {
    commitDecision(state, duplicate, "absorbed", {
      ...emptyResidue(),
      duplicateIntent: true
    });
  }

  for (const command of representatives.commands) {
    const key = canonicalKey(command);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(command);
  }

  for (const key of [...groups.keys()].sort()) {
    const group = groups.get(key).sort(compareCanonical);
    normalizeGroup(state, key, group, rules);
  }

  return state;
}

export function initialState(rules) {
  return {
    rules,
    decisions: {},
    lanes: {},
    residueCounts: {},
    certificates: []
  };
}

export function canonicalIntentRepresentatives(commands) {
  const byIntent = new Map();
  for (const command of commands) {
    const intentId = command.intentId ?? command.commandId;
    const list = byIntent.get(intentId) ?? [];
    list.push(command);
    byIntent.set(intentId, list);
  }

  const representatives = [];
  const duplicates = [];
  for (const list of byIntent.values()) {
    const sorted = [...list].sort(compareIntentRepresentative);
    representatives.push(sorted[0]);
    duplicates.push(...sorted.slice(1));
  }

  return {
    commands: representatives.sort(compareCanonical),
    duplicates: duplicates.sort((a, b) => a.commandId.localeCompare(b.commandId))
  };
}

export function compareIntentRepresentative(a, b) {
  return (
    (OPERATION_RANK[a.operation] ?? 99) - (OPERATION_RANK[b.operation] ?? 99) ||
    a.timestampMs - b.timestampMs ||
    a.commandId.localeCompare(b.commandId)
  );
}

export function compareCanonical(a, b) {
  return (
    (PRIORITY_RANK[a.priority] ?? 99) - (PRIORITY_RANK[b.priority] ?? 99) ||
    (OPERATION_RANK[a.operation] ?? 99) - (OPERATION_RANK[b.operation] ?? 99) ||
    a.timestampMs - b.timestampMs ||
    (a.intentId ?? a.commandId).localeCompare(b.intentId ?? b.commandId) ||
    a.commandId.localeCompare(b.commandId)
  );
}

function normalizeGroup(state, key, commands, rules) {
  const lane = ensureLane(state, key, commands[0]);

  for (const command of commands) {
    const decision = decide(command, lane, rules);
    if (decision.decision === "commit") {
      applyCommit(lane, command);
    }
    commitDecision(state, command, decision.decision, decision.residue);
  }
}

export function decide(command, lane, rules) {
  const sector = rules.sectors[command.sector];
  if (!sector) {
    return {
      decision: "reject",
      residue: { ...emptyResidue(), unknownSector: true }
    };
  }

  if (!command.intentId || !command.droneId || !command.operation || !command.altitudeBand) {
    return {
      decision: "reject",
      residue: { ...emptyResidue(), invalidCommand: true }
    };
  }

  if (sector.geofenced && command.priority !== "emergency" && command.priority !== "safety") {
    return {
      decision: "reject",
      residue: { ...emptyResidue(), geofenceConflict: true }
    };
  }

  if (command.operation === "emergencyLand" || command.operation === "returnHome") {
    return {
      decision: "commit",
      residue: emptyResidue()
    };
  }

  const capacity = capacityFor(rules, command);
  if (capacity === null) {
    return {
      decision: "reject",
      residue: { ...emptyResidue(), invalidCommand: true }
    };
  }

  const slots = demandSlots(command);
  if (lane.used.slots + slots > capacity) {
    const protectedByHigherPriority =
      lane.bestAcceptedRank < (PRIORITY_RANK[command.priority] ?? 99);
    return {
      decision: "reject",
      residue: {
        ...emptyResidue(),
        airspaceConflict: !protectedByHigherPriority,
        priorityProtected: protectedByHigherPriority
      }
    };
  }

  return {
    decision: "commit",
    residue: emptyResidue()
  };
}

export function capacityFor(rules, command) {
  const sector = rules.sectors[command.sector];
  if (!sector) return null;
  const capacity = sector.capacity[command.altitudeBand];
  return Number.isFinite(capacity) ? capacity : null;
}

export function demandSlots(command) {
  if (command.operation === "emergencyLand" || command.operation === "returnHome") {
    return 0;
  }
  return Math.max(1, Number(command.resources?.slots ?? 1));
}

function applyCommit(lane, command) {
  const slots = demandSlots(command);
  lane.used.slots += slots;
  lane.usedByPriority[command.priority] = (lane.usedByPriority[command.priority] ?? 0) + slots;
  lane.acceptedByPriority[command.priority] =
    (lane.acceptedByPriority[command.priority] ?? 0) + 1;
  lane.acceptedPriorityScore += PRIORITY_SCORE[command.priority] ?? 0;
  lane.bestAcceptedRank = Math.min(lane.bestAcceptedRank, PRIORITY_RANK[command.priority] ?? 99);
}

function commitDecision(state, command, decision, residue) {
  const kind = residueKind(residue);
  const certificate = {
    commandId: command.commandId,
    intentId: command.intentId,
    droneId: command.droneId,
    canonicalKey: canonicalKey(command),
    sector: command.sector,
    altitudeBand: command.altitudeBand,
    operation: command.operation,
    priority: command.priority,
    decision,
    residue,
    residueKind: kind,
    semanticContractVersion: "mst-nf-drone-swarm-v0.1"
  };
  state.decisions[command.commandId] = certificate;
  state.certificates.push(certificate);
  state.residueCounts[kind] = (state.residueCounts[kind] ?? 0) + 1;
}

function ensureLane(state, key, command) {
  if (!state.lanes[key]) {
    state.lanes[key] = {
      sector: command.sector,
      altitudeBand: command.altitudeBand,
      window: windowOf(command.timestampMs),
      used: { slots: 0 },
      usedByPriority: {},
      acceptedByPriority: {},
      acceptedPriorityScore: 0,
      bestAcceptedRank: 99
    };
  }
  return state.lanes[key];
}

export function exportCanonical(state) {
  return {
    lanes: Object.fromEntries(
      Object.entries(state.lanes)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, lane]) => [
          key,
          {
            sector: lane.sector,
            altitudeBand: lane.altitudeBand,
            window: lane.window,
            used: lane.used,
            acceptedByPriority: lane.acceptedByPriority,
            acceptedPriorityScore: lane.acceptedPriorityScore
          }
        ])
    ),
    decisions: Object.fromEntries(
      Object.entries(state.decisions)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, decision]) => [
          key,
          {
            intentId: decision.intentId,
            canonicalKey: decision.canonicalKey,
            decision: decision.decision,
            residueKind: decision.residueKind,
            priority: decision.priority,
            operation: decision.operation
          }
        ])
    )
  };
}

export function canonicalHash(state) {
  return stableHash(exportCanonical(state));
}

export function replayHash(commands, rules) {
  return canonicalHash(normalizeBatch(commands, rules));
}
