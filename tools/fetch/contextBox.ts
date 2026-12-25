// The wider area (south, west, north, east in degrees) drawn on the full map and as the far city: 3.6 km each way from the origin.
export const CONTEXT_BBOX = { s: 36.1158, w: -86.8429, n: 36.1806, e: -86.7627 };
/** What the campus and road fetches cover: everything with ground under it. tools/python/lidar.py keeps the same box. */
export const BBOX = { s: 36.133, w: -86.819, n: 36.155, e: -86.794 }; // expanded west/north to encompass all of Centennial Park
