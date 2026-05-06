# External Swarm Source Map

This workstream uses external swarm projects as standards, not as deployable
flight-control dependencies. The adapter checks are safe in-process checks: no
ROS, PX4, radio, autopilot, hardware, navigation, evasion, targeting, or
physical-drone command path is invoked.

## Crazyswarm2

- Source inspected: `IMRCLab/crazyswarm2`
- Commit inspected: `1b75fa88cbcdda8d500bf6f1f01d4ce1d5178342`
- CI standard inspected: `.github/workflows/systemtests_sim.yml`
- Collision tests inspected:
  `ros_ws/src/crazyswarm/scripts/test_collisionAvoidance.py`
- Collision utility inspected: `crazyflie_py/crazyflie_py/util.py`

The adapter mirrors the Crazyswarm2 ellipsoid collision convention used by the
simulation collision tests:

- radii: `[0.125, 0.125, 0.375]`
- scaled ellipsoid collision threshold: `< 1.97`
- control fixture: two drones crossing directly without avoidance must collide
- treatment fixture: MST-NF deconflicts the same crossing as a canonical
  control-plane decision, then the projected trace must not collide

This is the strict external safety shape we use for the next swarm benchmark.

## SwarmBox

- Source inspected: `postech-compsec/swarmbox`
- Commit inspected: `45fce53410e415231b81cee202c9ec687ff410c4`
- Runner inspected: `swarmbox_ws/run/execute.py`
- Analyzer inspected: `swarmbox_ws/analysis/plotter.py`

SwarmBox is useful as an artifact/analyzer target. Its runner launches a full
PX4/ROS workflow and its analyzer writes `results.json`. The MST-NF adapter
does not run PX4 or ROS; it projects committed semantic decisions into the
same top-level result shape used by the analyzer:

- `config`
- `flight_distance`
- `mission_duration`
- `utilization_rate`
- `idle_time`
- `workload_time`
- `workload_distance`

## Decision

Crazyswarm2 is the primary external acceptance standard for this workstream
because its simulation tests directly encode collision/no-collision invariants.
SwarmBox is the reporting/analyzer target because it gives a recognized
artifact-style result shape for swarm experiments.

The MST-NF claim under this external map is narrow:

> MST-NF turns noisy swarm coordination/admission traffic into canonical
> airspace decisions and structured residues, then projects those decisions
> through external collision and analyzer standards without invoking physical
> flight control.
