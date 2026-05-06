# MST-NF Drone Swarm Coordination Benchmark

This benchmark is a safe in-process swarm coordination simulation. It is not a flight-control system and must not be used to control physical drones.

## Workload

- total commands: 150000
- sectors: `{"urban-core":116903,"corridor-a":18789,"no-fly-test":2290,"rural-grid":12018}`
- altitude bands: `{"low":110585,"high":6732,"mid":32683}`
- priorities: `{"inspection":31723,"survey":69649,"routine":20993,"safety":11889,"medical":12207,"emergency":3539}`
- operations: `{"reserveAirspace":88039,"retryReserve":12960,"handoff":1576,"duplicateReserve":8658,"assignSurvey":27955,"deconflict":4645,"returnHome":4254,"emergencyLand":1913}`

## Results

| metric | baseline CAS swarm | MST-NF swarm kernel |
|---|---:|---:|
| committed useful reservations | 52468 | 52468 |
| rejected | 75017 | 75017 |
| absorbed duplicate intents | 22515 | 22515 |
| backend attempts | 567163 | 52468 |
| CAS conflicts | 417163 | 0 |
| retries | 417163 | 0 |
| duplicate backend attempts | 97274 | 0 |
| priority inversions | 27305 | 0 |
| rejected after backend work | 75017 | 0 |
| unsafe reservations | 0 | 0 |
| accepted priority score | 147230 | 219031 |
| cost / useful reservation | 10.81 | 1 |

## Residue

Baseline residue counts:

```json
{
  "clean": 52468,
  "geofence_conflict": 1596,
  "duplicate_intent": 22515,
  "airspace_conflict": 73421
}
```

MST-NF residue counts:

```json
{
  "duplicate_intent": 22515,
  "clean": 52468,
  "priority_protected": 73421,
  "geofence_conflict": 1596
}
```

## Replay

- replay hash A: `9ced24af`
- replay hash B: `9ced24af`
- replay divergence: 0

## Interpretation

- same useful reservations: true
- backend attempts reduced by 514695
- backend attempt ratio: 10.81x
- CAS conflicts eliminated: 417163
- retries eliminated: 417163
- duplicate backend attempts eliminated: 97274
- priority inversions eliminated: 27305
- accepted priority score gain: 71801
- MST-NF unsafe reservations: 0
