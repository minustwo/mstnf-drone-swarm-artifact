# MST-NF Drone Swarm External Standard Check

Safe in-process adapter check only: no ROS, PX4, radio, hardware, autopilot, or flight-control command path.

## External Sources

- Crazyswarm2: `IMRCLab/crazyswarm2` at `1b75fa88cbcdda8d500bf6f1f01d4ce1d5178342`
- Crazyswarm2 collision utility: `crazyflie_py/crazyflie_py/util.py`
- Crazyswarm2 collision tests: `ros_ws/src/crazyswarm/scripts/test_collisionAvoidance.py`
- Crazyswarm2 sim workflow: `.github/workflows/systemtests_sim.yml`
- SwarmBox: `postech-compsec/swarmbox` at `45fce53410e415231b81cee202c9ec687ff410c4`
- SwarmBox runner: `swarmbox_ws/run/execute.py`
- SwarmBox analyzer: `swarmbox_ws/analysis/plotter.py`

## Crazyswarm2-Style Collision Standard

- ellipsoid radii: `[0.125,0.125,0.375]`
- uncoordinated crossing collides: true
- uncoordinated first collision: `{"t":2.2,"pairs":[{"left":0,"right":1,"scaledDistance":1.92}]}`
- MST-NF deconflicted crossing collides: false
- MST-NF minimum scaled distance: 6.4
- fixture passed: true

## SwarmBox-Style Analyzer Projection

- required result fields: `["config","flight_distance","mission_duration","utilization_rate","idle_time","workload_time","workload_distance"]`
- required shape present: true
- drone count: 11869
- flight distance: 53323.3
- mission duration: 15.95
- average utilization rate: 26.19471

## MST-NF Metrics

- committed reservations: 52468
- rejected: 75017
- absorbed duplicates: 22515
- backend attempts: 52468
- unsafe reservations: 0

## Interpretation

- external collision fixture passed: true
- SwarmBox-style result shape present: true
- MST-NF unsafe reservations: 0
