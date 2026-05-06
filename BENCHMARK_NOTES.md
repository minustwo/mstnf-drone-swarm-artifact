# Benchmark Notes

This benchmark is part of a Layer B third-party evaluation artifact /
evaluation harness for MST-NF swarm coordination/admission semantics. It is an
in-process drone-swarm coordination simulation. It is not a flight-control
system and must not be used to control physical drones.

Boundary clauses:

- No real autopilot, MAVLink, PX4, ArduPilot, ROS, radio, GPS, perception, or
  route-planning integration.
- No physical swarm control, navigation, evasion, targeting, or payload logic.
- `baseline-cas-swarm` is one control: arrival-order airspace admission,
  optimistic counters, 4 retries, and 128 logical workers.
- `mst-nf-swarm` is one semantic implementation: canonical
  `sector:altitudeBand:window` lanes, priority normalization, and duplicate
  intent absorption.
- `backendAttempts / max(committed, 1)` is the cost-per-useful-reservation
  metric.
- Seed sweep gives synthetic variance across eight deterministic workloads.
- External swarm checks mirror selected Crazyswarm2 collision-test semantics and
  SwarmBox analyzer result fields, but still run only as in-process adapters.

Primary invariants:

- same useful reservation count
- MST-NF CAS conflicts = 0
- MST-NF retries = 0
- MST-NF duplicate backend attempts = 0
- MST-NF priority inversions = 0
- MST-NF unsafe reservations = 0
- replay divergence = 0
- Crazyswarm2-style uncoordinated crossing collides
- Crazyswarm2-style MST-NF deconflicted crossing has zero collisions
- SwarmBox-style result shape is present
