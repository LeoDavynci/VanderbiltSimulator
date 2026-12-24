// Only retired OSM objects, never names or coordinates: new buildings can reuse a site.
// Sources and scope: docs/fit-reports/campus-sites.md.
export const DEMOLISHED: ReadonlyMap<string, string> = new Map([
  ["way/544597260", "Community Partnership House"],
  // Not demolished: a second OSM record wrapping way/544597160, which drew the club twice in the same place.
  ["relation/7782343", "University Club of Nashville (duplicate record)"],
  // The unnamed block on the Peabody lawn between the Kennedy Center and Home Economics: open lawn, a disc golf course (user request).
  ["way/1073870766", "Unnamed block on the Peabody lawn"],
  // The old hospital block where the lobby and drop-off of the Jim Ayers Tower are now (satellite view, VUMC 2025 and 2026).
  ["way/370608817", "Hospital block on the Jim Ayers Tower site"],
  // Not a building: the blue awning at the south end of the VA hospital, drawn as an open roof by shared/fitVaMedicalCenter.ts.
  ["way/724187556", "VA hospital awning"],
  // Centennial Park, docs/centennial-park.md: gone from Google Earth's October 2025 flight and the 2026 plans.
  ["way/490448785", "Centennial Event Shelter"],
  ["way/628221725", "Gunboat Tennessee Monument (a concrete ship prow, drawn by src/world/centennialMonuments.ts)"],
]);

// Wings taken down from a building that otherwise stands: OSM corner numbers to drop, and the corners (building grid, degrees) put in their place.
export const TRIMMED: ReadonlyMap<string, { grid: number; drop: readonly [number, number]; add: readonly (readonly [number, number])[] }> = new Map([
  // Stevenson Center 6, the south tower of the complex, 2026. The low connectors east of it stay. docs/fit-reports/stevenson.md.
  ["way/544597163", { grid: 5.5, drop: [6, 10], add: [[-427.6, 108.1], [-396.1, 108.1], [-396.1, 101.1], [-395.1, 101.1], [-395.1, 93.7]] }],
]);
