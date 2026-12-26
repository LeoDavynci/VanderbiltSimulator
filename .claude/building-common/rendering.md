# Matched views

Run from the repo root. Use one render job at a time because the browser port and clean batch manifest are shared. Use the existing GPU launcher and verify the renderer log. Keep all outputs under ignored `tests/e2e/out/`. Never commit sheets containing private images.

## Exterior

After changing a fit, run `npm run build:specs` before rendering. Use the same slug and options for before and after. Save the baseline **before editing**, once per scope. A new before replaces that baseline.

```bash
npm run fit:render -- baker-building before ne top
npm run fit:render -- baker-building after ne top
npm run fit:render -- baker-building review ne top --overlay
```

- Omit camera suffixes for the full set. Use exact suffixes such as `ne`, `w1` or `photo1`. During iteration use the roof and relevant corners for roof work, the affected facade and close-up for trim, or an approach, side view and landing for stairs. Capture a neighboring unchanged view to catch regressions.
- `--views=file.json` uses a private array of View objects with names `fit-<slug>-<suffix>`. Use this for nonstandard cameras. After rejects missing or moved baseline cameras.
- `review` resolves references from the private pairs.json. Check for empty left panels. The optional overlay adds a blend and an edge comparison. Check camera alignment, aspect ratio, occlusion and imagery age before interpreting offsets. Edges include trees, shadows and texture.
- `after` shows saved renders on the left and new ones on the right. Inspect unexpected pixel changes in unaffected views. The logged percentage counts pixels whose mean absolute RGB difference exceeds 25 at 1280 by 720. It is a review aid, never a visual score.
- For windows, append `--windows` to before and after. The default captures four straight facades at 13 and 21.5 hours. Explicit suffixes narrow the selection. See [geometry snapshots](window-costs.md). Use `npm run windows:catalog` to compare existing types.
- Review the full relevant set after the final edit. For a scored fit compare the current model against the real references. Keep the final before/after sheets separate from that score.

## Interior

```bash
npx tsx tests/e2e/interiorShots.ts cookOut --before --shots=1-top,1-room1-
npx tsx tests/e2e/interiorShots.ts cookOut --after
```

Choose shot prefixes from the plan floor IDs, or `f1-` etc. for a handwritten interior. Omit the filter to save every camera. After replays the saved cameras even if geometry moved. Run a normal unfiltered pass as well to verify new rooms and changed routes. Open the resulting `sheet-int-*` files.

## Failed or partial runs

A clean batch is valid only after it succeeds. The sheet command rejects a camera absent from the last successful batch or a changed render file. Re-render the desired set together. If ground is missing, retry with `SETTLE_MS=1500` and inspect again.
