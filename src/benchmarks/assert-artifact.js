import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const benchmark = await readJson("../../reports/latest-benchmark.json");
const seedSweep = await readJson("../../reports/latest-seed-sweep.json");
const external = await readJson("../../reports/latest-external-standard-check.json");

assert.equal(
  benchmark.interpretation.sameUsefulReservations,
  true,
  "MST-NF must preserve the same useful reservation count as the baseline control"
);
assert.equal(benchmark.mstnf.casConflicts, 0, "MST-NF CAS conflicts must be zero");
assert.equal(benchmark.mstnf.retries, 0, "MST-NF retries must be zero");
assert.equal(
  benchmark.mstnf.duplicateBackendAttempts,
  0,
  "MST-NF duplicate backend attempts must be zero"
);
assert.equal(
  benchmark.mstnf.priorityInversions,
  0,
  "MST-NF priority inversions must be zero"
);
assert.equal(
  benchmark.mstnf.unsafeReservations,
  0,
  "MST-NF unsafe reservations must be zero"
);
assert.equal(benchmark.replay.divergence, 0, "main benchmark replay divergence must be zero");
assert.ok(
  benchmark.interpretation.backendAttemptRatio >= 5,
  "main benchmark backend-attempt reduction ratio must be at least 5x"
);

assert.equal(
  seedSweep.aggregates.replayDivergenceCount,
  0,
  "seed sweep replay divergence count must be zero"
);
assert.deepEqual(
  seedSweep.aggregates.invariantFailures,
  [],
  "seed sweep invariant failures must be empty"
);
assert.ok(
  seedSweep.aggregates.backendAttemptReductionRatio.median >= 5,
  "seed sweep median backend-attempt ratio must be at least 5x"
);

assert.equal(
  external.interpretation.externalCollisionFixturePassed,
  true,
  "Crazyswarm2-style collision fixture must pass"
);
assert.equal(
  external.interpretation.uncoordinatedCrossingCollides,
  true,
  "uncoordinated crossing control must collide"
);
assert.equal(
  external.interpretation.mstnfDeconflictedCrossingCollides,
  false,
  "MST-NF deconflicted crossing must not collide"
);
assert.equal(
  external.interpretation.swarmboxResultShapePresent,
  true,
  "SwarmBox-style result shape must be present"
);
assert.equal(
  external.interpretation.unsafeReservations,
  0,
  "external standard report must have zero unsafe reservations"
);

console.log([
  "MST-NF drone-swarm artifact assertions passed",
  `main backend attempt ratio=${benchmark.interpretation.backendAttemptRatio}x`,
  `seed median backend attempt ratio=${seedSweep.aggregates.backendAttemptReductionRatio.median}x`,
  `external collision fixture passed=${external.interpretation.externalCollisionFixturePassed}`
].join("\n"));

async function readJson(relativePath) {
  const file = new URL(relativePath, import.meta.url);
  return JSON.parse(await readFile(file, "utf8"));
}
