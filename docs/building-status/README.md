# Building status

The `/buildings` page shows which buildings have been worked on. It is built from
the `.json` files in this folder. A building is green when a file here lists it,
and the page updates when that file reaches `main` and the site deploys.

## When you finish a building

Add the file in the same branch as the work, only once the work is done.

1. Name it after the fit report: `docs/fit-reports/olin-hall.md` pairs with
   `docs/building-status/olin-hall.json`. With no report, use a short slug.
2. Fill it in:

```json
{
  "date": "2026-12-14",
  "places": [
    {
      "name": "Olin Hall",
      "buildings": ["way/461630341"],
      "score": 91,
      "pushes": ["Dec 14: fit/olin-hall"]
    }
  ]
}
```

- `buildings`: OSM ids, as in `public/world/buildings.json`.
- `score`: the validator's score of the finished model, after its fixes, or `null` if there is none. A push line
  that ends in "not re-scored" means the score is from before that push. Add `outOf` if
  the report did not score out of 100.
- `pushes`: one short line per push, with the date and branch or PR.
- `done`: optional boolean (defaults to `true`). Set `false` for initial/unfinished
  passes so the map shows them in amber instead of green.
- `evidenceCoverage`: optional short text describing what the reviewed evidence
  covers and where it has gaps. Record only coverage supported by the fit report.
- `playability`: optional short text describing verified in-game access or
  interactions and their limits. Omit it if playability has no recorded findings.
- The latest entry for a place supplies both optional fields. Carry them into a
  newer entry only if they still apply.
- One file can list several places. Use an empty list for a report that is not
  about a building.
- `interiorScore`: optional visual score out of 100 from
  `docs/fit-reports/<slug>-interior.md`. It is tracked separately from `score`
  and carried forward until a later review supplies a value.

To rework a building, edit its file: update `date` and `score` and add a push.

## Checks

`tests/unit/building-status.test.ts` fails when a fit report has no status file,
or when a building with hand-written massing or an interior is not listed. It
runs with `npm test` and on every pull request. It cannot tell that a small edit
to an automatic model happened, so record that here by hand.
