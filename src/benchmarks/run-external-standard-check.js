import { mkdir, writeFile } from "node:fs/promises";
import {
  CRAZYSWARM2_RADII,
  CRAZYSWARM2_SOURCE,
  runCrazyswarm2StandardFixtures
} from "../adapters/crazyswarm2/collision-standard.js";
import {
  SWARMBOX_RESULT_FIELDS,
  SWARMBOX_SOURCE,
  projectSwarmBoxAnalyzerResults,
  summarizeSwarmBoxProjection
} from "../adapters/swarmbox/analyzer-projection.js";
import { MstnfSwarmEngine } from "../engines/mstnf-engine.js";
import { defaultRules, generateWorkload } from "./workload.js";

const rules = defaultRules();
const workload = generateWorkload();
const mstnf = new MstnfSwarmEngine(rules).run(workload);
const crazyswarm2 = runCrazyswarm2StandardFixtures();
const swarmboxProjection = projectSwarmBoxAnalyzerResults({
  decisions: mstnf.decisions,
  metrics: mstnf.metrics
});

const report = {
  generatedAt: new Date().toISOString(),
  benchmark: "mst-nf-drone-swarm-external-standard-check",
  boundary:
    "Safe in-process adapter check only: no ROS, PX4, radio, hardware, autopilot, or flight-control command path.",
  workload: {
    total: workload.length
  },
  externalSources: {
    crazyswarm2: CRAZYSWARM2_SOURCE,
    swarmbox: SWARMBOX_SOURCE
  },
  mstnf: mstnf.metrics,
  crazyswarm2: {
    radii: CRAZYSWARM2_RADII,
    ...crazyswarm2
  },
  swarmbox: {
    requiredResultFields: SWARMBOX_RESULT_FIELDS,
    projection: compactSwarmBoxProjection(swarmboxProjection),
    summary: summarizeSwarmBoxProjection(swarmboxProjection)
  },
  interpretation: {
    externalCollisionFixturePassed: crazyswarm2.passed,
    uncoordinatedCrossingCollides: crazyswarm2.withoutAvoidance.collided,
    mstnfDeconflictedCrossingCollides: crazyswarm2.mstnfDeconflicted.collided,
    swarmboxResultShapePresent: summarizeSwarmBoxProjection(swarmboxProjection)
      .hasRequiredResultShape,
    unsafeReservations: mstnf.metrics.unsafeReservations,
    backendAttempts: mstnf.metrics.backendAttempts,
    committed: mstnf.metrics.committed
  }
};

await mkdir(new URL("../../reports/", import.meta.url), { recursive: true });
await writeFile(
  new URL("../../reports/latest-external-standard-check.json", import.meta.url),
  `${JSON.stringify(report, null, 2)}\n`
);
await writeFile(
  new URL("../../reports/latest-external-standard-check.md", import.meta.url),
  renderMarkdown(report)
);

console.log(renderConsole(report));

function renderConsole(report) {
  return [
    "MST-NF drone-swarm external standard check",
    `workload=${report.workload.total}`,
    `crazyswarm2 fixture passed=${report.interpretation.externalCollisionFixturePassed}`,
    `uncoordinated crossing collides=${report.interpretation.uncoordinatedCrossingCollides}`,
    `mstnf deconflicted crossing collides=${report.interpretation.mstnfDeconflictedCrossingCollides}`,
    `swarmbox result shape=${report.interpretation.swarmboxResultShapePresent}`,
    `mstnf unsafe reservations=${report.interpretation.unsafeReservations}`
  ].join("\n");
}

function renderMarkdown(report) {
  return `# MST-NF Drone Swarm External Standard Check

${report.boundary}

## External Sources

- Crazyswarm2: \`${report.externalSources.crazyswarm2.project}\` at \`${report.externalSources.crazyswarm2.inspectedCommit}\`
- Crazyswarm2 collision utility: \`${report.externalSources.crazyswarm2.utilPath}\`
- Crazyswarm2 collision tests: \`${report.externalSources.crazyswarm2.collisionTestPath}\`
- Crazyswarm2 sim workflow: \`${report.externalSources.crazyswarm2.systemTestWorkflowPath}\`
- SwarmBox: \`${report.externalSources.swarmbox.project}\` at \`${report.externalSources.swarmbox.inspectedCommit}\`
- SwarmBox runner: \`${report.externalSources.swarmbox.runnerPath}\`
- SwarmBox analyzer: \`${report.externalSources.swarmbox.analyzerPath}\`

## Crazyswarm2-Style Collision Standard

- ellipsoid radii: \`${JSON.stringify(report.crazyswarm2.radii)}\`
- uncoordinated crossing collides: ${report.crazyswarm2.withoutAvoidance.collided}
- uncoordinated first collision: \`${JSON.stringify(report.crazyswarm2.withoutAvoidance.firstCollision)}\`
- MST-NF deconflicted crossing collides: ${report.crazyswarm2.mstnfDeconflicted.collided}
- MST-NF minimum scaled distance: ${report.crazyswarm2.mstnfDeconflicted.minScaledDistance}
- fixture passed: ${report.crazyswarm2.passed}

## SwarmBox-Style Analyzer Projection

- required result fields: \`${JSON.stringify(report.swarmbox.requiredResultFields)}\`
- required shape present: ${report.swarmbox.summary.hasRequiredResultShape}
- drone count: ${report.swarmbox.summary.droneCount}
- flight distance: ${report.swarmbox.summary.flightDistance}
- mission duration: ${report.swarmbox.summary.missionDuration}
- average utilization rate: ${report.swarmbox.summary.averageUtilizationRate}

## MST-NF Metrics

- committed reservations: ${report.mstnf.committed}
- rejected: ${report.mstnf.rejected}
- absorbed duplicates: ${report.mstnf.absorbed}
- backend attempts: ${report.mstnf.backendAttempts}
- unsafe reservations: ${report.mstnf.unsafeReservations}

## Interpretation

- external collision fixture passed: ${report.interpretation.externalCollisionFixturePassed}
- SwarmBox-style result shape present: ${report.interpretation.swarmboxResultShapePresent}
- MST-NF unsafe reservations: ${report.interpretation.unsafeReservations}
`;
}

function compactSwarmBoxProjection(projection) {
  const droneIds = Object.keys(projection.workload_time).sort();
  const sampleDroneMetrics = Object.fromEntries(
    droneIds.slice(0, 5).map((droneId) => [
      droneId,
      {
        utilization_rate: projection.utilization_rate[droneId],
        idle_time: projection.idle_time[droneId],
        workload_time: projection.workload_time[droneId],
        workload_distance: projection.workload_distance[droneId]
      }
    ])
  );

  return {
    source: projection.source,
    config: projection.config,
    flight_distance: projection.flight_distance,
    mission_duration: projection.mission_duration,
    resultFieldTypes: Object.fromEntries(
      SWARMBOX_RESULT_FIELDS.map((field) => [field, typeof projection[field]])
    ),
    droneCount: droneIds.length,
    sampleDroneMetrics,
    mstnf_metrics: projection.mstnf_metrics
  };
}
