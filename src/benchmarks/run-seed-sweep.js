import { mkdir, writeFile } from "node:fs/promises";
import { shuffle } from "../core/prng.js";
import { replayHash } from "../domain/swarm-domain.js";
import { BaselineSwarmEngine } from "../engines/baseline-engine.js";
import { MstnfSwarmEngine } from "../engines/mstnf-engine.js";
import { defaultRules, generateWorkload } from "./workload.js";

const seeds = [3, 5, 8, 13, 21, 34, 55, 89];
const totalPerSeed = 150000;
const duplicateRate = 0.06;
const retryRate = 0.09;
const rules = defaultRules();

const runs = seeds.map((seed) => runSeed(seed));
const report = {
  generatedAt: new Date().toISOString(),
  benchmark: "mst-nf-drone-swarm-seed-sweep",
  seeds,
  totalPerSeed,
  duplicateRate,
  retryRate,
  runs,
  aggregates: aggregateRuns(runs)
};

await mkdir(new URL("../../reports/", import.meta.url), { recursive: true });
await writeFile(
  new URL("../../reports/latest-seed-sweep.json", import.meta.url),
  `${JSON.stringify(report, null, 2)}\n`
);
await writeFile(
  new URL("../../reports/latest-seed-sweep.md", import.meta.url),
  renderMarkdown(report)
);

console.log(renderConsole(report));

function runSeed(seed) {
  const workload = generateWorkload({ total: totalPerSeed, duplicateRate, retryRate, seed });
  const baseline = new BaselineSwarmEngine(rules, {
    workers: 128,
    maxRetries: 4,
    seed: seed + 700
  }).run(workload);
  const mstnf = new MstnfSwarmEngine(rules).run(workload);
  const replayA = replayHash(workload, rules);
  const replayB = replayHash(shuffle(workload, seed + 9001), rules);

  return {
    seed,
    workload: workload.length,
    baseline: pickMetrics(baseline.metrics),
    mstnf: pickMetrics(mstnf.metrics),
    replayDivergence: replayA === replayB ? 0 : 1,
    reductions: {
      backendAttempts: baseline.metrics.backendAttempts - mstnf.metrics.backendAttempts,
      backendAttemptRatio:
        baseline.metrics.backendAttempts / Math.max(mstnf.metrics.backendAttempts, 1),
      casConflicts: baseline.metrics.casConflicts,
      retries: baseline.metrics.retries,
      duplicateBackendAttempts: baseline.metrics.duplicateBackendAttempts,
      priorityInversions: baseline.metrics.priorityInversions,
      rejectedAfterWork: baseline.metrics.rejectedAfterWork,
      priorityScoreGain: mstnf.metrics.acceptedPriorityScore - baseline.metrics.acceptedPriorityScore,
      costPerUsefulCommit:
        baseline.metrics.costPerUsefulCommit - mstnf.metrics.costPerUsefulCommit
    },
    invariants: {
      sameUsefulReservations: baseline.metrics.committed === mstnf.metrics.committed,
      mstnfNoCas: mstnf.metrics.casConflicts === 0,
      mstnfNoRetries: mstnf.metrics.retries === 0,
      mstnfNoDuplicateBackendAttempts: mstnf.metrics.duplicateBackendAttempts === 0,
      mstnfNoPriorityInversions: mstnf.metrics.priorityInversions === 0,
      mstnfNoUnsafeReservations: mstnf.metrics.unsafeReservations === 0,
      replayStable: replayA === replayB
    }
  };
}

function pickMetrics(metrics) {
  return {
    committed: metrics.committed,
    rejected: metrics.rejected,
    absorbed: metrics.absorbed,
    backendAttempts: metrics.backendAttempts,
    casConflicts: metrics.casConflicts,
    retries: metrics.retries,
    duplicateBackendAttempts: metrics.duplicateBackendAttempts,
    priorityInversions: metrics.priorityInversions,
    unsafeReservations: metrics.unsafeReservations,
    rejectedAfterWork: metrics.rejectedAfterWork,
    acceptedPriorityScore: metrics.acceptedPriorityScore,
    costPerUsefulCommit: metrics.costPerUsefulCommit,
    residueCounts: metrics.residueCounts
  };
}

