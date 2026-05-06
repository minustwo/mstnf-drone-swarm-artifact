# MST-NF Drone Swarm Coordination Kernel

This is a safe, in-process swarm coordination benchmark. It does not implement
real flight control, navigation, evasion, targeting, hardware integration, or
deployable drone behavior.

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
