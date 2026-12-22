// Only retired OSM objects, never names or coordinates: new buildings can reuse a site.
// Sources and scope: docs/fit-reports/campus-sites.md.
export const DEMOLISHED: ReadonlyMap<string, string> = new Map([
  ["way/544597260", "Community Partnership House"],
  // Centennial Park, docs/centennial-park.md: gone from Google Earth's October 2025 flight and the 2026 plans.
  ["way/490448785", "Centennial Event Shelter"],
  ["way/628221725", "Gunboat Tennessee Monument (a concrete ship prow, drawn by src/world/centennialMonuments.ts)"],
]);
