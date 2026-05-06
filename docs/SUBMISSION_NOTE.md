# Submission Note Draft

This is a draft note for opening a discussion or issue with Crazyswarm2,
SwarmBox, or an independent artifact reviewer. It is intentionally framed as a
review request, not as an upstream merge request.

## Subject

Request for review: external semantic coordination benchmark using
Crazyswarm2/SwarmBox-inspired swarm standards

## Body

Hello,

We are preparing an independent benchmark artifact for a semantic consistency
kernel called MST-NF. The artifact is not a flight-control system and does not
invoke ROS, PX4, radio links, autopilots, hardware, or physical-drone command
paths.

The artifact tests a high-concurrency swarm coordination/admission problem:

```text
sector:altitudeBand:timeWindow
```

We used two external open-source projects as standards:

- Crazyswarm2 for the simulated ellipsoid collision/no-collision acceptance
  shape.
- SwarmBox for the analyzer/reporting result shape.

The current artifact checks:

- uncoordinated crossing collides under the Crazyswarm2-style ellipsoid rule
- MST-NF deconflicted crossing does not collide under the same rule
- SwarmBox-style top-level result fields are present
- replay divergence is zero
- MST-NF CAS conflicts, retries, duplicate backend attempts, priority
  inversions, and unsafe reservations are all zero in the semantic control
  plane

We are asking for review of the mapping, not asking to merge code upstream:

- Is the Crazyswarm2 collision fixture mapping fair for a control-plane
  benchmark?
- Is the SwarmBox analyzer field projection useful enough for artifact review?
- Are the boundary clauses clear enough to avoid confusion with flight control?
- Is there a better external simulation test we should target next?

Reproduction command:

```bash
./scripts/reproduce.sh
```

The key docs are:

- `docs/EXTERNAL_SWARM_SOURCE_MAP.md`
- `docs/REPRODUCIBILITY.md`
- `docs/THIRD_PARTY_REVIEW.md`
- `BENCHMARK_NOTES.md`

Thank you for any feedback on the benchmark mapping and review standards.
