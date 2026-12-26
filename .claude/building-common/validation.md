# Building validation

During iteration, use the smallest relevant test and re-render the affected views using [the rendering guide](rendering.md). Check shared behavior when changing reusable components. Compare baseline and updated views with identical camera, lighting, and scene settings.

After fixes, render the views needed to verify the changed area and any likely regressions. Reuse valid references. For scored work, give an independent checker the relevant rubric, final views and references. The outside uses the building-fit rubric, the inside the [interior rubric](../skills/interior-fit/rubric.md). Have the checker derive coverage from the evidence and inspect changed and neighboring areas for regressions. A third pass is optional when the updated visual score is below 90 and a concrete, evidence-backed fix within scope remains. Re-score after that pass and report what remains.

Regenerate `public/world/building-specs.json` with `npm run build:specs` when exterior spec inputs change, before verifying the new geometry. Once final code and status metadata are in place, run `npm test` and `npm run build` per the repository working agreement. Window conversions also run `npm run validate:buildings`. Report actual outcomes. Visual inspection, automated route checks, manual playability and laptop performance are separate checks.
