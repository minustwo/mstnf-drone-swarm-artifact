# MST-NF Drone Swarm Coordination Seed Sweep

This benchmark is a safe in-process swarm coordination simulation. It is not a flight-control system and must not be used to control physical drones.

## Setup

- seeds: `3, 5, 8, 13, 21, 34, 55, 89`
- total commands per seed: 150000
- duplicate rate: 0.06
- retry rate: 0.09

## Per-Seed Results

| seed | baseline commits | MST-NF commits | baseline attempts | MST-NF attempts | attempt ratio | CAS eliminated | inversions eliminated | priority score gain | replay divergence |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 3 | 52317 | 52317 | 566735 | 52317 | 10.833 | 416735 | 27308 | 71891 | 0 |
| 5 | 52265 | 52265 | 567581 | 52265 | 10.86 | 417581 | 27347 | 72177 | 0 |
| 8 | 52467 | 52467 | 566436 | 52467 | 10.796 | 416436 | 26943 | 71189 | 0 |
| 13 | 52533 | 52533 | 566607 | 52533 | 10.786 | 416607 | 27274 | 72279 | 0 |
| 21 | 52492 | 52492 | 566585 | 52492 | 10.794 | 416585 | 27202 | 72018 | 0 |
| 34 | 52279 | 52279 | 567411 | 52279 | 10.854 | 417411 | 27351 | 72228 | 0 |
| 55 | 52477 | 52477 | 567197 | 52477 | 10.808 | 417197 | 27037 | 70389 | 0 |
| 89 | 52323 | 52323 | 566814 | 52323 | 10.833 | 416814 | 27593 | 72624 | 0 |

## Aggregates

```json
{
  "committedDelta": {
    "min": 0,
    "median": 0,
    "mean": 0,
    "max": 0
  },
  "backendAttemptReduction": {
    "min": 513969,
    "median": 514454.5,
    "mean": 514526.625,
    "max": 515316
  },
  "backendAttemptReductionRatio": {
    "min": 10.786,
    "median": 10.821,
    "mean": 10.82,
    "max": 10.86
  },
  "casConflictsEliminated": {
    "min": 416436,
    "median": 416774.5,
    "mean": 416920.75,
    "max": 417581
  },
  "retriesEliminated": {
    "min": 416436,
    "median": 416774.5,
    "mean": 416920.75,
    "max": 417581
  },
  "duplicateBackendAttemptsEliminated": {
    "min": 96135,
    "median": 97282,
    "mean": 97160,
    "max": 97635
  },
  "priorityInversionsEliminated": {
    "min": 26943,
    "median": 27291,
    "mean": 27256.875,
    "max": 27593
  },
  "rejectedAfterWorkEliminated": {
    "min": 74895,
    "median": 75048,
    "mean": 75067.375,
    "max": 75323
  },
  "priorityScoreGain": {
    "min": 70389,
    "median": 72097.5,
    "mean": 71849.375,
    "max": 72624
  },
  "costPerUsefulCommitReduction": {
    "min": 9.786,
    "median": 9.82,
    "mean": 9.82,
    "max": 9.86
  },
  "replayDivergenceCount": 0,
  "invariantFailures": []
}
```

## Reading

Across all seeds, MST-NF preserves useful airspace reservation count while
canonicalizing noisy swarm coordination traffic into deterministic
sector/altitude/window decisions. Replay divergence must remain zero.
