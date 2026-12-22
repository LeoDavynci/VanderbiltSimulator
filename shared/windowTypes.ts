// The window types already made, so a building can reuse one instead of getting its own (the new-windows skill keeps this list).
// A key that is a painted window style (CONFIG.facadeStyles.window) replaces that painted window wherever a building has
// modeledWindows, at the size it is painted unless width and height cap it. The other types are placed by hand:
// featureWindows: [{ ...WINDOW_TYPES.stairGrid, u, w, y }], with width or height overridden after the spread where the photo differs.
import type { FeatureWindow } from "./buildingSpecs";

export type WindowType = Omit<FeatureWindow, "u" | "w" | "y" | "turn" | "axis" | "flip" | "width" | "height"> & { width?: number; height?: number };

export const WINDOW_TYPES = {
  // Painted styles
  punched: { width: 1.3, height: 2.05, columns: 1, profile: "sash" }, // plain sash: Warren, Moore, Kissam, EBI
  casement: { columns: 1, profile: "sash", glazing: "colonial" },
  sash: { columns: 1, profile: "sash", glazing: "colonial" },
  tall: { columns: 1, profile: "sash", glazing: "sash" },
  pair: { columns: 2, profile: "sash", trim: 0.08, glazing: "pane" },
  tri: { columns: 3, trimTone: "limestone", glazing: "sash" },
  triple: { columns: 3, profile: "sash", glazing: "pane" },
  trilight: { columns: 3, profile: "sash", transomFraction: 0.7, glazing: "pane" },
  quad: { columns: 4, profile: "sash", transomFraction: 0.72, glazing: "pane" },
  rect3: { columns: 3, profile: "sash", transomFraction: 0.72, glazing: "pane" },
  rect: { columns: 1, profile: "sash", glazing: "grid" },
  wide: { columns: 1, profile: "sash", glazing: "pane" },
  ribbon: { columns: 4, profile: "sash", trim: 0.08, glazing: "pane" },
  gothic: { columns: 2, arch: 1.0, glazing: "sash" },
  arch: { columns: 1, arch: 0.4, roundHead: true, glazing: "sash" },
  bensonArch: { columns: 1, arch: 0.65, roundHead: true, trimTone: "limestone", glazing: "sash" },
  bensonLow: { columns: 1, arch: 0.35, roundHead: true, trimTone: "limestone", glazing: "sash" },
  bigArch: { columns: 2, arch: 1.1, roundHead: true, glazing: "sash" },

  // Placed by hand
  pairedSash: { width: 2.15, height: 2.28, columns: 2, profile: "sash", trimTone: "limestone" }, // EBI, Warren
  ironSlim: { width: 0.96, height: 2.45, columns: 1, trimTone: "iron", transomFraction: 0.48 }, // EBI, dark metal, no stone
  ironArch: { width: 0.96, height: 2.45, columns: 1, trimTone: "iron", transomFraction: 0.48, arch: 0.52 }, // EBI, pointed
  lancetTriple: { width: 2.56, height: 3.51, columns: 3, profile: "tracery", lancets: true, diamondLights: true, arch: 1.34, trimTone: "limestone" }, // EBI, church style
  oriel: { width: 3.3, height: 2.85, columns: 3, depth: 0.68 }, // EBI, stands out from the wall
  stairGrid: { width: 3.48, height: 6.21, columns: 3, profile: "sash" }, // EBI, stairs and lounges over several floors
  gablePair: { width: 1.2, height: 2.3, columns: 1, depth: 0.22 }, // Warren, over the eave where gable brick would bury a flat one
  bronzeGlass: { width: 2.92, height: 2.35, columns: 2, trimTone: "garlandBronze", trim: 0.07, glazing: "pane" }, // Rand, plain panes in a thin dark metal frame, transomFraction for a cross bar
  lobbyGlass: { width: 3.45, height: 5, columns: 4, trimTone: "garlandMetal", trim: 0.08, transomFraction: [0.2, 0.4, 0.6, 0.82], glazing: "pane" }, // Sarratt lobby, a grey metal grid of big panes
  hallGlass: { width: 4.9, height: 4.36, columns: 3, depth: 0.09, clearGlass: true }, // Kissam, wide hall glazing
} as const satisfies Record<string, WindowType>;

/** The type that stands in for a painted window style, if one has been made. */
export const paintedType = (style: string): WindowType | undefined => (WINDOW_TYPES as Record<string, WindowType>)[style];
