import { chunkOf } from "../../shared/coords";
import { CONFIG } from "../core/config";
import { chunkKey, type ChunkId } from "../world/chunkStreamer";
import { courseAt } from "./grandPrixDrive";

const G = CONFIG.grandPrix;

/** Follow the actual bends, including the finish seam. Request nearby facades before distant scenery. */
export function circuitAhead(m: number): ReadonlyMap<string, ChunkId> {
  const chunks = new Map<string, ChunkId>();
  for (let d = 0; d <= G.previewM; d += G.previewStepM) {
    const center = chunkOf(courseAt(m + d));
    chunks.set(chunkKey(center.cx, center.cz), center);
    for (let cx = center.cx - 1; cx <= center.cx + 1; cx++) {
      for (let cz = center.cz - 1; cz <= center.cz + 1; cz++) chunks.set(chunkKey(cx, cz), { cx, cz });
    }
  }
  return chunks;
}
