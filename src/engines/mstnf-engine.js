import { stableHash } from "../core/hash.js";
import {
  canonicalHash,
  capacityFor,
  exportCanonical,
  normalizeBatch
} from "../domain/swarm-domain.js";

export class MstnfSwarmEngine {
  constructor(rules) {
    this.rules = rules;
  }

  run(commands) {
    const startedAt = Date.now();
    const state = normalizeBatch(commands, this.rules);
    const decisions = state.certificates;
    const committed = decisions.filter((item) => item.decision === "commit").length;
    const rejected = decisions.filter((item) => item.decision === "reject").length;
    const absorbed = decisions.filter((item) => item.decision === "absorbed").length;
    const acceptedPriorityScore = Object.values(state.lanes).reduce(
      (sum, lane) => sum + lane.acceptedPriorityScore,
      0
    );
    const elapsedMs = Date.now() - startedAt;

    return {
      state,
      decisions,
      metrics: {
        name: "mst-nf-swarm",
        incoming: commands.length,
        committed,
        rejected,
        absorbed,
        backendAttempts: committed,
        casConflicts: 0,
        retries: 0,
        duplicateBackendAttempts: 0,
        priorityInversions: 0,
        unsafeReservations: countUnsafeReservations(state.lanes, this.rules),
        rejectedAfterWork: 0,
        acceptedPriorityScore,
        residueCounts: state.residueCounts,
        elapsedMs,
        usefulQps: Math.round((committed / Math.max(elapsedMs, 1)) * 1000),
        costPerUsefulCommit: Number((committed / Math.max(committed, 1)).toFixed(3)),
        canonicalHash: canonicalHash(state),
        replayDigest: stableHash(exportCanonical(state))
      }
    };
  }
}

export function countUnsafeReservations(lanes, rules) {
  let unsafe = 0;
  for (const lane of Object.values(lanes)) {
    const capacity = capacityFor(rules, lane);
    if (capacity !== null && lane.used.slots > capacity) {
      unsafe += 1;
    }
  }
  return unsafe;
}
