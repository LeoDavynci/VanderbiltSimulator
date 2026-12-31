// Paste into the browser pane javascript tool while a floor is open in the Ready viewer.
// Set BLDG and FLR first. Sends vector geometry plus the room list to the local receiver (recv.mjs).
// Keep layer 0 strokes for reading labels and door-sized arcs for extracting swings. Does not read or send any auth token.
const BLDG = "296", FLR = "2", FAC = "MAIN", REGION = "VU";
const w = document.querySelector("iframe").contentWindow;
const m = w.NOP_VIEWER.model, fl = m.getFragmentList(), P = w.Autodesk.Viewing.Private;
const DOOR_R = [0.055, 0.12]; // sheet units: set to 0.6 and 1.3 m divided by the sheet scale (EBI floor 2: 10.984 m per unit)
const L = [], C = [], E = [], r2 = (v) => Math.round(v * 1e5) / 1e5;
for (let f = 0; f < fl.getCount(); f++) {
  const g = fl.getGeometry(f);
  if (!g) continue;
  const r = new P.VertexBufferReader(g);
  let cur = 0;
  const meta = () => [r.getLayerIndexAt(cur), r.getColorAt(cur) | 0, r.getDbIdAt(cur) | 0];
  // The filter of enumGeoms gets an object id in viewer 7.97, not a vertex, so take the vertex from the decoder.
  const decode = r.decodeByType;
  r.decodeByType = function (type, i, ...rest) { cur = i; return decode.call(this, type, i, ...rest); };
  r.enumGeoms(null, {
    onLineSegment: (x1, y1, x2, y2) => L.push([r2(x1), r2(y1), r2(x2), r2(y2), ...meta()]),
    onCircularArc: (cx, cy, s, e, rad) => (r.getLayerIndexAt(cur) !== 0 || (rad > DOOR_R[0] && rad < DOOR_R[1])) && C.push([r2(cx), r2(cy), r2(s), r2(e), r2(rad), ...meta()]),
    onEllipticalArc: (cx, cy, s, e, maj, min, tilt) => E.push([r2(cx), r2(cy), r2(s), r2(e), r2(maj), r2(min), r2(tilt), ...meta()]),
    onOneTriangle: () => {}, onTexQuad: () => {},
  });
}
// CAD layer name per object (A-DOOR, A-WALL-EXTR, ...). Viewer layer numbers differ per drawing, names do not.
const ids = [...new Set([...L, ...C, ...E].map((r) => r[r.length - 1]))].filter((x) => x > 0);
const cad = {};
for (let i = 0; i < ids.length; i += 1500) {
  const props = await new Promise((res, rej) => m.getBulkProperties(ids.slice(i, i + 1500), { propFilter: ["Layer"] }, res, rej));
  for (const p of props) { const l = p.properties.find((q) => q.displayName === "Layer"); cad[p.dbId] = l ? l.displayValue : "?"; }
}
const q = `regionCode=${REGION}&facId=${FAC}&bldg=${BLDG}&flrId=${FLR}&groupBy=LOC_STATUS`;
const locs = await fetch(`/ready/api/v1/aim/forge/spaceAnalysisLocations?${q}`, { credentials: "same-origin" }).then((r) => r.json());
const geometryIds = new Set(ids);
let externalIds;
try {
  const mapping = await new Promise((resolve, reject) => m.getExternalIdMapping(resolve, reject));
  externalIds = Object.fromEntries(Object.entries(mapping).filter(([, dbId]) => geometryIds.has(dbId)));
} catch (error) {
  console.warn("Viewer external IDs unavailable", error);
}
const locationQuery = { regionCode: REGION, facId: FAC, bldg: BLDG, flrId: FLR };
const body = JSON.stringify({ units: m.getUnitString(), bbox: m.getBoundingBox(), lines: L, arcs: C, ell: E, locs, cad, externalIds, locationQuery });
// no-cors: the receiver cannot answer a CORS preflight, an opaque POST still arrives.
await fetch("http://127.0.0.1:8765/", { method: "POST", body, mode: "no-cors" });
({ lines: L.length, arcs: C.length, ell: E.length, externalIds: Object.keys(externalIds ?? {}).length, bytes: body.length });
