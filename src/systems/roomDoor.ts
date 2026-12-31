// The way out of a room as it is drawn from inside: the leaves are cut from the room's own meshes.
import { VertexBuffer, type Mesh } from "@babylonjs/core";
import type { BuildingEntrance } from "../world/buildingEntrances";
import { cutDoor, exitAsDrawn, exitOpening, type DoorCut, type DoorSource } from "../world/doorLeaves";

const drawn = (meshes: readonly Mesh[]): DoorSource[] => meshes.filter((m) => !m.isDisposed() && m.isVisible && !/Backdrop|Labels|Print/.test(m.name)).map((m) => ({
  positions: m.getVerticesData(VertexBuffer.PositionKind)!, normals: m.getVerticesData(VertexBuffer.NormalKind)!, colors: m.getVerticesData(VertexBuffer.ColorKind) ?? [], indices: m.getIndices()!, y: m.position.y,
  panes: /Glass|Clear|Windows/.test(m.name),
}));

/** Where the door of a way out really stands, or null when there is only a gap. */
export const exitDoor = (exit: BuildingEntrance, meshes: readonly Mesh[]): BuildingEntrance | null => exitAsDrawn(exit, drawn(meshes));

export function roomDoor(door: BuildingEntrance, meshes: readonly Mesh[]): DoorCut {
  const sources = drawn(meshes);
  return cutDoor(door, exitOpening(door, sources), sources);
}
