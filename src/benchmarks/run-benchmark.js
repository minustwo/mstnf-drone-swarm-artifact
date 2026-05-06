import { mkdir, writeFile } from "node:fs/promises";
import { shuffle } from "../core/prng.js";
import { replayHash } from "../domain/swarm-domain.js";
import { BaselineSwarmEngine } from "../engines/baseline-engine.js";
import { MstnfSwarmEngine } from "../engines/mstnf-engine.js";
import { defaultRules, generateWorkload } from "./workload.js";

const rules = defaultRules();
const workload = generateWorkload();
const baseline = new BaselineSwarmEngine(rules, {
  workers: 128,
  maxRetries: 4,
  seed: 101
}).run(workload);
const mstnf = new MstnfSwarmEngine(rules).run(workload);
const replayA = replayHash(workload, rules);
const replayB = replayHash(shuffle(workload, 9001), rules);

const report = {
  generatedAt: new Date().toISOString(),
  benchmark: "mst-nf-drone-swarm-coordination",
  workload: {
    total: workload.length,
    sectors: countBy(workload, "sector"),
    altitudeBands: countBy(workload, "altitudeBand"),
    priorities: countBy(workload, "priority"),
    operations: countBy(workload, "operation")
  },
  baseline: baseline.metrics,
  mstnf: mstnf.metrics,
  replay: {
    hashA: replayA,
    hashB: replayB,
    divergence: replayA === replayB ? 0 : 1
  },
  interpretation: {
    sameUsefulReservations: baseline.metrics.committed === mstnf.metrics.committed,
    backendAttemptReduction: baseline.metrics.backendAttempts - mstnf.metrics.backendAttempts,
    backendAttemptRatio:
      Number((baseline.metrics.backendAttempts / Math.max(mstnf.metrics.backendAttempts, 1)).toFixed(3)),
    casConflictsEliminated: baseline.metrics.casConflicts,
    retriesEliminated: baseline.metrics.retries,
    duplicateBackendAttemptsEliminated: baseline.metrics.duplicateBackendAttempts,
    priorityInversionsEliminated: baseline.metrics.priorityInversions,
    priorityScoreGain: mstnf.metrics.acceptedPriorityScore - baseline.metrics.acceptedPriorityScore,
    unsafeReservations: mstnf.metrics.unsafeReservations
  }
};

await mkdir(new URL("../../reports/", import.meta.url), { recursive: true });
await writeFile(
  new URL("../../reports/latest-benchmark.json", import.meta.url),
  `${JSON.stringify(report, null, 2)}\n`
);
await writeFile(
  new URL("../../reports/latest-benchmark.md", import.meta.url),
  renderMarkdown(report)
);

console.log(renderConsole(report));

function countBy(items, field) {
  const counts = {};
  for (const item of items) counts[item[field]] = (counts[item[field]] ?? 0) + 1;
  return counts;
}

function renderConsole(report) {
  return [
    "MST-NF drone-swarm coordination benchmark",
    `workload=${report.workload.total}`,
    `baseline committed=${report.baseline.committed} attempts=${report.baseline.backendAttempts} cas=${report.baseline.casConflicts} inversions=${report.baseline.priorityInversions}`,
    `mstnf committed=${report.mstnf.committed} attempts=${report.mstnf.backendAttempts} cas=${report.mstnf.casConflicts} inversions=${report.mstnf.priorityInversions}`,
    `backend attempt ratio=${report.interpretation.backendAttemptRatio}x`,
    `priority score gain=${report.interpretation.priorityScoreGain}`,
    `replay divergence=${report.replay.divergence}`
  ].join("\n");
}

function renderMarkdown(report) {
  return `# MST-NF Drone Swarm Coordination Benchmark

This benchmark is a safe in-process swarm coordination simulation. It is not a flight-control system and must not be used to control physical drones.

## Workload

- total commands: ${report.workload.total}
- sectors: \`${JSON.stringify(report.workload.sectors)}\`
- altitude bands: \`${JSON.stringify(report.workload.altitudeBands)}\`
- priorities: \`${JSON.stringify(report.workload.priorities)}\`
- operations: \`${JSON.stringify(report.workload.operations)}\`

## Results

| metric | baseline CAS swarm | MST-NF swarm kernel |
|---|---:|---:|
| committed useful reservations | ${report.baseline.committed} | ${report.mstnf.committed} |
| rejected | ${report.baseline.rejected} | ${report.mstnf.rejected} |
| absorbed duplicate intents | ${report.baseline.absorbed} | ${report.mstnf.absorbed} |
| backend attempts | ${report.baseline.backendAttempts} | ${report.mstnf.backendAttempts} |
| CAS conflicts | ${report.baseline.casConflicts} | ${report.mstnf.casConflicts} |
| retries | ${report.baseline.retries} | ${report.mstnf.retries} |
| duplicate backend attempts | ${report.baseline.duplicateBackendAttempts} | ${report.mstnf.duplicateBackendAttempts} |
| priority inversions | ${report.baseline.priorityInversions} | ${report.mstnf.priorityInversions} |
| rejected after backend work | ${report.baseline.rejectedAfterWork} | ${report.mstnf.rejectedAfterWork} |
| unsafe reservations | ${report.baseline.unsafeReservations} | ${report.mstnf.unsafeReservations} |
| accepted priority score | ${report.baseline.acceptedPriorityScore} | ${report.mstnf.acceptedPriorityScore} |
| cost / useful reservation | ${report.baseline.costPerUsefulCommit} | ${report.mstnf.costPerUsefulCommit} |

## Residue

Baseline residue counts:

\`\`\`json
${JSON.stringify(report.baseline.residueCounts, null, 2)}
\`\`\`

MST-NF residue counts:

\`\`\`json
${JSON.stringify(report.mstnf.residueCounts, null, 2)}
\`\`\`

## Replay

- replay hash A: \`${report.replay.hashA}\`
- replay hash B: \`${report.replay.hashB}\`
- replay divergence: ${report.replay.divergence}

## Interpretation

- same useful reservations: ${report.interpretation.sameUsefulReservations}
- backend attempts reduced by ${report.interpretation.backendAttemptReduction}
- backend attempt ratio: ${report.interpretation.backendAttemptRatio}x
- CAS conflicts eliminated: ${report.interpretation.casConflictsEliminated}
- retries eliminated: ${report.interpretation.retriesEliminated}
- duplicate backend attempts eliminated: ${report.interpretation.duplicateBackendAttemptsEliminated}
- priority inversions eliminated: ${report.interpretation.priorityInversionsEliminated}
- accepted priority score gain: ${report.interpretation.priorityScoreGain}
- MST-NF unsafe reservations: ${report.interpretation.unsafeReservations}
`;
}
