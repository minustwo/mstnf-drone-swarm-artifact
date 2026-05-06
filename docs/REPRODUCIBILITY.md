# Reproducibility

This artifact is a Layer B third-party evaluation artifact / evaluation
harness for swarm coordination/admission semantics. It is not a demo
repository. It does not invoke ROS, PX4, MAVLink, radio links, autopilots,
hardware, navigation, evasion, targeting, or physical-drone command paths.

## Environment

- Node.js `>=20`
- npm bundled with Node.js
- No package install is required; the artifact uses only Node.js built-ins.

## One-Command Reproduction

From this directory:

```bash
./scripts/reproduce.sh
```

Equivalent explicit command:

```bash
npm run verify
```

`npm run verify` executes:

```bash
npm test
npm run bench
npm run bench:sweep
npm run external:check
npm run artifact:assert
```

## Outputs

The commands regenerate:

- `reports/latest-benchmark.md`
- `reports/latest-benchmark.json`
- `reports/latest-seed-sweep.md`
- `reports/latest-seed-sweep.json`
- `reports/latest-external-standard-check.md`
- `reports/latest-external-standard-check.json`

## Machine Gates

`npm run artifact:assert` reads the regenerated JSON reports and fails if any
of these gates fail:

- same useful reservation count as the baseline control
- MST-NF CAS conflicts = `0`
- MST-NF retries = `0`
- MST-NF duplicate backend attempts = `0`
- MST-NF priority inversions = `0`
- MST-NF unsafe reservations = `0`
- benchmark replay divergence = `0`
- seed-sweep replay divergence count = `0`
- seed-sweep invariant failures = `[]`
- Crazyswarm2-style uncoordinated crossing collides
- Crazyswarm2-style MST-NF deconflicted crossing does not collide
- SwarmBox-style result shape is present

See `docs/ACCEPTANCE_CRITERIA.md` for the full reviewer-facing acceptance
criteria.

## Expected Current Results

On the checked-in reports:

- main backend-attempt ratio: `10.81x`
- seed-sweep median backend-attempt ratio: `10.821x`
- Crazyswarm2-style fixture passed: `true`
- SwarmBox-style result shape present: `true`

Elapsed time and QPS fields may vary by machine. Attempt counts, replay hashes,
residue counts, and invariant pass/fail status should remain deterministic.
