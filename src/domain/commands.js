export function swarmCommand({
  commandId,
  intentId,
  droneId,
  operation,
  sector,
  altitudeBand,
  timestampMs,
  priority = "survey",
  resources = { slots: 1 }
}) {
  return {
    type: "SWARM_COORDINATION",
    commandId,
    intentId,
    droneId,
    operation,
    sector,
    altitudeBand,
    timestampMs,
    priority,
    resources
  };
}
