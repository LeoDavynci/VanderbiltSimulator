// The wider area (south, west, north, east in degrees) behind the full map: about 1.8 km west and 1.3 km east of the playable area, down to 0.9 km south and 1.2 km north.
export const CONTEXT_BBOX = { s: 36.124, w: -86.823, n: 36.1626, e: -86.778 };
/** What the campus and road fetches cover: everything with ground under it. tools/python/lidar.py keeps the same box. */
export const BBOX = { s: 36.133, w: -86.819, n: 36.155, e: -86.794 }; // expanded west/north to encompass all of Centennial Park
