# Acceptance Criteria

This repository is a third-party evaluation artifact / evaluation harness for
the MST-NF drone swarm consistency kernel. It is not a demo repository and not
a paper appendix. The purpose is to let an external reviewer independently
falsify or reproduce the claims.

## 1. Reproducible

Acceptance requirements:

- `npm run verify` completes in one command.
- Workloads use fixed deterministic seeds.
- The run emits:
  - `reports/latest-benchmark.md`
  - `reports/latest-seed-sweep.md`
  - `reports/latest-external-standard-check.md`
- The corresponding JSON reports are machine-readable.

Reviewer check:

```bash
npm run verify
```

## 2. Externally Anchored

Acceptance requirements:

- Crazyswarm2-style ellipsoid collision fixture is present.
- SwarmBox-style analyzer shape projection is present.
- External commits and source paths are recorded in
  `docs/EXTERNAL_SWARM_SOURCE_MAP.md`.

Reviewer check:

```bash
npm run external:check
```

## 3. Safety Bounded

Acceptance requirements:

- Not flight control.
- Not path planning.
- Not collision-avoidance certification.
- Not real drone control.
- No physical drone command path.
- No ROS, PX4, MAVLink, radio, autopilot, hardware, navigation, evasion,
  targeting, or payload logic is invoked.

Reviewer check:

- Inspect `BENCHMARK_NOTES.md`.
- Inspect `docs/THIRD_PARTY_REVIEW.md`.
- Inspect `src/adapters/` to confirm the adapters are in-process checks only.

## 4. Claim Measurable

Acceptance requirements:

- Useful reservations are preserved.
- Backend attempts are reduced.
- CAS conflicts are eliminated.
- Retries are eliminated.
- Duplicate backend attempts are eliminated.
- Priority inversions are eliminated.
- Replay divergence is `0`.
- Seed-sweep invariant failures are `[]`.

Reviewer check:

```bash
npm run artifact:assert
```

## 5. Third-Party Falsifiable

The artifact must fail review if any of these are observed:

- replay divergence is non-zero
- `invariantFailures` is non-empty
- unsafe reservations are greater than `0`
- MST-NF deconflicted external fixture collides
- SwarmBox-style analyzer shape is missing
- the safety boundary is crossed

Machine-gated checks are implemented in:

```text
src/benchmarks/assert-artifact.js
```
