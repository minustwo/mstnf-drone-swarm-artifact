import assert from "node:assert/strict";
import test from "node:test";
import { shuffle } from "../src/core/prng.js";
import { swarmCommand } from "../src/domain/commands.js";
import { normalizeBatch, replayHash } from "../src/domain/swarm-domain.js";
import { BaselineSwarmEngine } from "../src/engines/baseline-engine.js";
import { MstnfSwarmEngine } from "../src/engines/mstnf-engine.js";
import { defaultRules, generateWorkload } from "../src/benchmarks/workload.js";

test("MST-NF absorbs duplicate swarm intents before backend attempts", () => {
  const rules = singleRule({ low: 10 });
  const command = cmd("cmd-1", { intentId: "intent-1" });
  const duplicate = cmd("cmd-2", {
    intentId: "intent-1",
    operation: "retryReserve"
  });
  const result = new MstnfSwarmEngine(rules).run([command, duplicate]);

  assert.equal(result.metrics.committed, 1);
  assert.equal(result.metrics.absorbed, 1);
  assert.equal(result.metrics.backendAttempts, 1);
  assert.equal(result.metrics.residueCounts.duplicate_intent, 1);
});

test("MST-NF classifies airspace overflow as structured residue", () => {
  const rules = singleRule({ low: 2 });
  const commands = Array.from({ length: 5 }, (_, idx) => cmd(`cmd-${idx}`));
  const result = new MstnfSwarmEngine(rules).run(commands);

  assert.equal(result.metrics.committed, 2);
  assert.equal(result.metrics.rejected, 3);
  assert.equal(result.metrics.residueCounts.airspace_conflict, 3);
  assert.equal(result.metrics.unsafeReservations, 0);
});

test("canonical priority order removes baseline swarm priority inversion", () => {
  const rules = singleRule({ low: 2 });
  const commands = [
    cmd("survey-1", { priority: "survey" }),
    cmd("survey-2", { priority: "survey" }),
    cmd("emergency-1", { priority: "emergency" })
  ];
  const baseline = new BaselineSwarmEngine(rules, {
    workers: 1,
    maxRetries: 0
  }).run(commands);
  const mstnf = new MstnfSwarmEngine(rules).run(commands);

  assert.equal(baseline.metrics.committed, mstnf.metrics.committed);
  assert.equal(baseline.metrics.priorityInversions, 1);
  assert.equal(mstnf.metrics.priorityInversions, 0);
  assert.equal(mstnf.decisions.find((item) => item.commandId === "emergency-1").decision, "commit");
  assert.ok(mstnf.metrics.acceptedPriorityScore > baseline.metrics.acceptedPriorityScore);
});

test("MST-NF replay hash is independent of arrival order and retry order", () => {
  const rules = singleRule({ low: 25 });
  const commands = [];
  for (let idx = 0; idx < 100; idx += 1) {
    commands.push(cmd(`cmd-${idx}`, {
      intentId: `intent-${idx}`,
      priority: idx % 7 === 0 ? "safety" : "survey",
      timestampMs: idx * 3
    }));
    if (idx % 9 === 0) {
      commands.push(cmd(`retry-${idx}`, {
        intentId: `intent-${idx}`,
        operation: "retryReserve",
        priority: idx % 7 === 0 ? "safety" : "survey",
        timestampMs: idx * 3 + 1
      }));
    }
  }

  assert.equal(replayHash(commands, rules), replayHash(shuffle(commands, 99), rules));
});

test("geofenced sectors reject non-safety traffic as structured residue", () => {
  const rules = defaultRules();
  const state = normalizeBatch([
    cmd("cmd-1", {
      sector: "no-fly-test",
      priority: "survey"
    })
  ], rules);

  assert.equal(state.certificates[0].decision, "reject");
  assert.equal(state.certificates[0].residue.geofenceConflict, true);
  assert.equal(state.residueCounts.geofence_conflict, 1);
});

test("seed sweep invariants hold across representative swarm workloads", () => {
  const rules = defaultRules();

  for (const seed of [3, 5, 8]) {
    const workload = generateWorkload({ total: 12000, seed });
    const baseline = new BaselineSwarmEngine(rules, {
      workers: 128,
      maxRetries: 4,
      seed: seed + 700
    }).run(workload);
    const mstnf = new MstnfSwarmEngine(rules).run(workload);

    assert.equal(mstnf.metrics.committed, baseline.metrics.committed);
    assert.equal(mstnf.metrics.casConflicts, 0);
    assert.equal(mstnf.metrics.retries, 0);
    assert.equal(mstnf.metrics.duplicateBackendAttempts, 0);
    assert.equal(mstnf.metrics.priorityInversions, 0);
    assert.equal(mstnf.metrics.unsafeReservations, 0);
    assert.ok(mstnf.metrics.backendAttempts <= baseline.metrics.backendAttempts);
    assert.ok(mstnf.metrics.acceptedPriorityScore >= baseline.metrics.acceptedPriorityScore);
    assert.equal(replayHash(workload, rules), replayHash(shuffle(workload, seed + 99), rules));
  }
});

function singleRule(capacity) {
  return {
    sectors: {
      "urban-core": { capacity }
    }
  };
}

function cmd(commandId, overrides = {}) {
  return swarmCommand({
    commandId,
    intentId: commandId,
    droneId: `drone-${commandId}`,
    operation: "reserveAirspace",
    sector: "urban-core",
    altitudeBand: "low",
    timestampMs: 100,
    priority: "survey",
    resources: { slots: 1 },
    ...overrides
  });
}
