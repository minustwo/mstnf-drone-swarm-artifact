# Third-Party Review Guide

This document is intended for maintainers or researchers reviewing the artifact
independently. The repository is a third-party evaluation artifact /
evaluation harness, not a demo repository and not a paper appendix.

## What This Artifact Claims

MST-NF can act as a semantic consistency kernel for high-concurrency swarm
coordination/admission traffic. In this artifact it canonicalizes requests by:

```text
sector:altitudeBand:timeWindow
```

It preserves the useful reservation count while eliminating retry contention,
duplicate backend attempts, and priority inversions in the simulated control
plane.

## What This Artifact Does Not Claim

- It is not a flight-control system.
- It is not an autopilot, planner, controller, perception stack, or collision
  avoidance implementation for real vehicles.
- It does not benchmark Crazyswarm2 or SwarmBox production systems.
- It does not run ROS, PX4, MAVLink, Gazebo, radio links, or hardware.
- It does not prove production-realistic latency or throughput.

## Acceptance Criteria

The artifact should be reviewed against five criteria:

1. Reproducible
   - `npm run verify` runs the full artifact.
   - Seeds are fixed.
   - Benchmark, seed-sweep, and external-standard reports are generated.
2. Externally anchored
   - Crazyswarm2-style ellipsoid collision fixture is present.
   - SwarmBox-style analyzer shape projection is present.
   - External commits and source paths are recorded.
3. Safety bounded
   - Not flight control.
   - Not path planning.
   - Not collision-avoidance certification.
   - Not real drone control.
   - No physical drone command path.
4. Claim measurable
   - Useful reservations are preserved.
   - Backend attempts are reduced.
   - CAS conflicts, retries, duplicate backend attempts, and priority
     inversions are eliminated.
   - Replay divergence is `0`.
   - `invariantFailures = []`.
5. Third-party falsifiable
   - Non-zero replay divergence is a failure.
   - Any invariant failure is a failure.
   - Unsafe reservations greater than `0` is a failure.
   - MST-NF deconflicted external fixture collision is a failure.
   - Missing analyzer shape is a failure.

## External Standards Used

Crazyswarm2 is used as the collision/no-collision acceptance shape:

- ellipsoid radii: `[0.125, 0.125, 0.375]`
- scaled collision threshold: `< 1.97`
- uncoordinated crossing must collide
- MST-NF deconflicted crossing must not collide

SwarmBox is used as the analyzer/reporting shape:

- `config`
- `flight_distance`
- `mission_duration`
- `utilization_rate`
- `idle_time`
- `workload_time`
- `workload_distance`

See `docs/EXTERNAL_SWARM_SOURCE_MAP.md` for exact source paths and inspected
commits.

## Suggested Review Procedure

1. Inspect the boundary clauses in `BENCHMARK_NOTES.md`.
2. Inspect the source mapping in `docs/EXTERNAL_SWARM_SOURCE_MAP.md`.
3. Run `./scripts/reproduce.sh`.
4. Confirm that `npm run artifact:assert` passes.
5. Inspect `reports/latest-external-standard-check.md`.
6. Check whether the Crazyswarm2 and SwarmBox mappings are fair.
7. Report any mismatch between the external projects' semantics and the adapter
   interpretation.

## Review Questions

- Is the Crazyswarm2 ellipsoid collision fixture mapped faithfully enough for a
  control-plane benchmark?
- Is the SwarmBox analyzer field projection useful for artifact comparison, or
  should additional fields be included?
- Are the benchmark boundary clauses strict enough to prevent confusing this
  artifact with flight control?
- Are the baseline CAS control assumptions clear and sufficiently narrow?
- Which external simulator or benchmark runner should be used next for an
  independent reproduction?

## Independent Result Template

```text
Reviewer:
Machine / OS:
Node version:
Commit tested:
Command run: ./scripts/reproduce.sh

Result:
- npm test:
- npm run bench:
- npm run bench:sweep:
- npm run external:check:
- npm run artifact:assert:

Observed main backend-attempt ratio:
Observed seed median backend-attempt ratio:
Crazyswarm2 fixture passed:
SwarmBox result shape present:
Notes:
```
