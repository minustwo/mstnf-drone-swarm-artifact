import assert from "node:assert/strict";
import test from "node:test";
import {
  checkEllipsoidCollisions,
  createCrazyswarm2CrossingTrace,
  evaluateCollisionTrace,
  runCrazyswarm2StandardFixtures
} from "../src/adapters/crazyswarm2/collision-standard.js";
import {
  SWARMBOX_RESULT_FIELDS,
  hasSwarmBoxResultShape,
  projectSwarmBoxAnalyzerResults,
  summarizeSwarmBoxProjection
} from "../src/adapters/swarmbox/analyzer-projection.js";
import { MstnfSwarmEngine } from "../src/engines/mstnf-engine.js";
import { defaultRules, generateWorkload } from "../src/benchmarks/workload.js";

test("Crazyswarm2 ellipsoid collision utility is mirrored for static positions", () => {
  assert.deepEqual(
    checkEllipsoidCollisions([
      [0, 0, 1],
      [0.1, 0, 1]
    ]),
    [true, true]
  );
  assert.deepEqual(
    checkEllipsoidCollisions([
      [0, 0, 1],
      [0.3, 0, 1]
    ]),
    [false, false]
  );
});

test("Crazyswarm2 crossing fixture distinguishes collision from MST-NF deconfliction", () => {
  const uncoordinated = evaluateCollisionTrace(
    createCrazyswarm2CrossingTrace({ mode: "uncoordinated" })
  );
  const deconflicted = evaluateCollisionTrace(
    createCrazyswarm2CrossingTrace({ mode: "mstnf-deconflicted" })
  );

  assert.equal(uncoordinated.collided, true);
  assert.equal(deconflicted.collided, false);
  assert.ok(deconflicted.minScaledDistance > 1.97);
});

test("external Crazyswarm2 fixture bundle passes expected control and treatment checks", () => {
  const fixtures = runCrazyswarm2StandardFixtures();

  assert.equal(fixtures.withoutAvoidance.collided, true);
  assert.equal(fixtures.mstnfDeconflicted.collided, false);
  assert.equal(fixtures.passed, true);
});

test("SwarmBox-style analyzer projection exposes the external result shape", () => {
  const workload = generateWorkload({ total: 5000, seed: 17 });
  const mstnf = new MstnfSwarmEngine(defaultRules()).run(workload);
  const projection = projectSwarmBoxAnalyzerResults({
    decisions: mstnf.decisions,
    metrics: mstnf.metrics
  });
  const summary = summarizeSwarmBoxProjection(projection);

  assert.equal(hasSwarmBoxResultShape(projection), true);
  assert.deepEqual(summary.resultFields, SWARMBOX_RESULT_FIELDS);
  assert.ok(summary.droneCount > 0);
  assert.ok(summary.flightDistance > 0);
  assert.ok(summary.missionDuration >= 1);
  assert.equal(projection.mstnf_metrics.unsafeReservations, 0);
});
