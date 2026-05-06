import { createPrng } from "../core/prng.js";
import {
  PRIORITY_RANK,
  PRIORITY_SCORE,
  canonicalKey,
  capacityFor,
  demandSlots,
  windowOf
} from "../domain/swarm-domain.js";
import { emptyResidue, residueKind } from "../domain/residue.js";
import { countUnsafeReservations } from "./mstnf-engine.js";

export class BaselineSwarmEngine {
  constructor(rules, options = {}) {
    this.rules = rules;
    this.maxRetries = options.maxRetries ?? 4;
    this.workers = options.workers ?? 128;
    this.random = createPrng(options.seed ?? 23);
  }

  run(commands) {
    const startedAt = Date.now();
    const lanes = {};
    const seenIntents = new Set();
    const decisions = [];
    const rawSeenByKey = {};
    const metrics = {
      name: "baseline-cas-swarm",
      incoming: commands.length,
      committed: 0,
      rejected: 0,
      absorbed: 0,
      backendAttempts: 0,
      casConflicts: 0,
      retries: 0,
      duplicateBackendAttempts: 0,
      priorityInversions: 0,
      unsafeReservations: 0,
      rejectedAfterWork: 0,
      acceptedPriorityScore: 0,
      residueCounts: {}
    };

    for (const command of commands) {
      const key = canonicalKey(command);
      rawSeenByKey[key] = (rawSeenByKey[key] ?? 0) + 1;
      const conflictCount = this.#conflictCount(command, rawSeenByKey[key]);
      metrics.casConflicts += conflictCount;
      metrics.retries += conflictCount;
      metrics.backendAttempts += 1 + conflictCount;

      const intentId = command.intentId ?? command.commandId;
      if (seenIntents.has(intentId)) {
        metrics.duplicateBackendAttempts += 1 + conflictCount;
        metrics.absorbed += 1;
        record(metrics, decisions, command, "absorbed", {
          ...emptyResidue(),
          duplicateIntent: true
        });
        continue;
      }
      seenIntents.add(intentId);

      const decision = this.#decide(command, key, lanes);
      if (decision.decision === "commit") {
        metrics.committed += 1;
        metrics.acceptedPriorityScore += PRIORITY_SCORE[command.priority] ?? 0;
      } else {
        metrics.rejected += 1;
        metrics.rejectedAfterWork += 1;
      }
      record(metrics, decisions, command, decision.decision, decision.residue);
    }

    metrics.priorityInversions = countPriorityInversions(decisions);
    metrics.unsafeReservations = countUnsafeReservations(lanes, this.rules);
    metrics.elapsedMs = Date.now() - startedAt;
    metrics.usefulQps = Math.round((metrics.committed / Math.max(metrics.elapsedMs, 1)) * 1000);
    metrics.costPerUsefulCommit = Number(
      (metrics.backendAttempts / Math.max(metrics.committed, 1)).toFixed(3)
    );

    return {
      metrics,
      decisions,
      lanes
    };
  }

  #decide(command, key, lanes) {
    const sector = this.rules.sectors[command.sector];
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

    const lane = lanes[key] ?? {
      sector: command.sector,
      altitudeBand: command.altitudeBand,
      window: windowOf(command.timestampMs),
      used: { slots: 0 },
      usedByPriority: {},
      acceptedByPriority: {},
      acceptedPriorityScore: 0,
      bestAcceptedRank: 99
    };
    lanes[key] = lane;

    if (command.operation === "emergencyLand" || command.operation === "returnHome") {
      applyCommit(lane, command);
      return {
        decision: "commit",
        residue: emptyResidue()
      };
    }

    const capacity = capacityFor(this.rules, command);
    if (capacity === null) {
      return {
        decision: "reject",
        residue: { ...emptyResidue(), invalidCommand: true }
      };
    }

    const slots = demandSlots(command);
    if (lane.used.slots + slots > capacity) {
      return {
        decision: "reject",
        residue: { ...emptyResidue(), airspaceConflict: true }
      };
    }

    applyCommit(lane, command);
    return {
      decision: "commit",
      residue: emptyResidue()
    };
  }

  #conflictCount(command, rawSeenInLane) {
    const capacity = capacityFor(this.rules, command) ?? 1;
    const pressure = rawSeenInLane / Math.max(capacity, 1);
    const workerPressure = Math.min(2.75, this.workers / 64);
    const retryBias = command.operation === "retryReserve" ? 0.75 : 0;
    const sampled = pressure * workerPressure + retryBias + this.random() * 0.85;
    return Math.min(this.maxRetries, Math.floor(sampled));
  }
}

export function countPriorityInversions(decisions) {
  const byKey = new Map();
  for (const decision of decisions) {
    const bucket = byKey.get(decision.canonicalKey) ?? {
      committedByRank: {},
      rejectedByRank: {}
    };
    const rank = PRIORITY_RANK[decision.priority] ?? 99;
    if (decision.decision === "commit") {
      bucket.committedByRank[rank] = (bucket.committedByRank[rank] ?? 0) + 1;
    }
    if (decision.decision === "reject") {
      bucket.rejectedByRank[rank] = (bucket.rejectedByRank[rank] ?? 0) + 1;
    }
    byKey.set(decision.canonicalKey, bucket);
  }

  let inversions = 0;
  for (const bucket of byKey.values()) {
    for (const [rankText, rejected] of Object.entries(bucket.rejectedByRank)) {
      const rank = Number(rankText);
      const lowerAccepted = Object.entries(bucket.committedByRank)
        .filter(([acceptedRank]) => Number(acceptedRank) > rank)
        .reduce((sum, [, count]) => sum + count, 0);
      inversions += Math.min(rejected, lowerAccepted);
    }
  }
  return inversions;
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

function record(metrics, decisions, command, decision, residue) {
  const kind = residueKind(residue);
  metrics.residueCounts[kind] = (metrics.residueCounts[kind] ?? 0) + 1;
  decisions.push({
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
    residueKind: kind
  });
}
