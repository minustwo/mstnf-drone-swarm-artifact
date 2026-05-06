export const SWARMBOX_SOURCE = Object.freeze({
  project: "postech-compsec/swarmbox",
  inspectedCommit: "45fce53410e415231b81cee202c9ec687ff410c4",
  runnerPath: "swarmbox_ws/run/execute.py",
  analyzerPath: "swarmbox_ws/analysis/plotter.py"
});

export const SWARMBOX_RESULT_FIELDS = Object.freeze([
  "config",
  "flight_distance",
  "mission_duration",
  "utilization_rate",
  "idle_time",
  "workload_time",
  "workload_distance"
]);

const OPERATION_DISTANCE_METERS = Object.freeze({
  emergencyLand: 0.45,
  returnHome: 0.75,
  deconflict: 0.9,
  reserveAirspace: 1.0,
  assignSurvey: 1.4,
  handoff: 1.15,
  retryReserve: 0.2,
  duplicateReserve: 0.05
});

const OPERATION_SECONDS = Object.freeze({
  emergencyLand: 0.7,
  returnHome: 1.0,
  deconflict: 0.8,
  reserveAirspace: 0.9,
  assignSurvey: 1.25,
  handoff: 1.1,
  retryReserve: 0.15,
  duplicateReserve: 0.05
});

export function projectSwarmBoxAnalyzerResults({
  decisions,
  metrics,
  config = "mstnf-drone-swarm-in-process"
}) {
  const committed = decisions.filter((decision) => decision.decision === "commit");
  const workloadDistance = {};
  const workloadTime = {};
  const windows = committed.map((decision) => parseWindow(decision.canonicalKey));

  for (const decision of committed) {
    const droneId = decision.droneId ?? "unknown";
    workloadDistance[droneId] = round(
      (workloadDistance[droneId] ?? 0) + distanceFor(decision.operation)
    );
    workloadTime[droneId] = round(
      (workloadTime[droneId] ?? 0) + secondsFor(decision.operation)
    );
  }

  const maxWorkloadTime = Object.values(workloadTime).reduce(
    (max, value) => Math.max(max, value),
    0
  );
  const missionDuration = round(Math.max(windowSpan(windows), maxWorkloadTime, 1));
  const utilizationRate = {};
  const idleTime = {};

  for (const droneId of Object.keys(workloadTime).sort()) {
    idleTime[droneId] = round(Math.max(0, missionDuration - workloadTime[droneId]));
    utilizationRate[droneId] = round((workloadTime[droneId] / missionDuration) * 100);
  }

  return {
    source: SWARMBOX_SOURCE,
    config,
    flight_distance: round(sum(Object.values(workloadDistance))),
    mission_duration: missionDuration,
    utilization_rate: utilizationRate,
    idle_time: idleTime,
    workload_time: workloadTime,
    workload_distance: workloadDistance,
    mstnf_metrics: {
      committed: metrics.committed,
      rejected: metrics.rejected,
      absorbed: metrics.absorbed,
      backendAttempts: metrics.backendAttempts,
      unsafeReservations: metrics.unsafeReservations,
      replayDigest: metrics.replayDigest
    }
  };
}

export function hasSwarmBoxResultShape(result) {
  return SWARMBOX_RESULT_FIELDS.every((field) => Object.hasOwn(result, field));
}

export function summarizeSwarmBoxProjection(result) {
  return {
    source: result.source,
    resultFields: SWARMBOX_RESULT_FIELDS,
    hasRequiredResultShape: hasSwarmBoxResultShape(result),
    flightDistance: result.flight_distance,
    missionDuration: result.mission_duration,
    droneCount: Object.keys(result.workload_time).length,
    averageUtilizationRate: round(
      average(Object.values(result.utilization_rate))
    )
  };
}

function distanceFor(operation) {
  return OPERATION_DISTANCE_METERS[operation] ?? 1.0;
}

function secondsFor(operation) {
  return OPERATION_SECONDS[operation] ?? 1.0;
}

function parseWindow(canonicalKey) {
  const parts = String(canonicalKey).split(":");
  const value = Number(parts[2]);
  return Number.isFinite(value) ? value : 0;
}

function windowSpan(windows) {
  if (windows.length === 0) return 1;
  return Math.max(...windows) - Math.min(...windows) + 1;
}

function sum(values) {
  return values.reduce((total, value) => total + value, 0);
}

function average(values) {
  if (values.length === 0) return 0;
  return sum(values) / values.length;
}

function round(value) {
  return Number(value.toFixed(6));
}
