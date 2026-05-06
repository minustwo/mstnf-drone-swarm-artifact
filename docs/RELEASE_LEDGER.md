# Release Ledger

This ledger records the public artifact status by evaluation layer. It is not a
feature roadmap and not a marketing checklist.

| Artifact | Layer | Status | Scope | Reproducible | Externally anchored | Production claim |
|---|---|---|---|---|---|---|
| Drone swarm consistency kernel | B | Third-party evaluation artifact: public repo + `npm run verify` + benchmark / seed sweep / external-standard reports | Safe in-process swarm coordination/admission evaluation harness. Tests MST-NF semantic compression on `sector:altitudeBand:timeWindow` reservation traffic, with Crazyswarm2-style collision fixture and SwarmBox-style analyzer projection. Not flight control, not path planning, not real drone control, not a production benchmark of Crazyswarm2 or SwarmBox. | yes | yes | no |

Layer B means the artifact is intended for independent reproduction and
reviewer falsification:

- clone the repository
- run `npm run verify`
- inspect generated reports
- inspect external-standard adapters
- confirm `invariantFailures = []`
- confirm replay divergence is `0`
- confirm the safety boundary is not crossed
