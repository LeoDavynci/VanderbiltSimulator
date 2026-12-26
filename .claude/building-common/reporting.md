# Building reports

Record the building and scope, before/after evidence, checks and their outcomes, and unresolved items. Keep prior fit scores dated and identify the version each score describes.

- Coverage: report checked versus expected views, floors or features and identify any hidden or missing references.
- Visual fidelity: record the independent rubric score, judged points available and prior score when applicable.
- Playability: report which entrances, walking routes, stairs and elevators were checked, how they were checked, and what remains for manual verification. Record laptop performance separately.

Put numbered issues under `## Issues` or `## Still open` so building discovery can surface them. Use the same ID across passes.

1. **Location and evidence** (floor, facade or u/w position and reference). **Issue and correction** (measured discrepancy, planned fix or decision needed). **Status and verification** (fixed, deferred or blocked, with reason and check).

Use private evidence identifiers in public records. Add the source and license for shipped assets to `CREDITS.md`.

When the scoped work is finished, update [building status](../../docs/building-status/README.md) with the date and a push line describing the scope. Use the final score when re-scored, or preserve the prior score and end the line with `not re-scored`. Use `null` if there is no exterior score.

An interior has its own report, `docs/fit-reports/<status-slug>-interior.md`, named after the building's status file, and its own score, `interiorScore` on the place. Leave `interiorScore` out until the first review. A change inside does not touch `score`, and a change outside does not touch `interiorScore`.

Optional place fields `evidenceCoverage` and `playability` are short text backed by the report. Carry prior values forward only if they still apply.
