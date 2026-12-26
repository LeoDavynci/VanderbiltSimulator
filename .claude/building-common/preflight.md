# Building preflight

Work on a branch based on current main under the repository working agreement. Preserve existing edits and private references. Resolve the building before choosing a workflow.

1. Run `npm run building -- "<name, slug or OSM id>"`. Resolve ambiguous matches by OSM id. The report uses generated world data and inventories status, reports, registered plans, local references and cameras. Confirm ownership in source, especially if generated specs are stale.
2. Check `LANDMARKS` in `shared/buildingSpecs.ts` and `REVIEWED_FITS` in `shared/reviewedFits.ts` by OSM id. Follow the registration or recipe to the owning file. Check `shared/interiors/index.ts` for plans and `src/systems/buildingAccess.ts` for custom interiors. Use the fit source to decide whether a building is already fitted. Record its canonical name, OSM id, owning files, fit and interior slugs, and view prefix. Status and report slugs may cover several buildings.
3. Choose a fresh fit, scoped exterior refinement, interior, or window conversion based on the request and the resolved implementation. Consult the [reusable parts catalog](../skills/building-fit/parts.md) before adding geometry helpers.
4. Follow [reference handling](references.md). For numeric comparisons with recorded coordinates, run `npm run measure -- data/reference/<slug>`.

For unattended work, continue on evidence-backed items. Number unresolved ambiguities with location, evidence, options, and impact. Defer guesses about exits, circulation, or access and report any missing private evidence or calibration that blocks a deliverable. Record reversible assumptions.
