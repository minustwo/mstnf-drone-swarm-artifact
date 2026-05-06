# MST-NF Drone Swarm Evaluation Harness

This repository is a Layer B third-party evaluation artifact for the MST-NF
drone swarm consistency kernel. It is an evaluation harness, not a demo
repository and not a paper appendix.

Its purpose is to let an external reviewer independently verify or falsify the
claim by cloning the repository, running `npm run verify`, inspecting the
generated reports, checking the external-standard adapters, and confirming that
the safety boundary has not been crossed.

This is a safe, in-process swarm coordination/admission benchmark. It does not
implement real flight control, path planning, collision-avoidance
certification, navigation, evasion, targeting, hardware integration, real drone
control, or deployable drone behavior.

The simulated control-plane problem is:

```text
sector:altitudeBand:timeWindow
```

Many drones concurrently submit mission and airspace-intent commands, but each
canonical airspace lane has limited safe capacity. The benchmark compares:

- `baseline-cas-swarm`: arrival-order admission, optimistic airspace counters,
  retries, duplicate backend work, and priority inversions.
- `mst-nf-swarm`: canonical airspace lanes, priority normalization, duplicate
  intent absorption, and structured residue for unsafe/conflicting requests.

The useful claim:

> MST-NF turns noisy swarm coordination traffic into canonical airspace
> decisions and structured residues, preserving useful reservations while
> eliminating retry contention, duplicate backend attempts, and priority
> inversions.

## Run

```bash
npm test
npm run bench
npm run bench:sweep
npm run external:check
npm run artifact:assert
npm run verify
```

Reports are written to `reports/`.

For third-party reproduction, run:

```bash
./scripts/reproduce.sh
```

The third-party review package is documented in:

- `docs/ACCEPTANCE_CRITERIA.md`
- `docs/RELEASE_LEDGER.md`
- `docs/REPRODUCIBILITY.md`
- `docs/THIRD_PARTY_REVIEW.md`
- `docs/SUBMISSION_NOTE.md`
- `docs/EXTERNAL_SWARM_SOURCE_MAP.md`

`npm run external:check` adds a stricter external-standard pass:

- mirrors the Crazyswarm2 simulated ellipsoid collision test convention
  (`[0.125, 0.125, 0.375]`, scaled collision threshold `< 1.97`)
- verifies an uncoordinated crossing collides while an MST-NF deconflicted
  crossing does not
- projects MST-NF decisions into the top-level SwarmBox `results.json` field
  shape documented in `docs/EXTERNAL_SWARM_SOURCE_MAP.md`

## Acceptance Criteria

This artifact is considered review-ready only if:

- `npm run verify` completes in one command with fixed seeds
- `reports/latest-benchmark.md`, `reports/latest-seed-sweep.md`, and
  `reports/latest-external-standard-check.md` are regenerated
- Crazyswarm2-style and SwarmBox-style external adapters are present
- useful reservations are preserved while backend attempts are reduced
- CAS conflicts, retries, duplicate backend attempts, and priority inversions
  are eliminated in the MST-NF treatment
- replay divergence is `0`
- seed-sweep `invariantFailures` is `[]`
- unsafe reservations are `0`
- the MST-NF deconflicted external fixture does not collide
- the SwarmBox-style analyzer shape is present
