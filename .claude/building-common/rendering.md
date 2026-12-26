# Matched views

Run from the repo root. Use the existing GPU launcher and verify the renderer log. Keep all outputs under ignored `tests/e2e/out/`. Never commit sheets containing private images.

## Several at once

Captures of different buildings can run side by side, inside and outside, from one checkout. Each run takes the first free port from 5199, keeps its own Vite cache and has its own batch record (`batch-<name>.json` in the output folder). Set `FIT_PORT` only when you need a fixed port.

- **Run two at once at most** on a 12 core laptop with 16 GB, and one when less than 12 GB is free. Memory is the limit: one capture needs 5 to 7 GB at its peak, and two saved only 7 to 20 percent of the time (96 s to 89 s for two interiors, 70 s to 56 s for an interior and an exterior).
- The same pictures cannot be captured twice at once: the second run stops and names the first.
- `sheet.ts` makes a sheet only from one finished batch, so do not mix views of two runs in one pairs file.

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

Choose shot prefixes from the plan floor IDs, or `f1-` etc. for a handwritten interior. Omit the filter to save every camera. After replays the saved cameras even if geometry moved. Run a normal unfiltered pass as well to verify new rooms and changed routes, with `--empty` for a scored review. Open the resulting `sheet-int-*` files.

## Failed or partial runs

A clean batch is valid only after it succeeds. Starting a run cancels every earlier batch that shares a picture with it, so after a failed run its old pictures no longer count. The sheet command rejects a missing camera, a changed render file and pictures from different batches. Re-render the desired set together. If ground is missing, retry with `SETTLE_MS=1500` and inspect again.
