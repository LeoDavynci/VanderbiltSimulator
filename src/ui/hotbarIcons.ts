import type { RideModel } from "../player/rideFit";
import type { SlotId } from "./hotbarMath";

// Slot icons, drawn on a 24 by 24 grid with a round stroke. Original line art for this game, no outside asset.
type Shape = readonly ["path", string] | readonly ["circle", number, number, number] | readonly ["rect", number, number, number, number, number];

export type IconId = SlotId | RideModel | "map" | "meteor" | "stopwatch" | "basketball" | "football" | "disc"; // the last four head the map's leaderboards

export const ICONS: Record<IconId, readonly Shape[]> = {
  walk: [["circle", 12, 4.2, 2], ["path", "M12 7.2v6.3M12 9.4l-3.6 3M12 9.4l3.6 2.6M12 13.5l-3.2 7M12 13.5l3.6 3.4-1.2 4"]],
  bike: [["circle", 5.8, 16.5, 3.6], ["circle", 18.2, 16.5, 3.6], ["path", "M5.8 16.5L10.5 9h4.7l3 7.5M10.5 9l2.8 7.5H5.8M15.2 9l-1-2.8h2.5"]],
  squirrel: [["circle", 6, 9.4, 2.1], ["path", "M5.1 7.5L4.8 5.2l1.9 1.2M5.9 11.5C6.6 12.7 7.6 13.2 8.8 13.2M6 14.7a4.5 2.9 0 1 0 9 0 4.5 2.9 0 1 0-9 0M6.9 17.2v3M9.3 17.6v2.6M11.8 17.6v2.6M14.1 16.9v3.3M15.1 14.2C20.8 15.2 22.6 8.8 19 5.5 17.6 4.3 15.7 5.2 16.3 7"]],
  car: [["circle", 7.4, 16.6, 1.9], ["circle", 16.6, 16.6, 1.9], ["path", "M3.4 16.6v-4.2l2.2-4.2h8.6l3.9 4.2h2.5v4.2h-2.2M9.2 16.6h5.5M3.4 16.6h2.1M8.2 8.2l-.9 4.2h9.3M12.4 8.2v4.2"]],
  scooter: [["circle", 5.6, 18, 2.4], ["circle", 18.8, 18, 2.4], ["path", "M5.6 18h13.2M8 15.6h8.2M16.6 18L14.9 4.8h3"]],
  roadBike: [["circle", 5.6, 16.4, 3.9], ["circle", 18.4, 16.4, 3.9], ["path", "M5.6 16.4L9.4 8.2 16 7.8 12.2 16.4H5.6M9.4 8.2l2.8 8.2M7.4 6.8h3.8M9.4 8.2l-.4-1.4M18.4 16.4L15.6 6.4h3.2c2.2 0 2 3.2-.4 3"]],
  mountainBike: [["circle", 5.4, 16.2, 4.2], ["circle", 18.6, 16.2, 4.2], ["circle", 5.4, 16.2, 1.7], ["circle", 18.6, 16.2, 1.7], ["path", "M5.4 16.2L9.8 11l6-2.6L12 16.2H5.4M9.8 11L12 16.2M7.8 8.4h3.8M9.8 11V8.4M18.6 16.2L15 5.8M13 5.4h5"]],
  cruiser: [["circle", 5.8, 16.6, 3.6], ["circle", 18.4, 16.6, 3.6], ["path", "M5.8 16.6C6.6 11.6 12 12.8 15.8 9.4M9.6 9.6l2 7H5.8M11.6 16.6c.4-3 2-5.4 4.2-7.2M7.6 9.2h4.2M18.4 16.6L15 5.2c-2-.6-3.4.2-3.8 1.8M17.6 9.6h4v-2.8h-4z"]],
  bmx: [["circle", 6, 17.4, 2.9], ["circle", 18, 17.4, 2.9], ["path", "M6 17.4l3.8-4.8h5.4L18 17.4M9.8 12.6l2.2 4.8H6M15.2 12.6L12 17.4M8.2 11.4h3M15.2 12.6L14.4 9M14.4 9l-2.4-.4L11.4 3H9.8M14.4 9l2.4-.8L16.2 3h-1.6M11.8 5.8h4.6"]],
  kickScooter: [["circle", 4.8, 19, 1.7], ["circle", 19.4, 19, 1.7], ["path", "M6.5 18.4h9.6L18.9 17.3 16.6 5.4M14.6 5.4h4M10.6 18.2V10M10.6 10L6 13.2 3 10.4M10.6 10V6.4"], ["circle", 10.6, 4, 1.5]],
  trailScooter: [["circle", 5.2, 17.2, 3.8], ["circle", 18.8, 17.2, 3.8], ["circle", 5.2, 17.2, 1.2], ["circle", 18.8, 17.2, 1.2], ["path", "M5.2 17.2l3.4-2.6M8.6 13.2h6.8v2.8H8.6zM15.4 13.4l1.6-2M18.8 17.2L15.6 4M12.6 4h5.8M16.5 7.4h2.4"]],
  onewheel: [["circle", 12, 14, 5], ["circle", 12, 14, 1.4], ["path", "M2.2 12.2L4 14h3M21.8 12.2L20 14h-3"]],
  drone: [["rect", 9.4, 9.4, 5.2, 5.2, 1.2], ["circle", 4.6, 4.6, 2.2], ["circle", 19.4, 4.6, 2.2], ["circle", 4.6, 19.4, 2.2], ["circle", 19.4, 19.4, 2.2], ["path", "M9.6 9.6L6.1 6.1M14.4 9.6l3.5-3.5M9.6 14.4l-3.5 3.5M14.4 14.4l3.5 3.5"]],
  swing: [["circle", 9.4, 11.4, 1.7], ["circle", 21.2, 2.4, .6], ["path", "M14.6 8L21 2.8M9.8 13.2L14.6 8M9.8 13.7L6 15M9.5 13.2L8 18.4M8 18.4L4.6 20.8M8 18.4l2.8 2.6"]],
  meteor: [["circle", 9, 15, 5], ["path", "M10 10l8-7M14 13l7-7M6 10l4-4"]],
  stopwatch: [["circle", 12, 13.5, 7.5], ["path", "M12 13.5V9.5M10 2.8h4M12 2.8V6M18.4 7.1l1.6-1.6"]],
  basketball: [["circle", 12, 12, 9], ["path", "M3 12h18M12 3v18M5.6 5.6c4 3.6 4 9.2 0 12.8M18.4 5.6c-4 3.6-4 9.2 0 12.8"]],
  football: [["path", "M4 20C3 11 11 3 20 4c1 9-7 17-16 16zM9 15l6-6M10 12l2 2M12 10l2 2"]],
  disc: [["path", "M3 9.5a9 3.4 0 1 0 18 0a9 3.4 0 1 0-18 0M3 9.5v2.2c0 1.9 4 3.4 9 3.4s9-1.5 9-3.4V9.5M7.5 18.5l-3 1.5M10 19l-1.5 2"]],
  map: [["path", "M3 6.6L9 4l6 2.6L21 4v13.4L15 20l-6-2.6L3 20zM9 4v13.4M15 6.6V20"]],
};

const NS = "http://www.w3.org/2000/svg";

/** An svg element for a mode (or the map chip), built by hand: the repo never uses innerHTML. */
export function icon(id: IconId): SVGSVGElement {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.6");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  for (const shape of ICONS[id]) {
    const node = document.createElementNS(NS, shape[0]);
    if (shape[0] === "path") node.setAttribute("d", shape[1]);
    else if (shape[0] === "circle") { node.setAttribute("cx", String(shape[1])); node.setAttribute("cy", String(shape[2])); node.setAttribute("r", String(shape[3])); }
    else { node.setAttribute("x", String(shape[1])); node.setAttribute("y", String(shape[2])); node.setAttribute("width", String(shape[3])); node.setAttribute("height", String(shape[4])); node.setAttribute("rx", String(shape[5])); }
    svg.appendChild(node);
  }
  return svg;
}