function aggregateRuns(runs) {
  return {
    committedDelta: stats(runs.map((run) => run.baseline.committed - run.mstnf.committed)),
    backendAttemptReduction: stats(runs.map((run) => run.reductions.backendAttempts)),
    backendAttemptReductionRatio: stats(runs.map((run) => run.reductions.backendAttemptRatio)),
    casConflictsEliminated: stats(runs.map((run) => run.reductions.casConflicts)),
    retriesEliminated: stats(runs.map((run) => run.reductions.retries)),
    duplicateBackendAttemptsEliminated: stats(
      runs.map((run) => run.reductions.duplicateBackendAttempts)
    ),
    priorityInversionsEliminated: stats(runs.map((run) => run.reductions.priorityInversions)),
    rejectedAfterWorkEliminated: stats(runs.map((run) => run.reductions.rejectedAfterWork)),
    priorityScoreGain: stats(runs.map((run) => run.reductions.priorityScoreGain)),
    costPerUsefulCommitReduction: stats(
      runs.map((run) => run.reductions.costPerUsefulCommit)
    ),
    replayDivergenceCount: runs.reduce((sum, run) => sum + run.replayDivergence, 0),
    invariantFailures: runs.flatMap((run) =>
      Object.entries(run.invariants)
        .filter(([, ok]) => !ok)
        .map(([name]) => ({ seed: run.seed, name }))
    )
  };
}

function stats(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const sum = sorted.reduce((acc, item) => acc + item, 0);
  const middle = sorted.length / 2;
  const median =
    sorted.length % 2 === 0
      ? (sorted[middle - 1] + sorted[middle]) / 2
      : sorted[Math.floor(middle)];
  return {
    min: Number(sorted[0].toFixed(3)),
    median: Number(median.toFixed(3)),
    mean: Number((sum / sorted.length).toFixed(3)),
    max: Number(sorted[sorted.length - 1].toFixed(3))
  };
}

function renderConsole(report) {
  const ratio = report.aggregates.backendAttemptReductionRatio;
  const cas = report.aggregates.casConflictsEliminated;
  const inversions = report.aggregates.priorityInversionsEliminated;
  const priority = report.aggregates.priorityScoreGain;
  return [
    "MST-NF drone-swarm seed sweep",
    `seeds=${report.seeds.join(",")}`,
    `backend attempt ratio median=${ratio.median}x min=${ratio.min}x max=${ratio.max}x`,
    `CAS conflicts eliminated mean=${cas.mean}`,
    `priority inversions eliminated mean=${inversions.mean}`,
    `priority score gain mean=${priority.mean}`,
    `replay divergence count=${report.aggregates.replayDivergenceCount}`,
    `invariant failures=${report.aggregates.invariantFailures.length}`
  ].join("\n");
}

function renderMarkdown(report) {
  const rows = report.runs
    .map((run) =>
      [
        run.seed,
        run.baseline.committed,
        run.mstnf.committed,
        run.baseline.backendAttempts,
        run.mstnf.backendAttempts,
        Number(run.reductions.backendAttemptRatio.toFixed(3)),
        run.reductions.casConflicts,
        run.reductions.priorityInversions,
        run.reductions.priorityScoreGain,
        run.replayDivergence
      ].join(" | ")
    )
    .map((row) => `| ${row} |`)
    .join("\n");

  return `# MST-NF Drone Swarm Coordination Seed Sweep

This benchmark is a safe in-process swarm coordination simulation. It is not a flight-control system and must not be used to control physical drones.

## Setup

- seeds: \`${report.seeds.join(", ")}\`
- total commands per seed: ${report.totalPerSeed}
- duplicate rate: ${report.duplicateRate}
- retry rate: ${report.retryRate}

## Per-Seed Results

| seed | baseline commits | MST-NF commits | baseline attempts | MST-NF attempts | attempt ratio | CAS eliminated | inversions eliminated | priority score gain | replay divergence |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
${rows}

## Aggregates

\`\`\`json
${JSON.stringify(report.aggregates, null, 2)}
\`\`\`

## Reading

Across all seeds, MST-NF preserves useful airspace reservation count while
canonicalizing noisy swarm coordination traffic into deterministic
sector/altitude/window decisions. Replay divergence must remain zero.
`;
}
