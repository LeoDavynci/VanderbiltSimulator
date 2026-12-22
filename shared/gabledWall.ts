// Flat masonry wall with a straight-sided pointed head on its openings and, with ridge, on its own top (opt-in Massing.gabledWalls,
// drawn by src/world/gabledWall.ts). Benton Chapel's south front and the Divinity School cloister use it. (u, w) is the middle of the
// front face, axis and flip pick the outward normal like FeatureWindow, heights are meters above the building base.
export interface GabledOpening {
  at: number; // middle of the opening along the wall from its centre, meters toward +w (axis "w": toward +u)
  width: number; y: number; shoulder: number; apex: number; // clear opening: sill, foot of the pointed head and its tip
  frame: number; // width of the stone trim round it
  proud: number; // how far the trim stands off the brick
  back?: { width: number; shoulder: number; apex: number }; // smaller outline at the back of the wall, for splayed stone reveals
}
export interface GabledWall {
  u: number; w: number; axis?: "u" | "w"; flip?: boolean;
  width: number; y0: number; eave: number; ridge?: number; // ridge: tip height of the wall top, else it is level at eave
  thick: number; // the wall runs this far back from its front face
  facade: string; // masonry wall kind of the faces
  coping?: number; // thickness of a stone coping along the top
  openings: GabledOpening[];
  open?: true; // the openings go right through, so the back face is drawn too
}
