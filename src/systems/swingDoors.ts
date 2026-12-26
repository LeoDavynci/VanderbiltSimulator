// Doors inside a building that open by themselves for whoever walks into them. All leaves on a floor are copies of one mesh, so a floor of
// 200 doors is one draw call, and only the ones that move are written again. Leaves never push anyone: people get through at any moment of a
// swing. A shut leaf still stops the camera, or it would back through the door behind the player and see only wood.
import type { Mesh } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { SwingDoor } from "../world/interiorParts";

const P = CONFIG.planInterior, D = P.swingDoor;
interface Spot { x: number; z: number }
interface State { door: SwingDoor; open: number; index: number }
interface Floor { mesh: Mesh; y: number; matrices: Float32Array; states: State[] }

/** Where a point is from the middle of a doorway: along its wall, and across it toward the side the leaves swing to. */
const from = (d: SwingDoor, x: number, z: number): [along: number, across: number] => [(x - d.x) * d.tx + (z - d.z) * d.tz, (x - d.x) * d.nx + (z - d.z) * d.nz];

/** Whether a door should stand open for someone at `at` moving at `v` meters a second. It opens in time for people heading through it and not
 * for people walking past, and stays open until they, and the camera behind them, are well clear. */
export function opensFor(d: SwingDoor, at: Spot, v: Spot, isOpen: boolean): boolean {
  const [along, across] = from(d, at.x, at.z), half = d.width / 2, far = Math.abs(across);
  if (isOpen) return Math.hypot(Math.max(0, Math.abs(along) - half), across) < D.holdM;
  if (far < D.doorstepM && Math.abs(along) < half) return true;
  if (far > D.reachM) return false;
  const toward = -Math.sign(across) * (v.x * d.nx + v.z * d.nz);
  return toward > D.leastSpeed && far < D.nearM + toward * D.leadSec && Math.abs(along + (v.x * d.tx + v.z * d.tz) * far / toward) < half + D.asideM;
}

/** Writes a leaf as a 4 x 4 matrix: hinge point, unit direction it points in, width and height. The mesh is one unit wide and high. */
function writeLeaf(out: Float32Array, at: number, x: number, z: number, dx: number, dz: number, width: number, height: number): void {
  out.set([dx * width, 0, dz * width, 0, 0, height, 0, 0, -dz, 0, dx, 0, x, 0, z, 1], at * 16);
}

/** The leaves of a door, `open` from 0 to 1, as instances from `index` on. Returns how many there are. */
export function writeDoor(out: Float32Array, index: number, d: SwingDoor, open: number): number {
  const sides = d.hang ? [d.hang] : [-1, 1], width = d.width / sides.length - 2 * D.gapM, reach = d.width / 2 - D.gapM;
  const turn = open * Math.PI / 2, c = Math.cos(turn), s = Math.sin(turn);
  sides.forEach((side, i) => writeLeaf(out, index + i, d.x + side * d.tx * reach, d.z + side * d.tz * reach, -side * d.tx * c + d.nx * s, -side * d.tz * c + d.nz * s, width, d.height));
  return sides.length;
}

export class SwingDoors {
  private readonly floors: Floor[];
  private last: Spot | undefined;

  /** `floors`: one leaf mesh per storey at its floor height. `stops`: a few unseen copies of it, put in the shut doors nearest the player for the camera to run into. */
  constructor(floors: readonly { mesh: Mesh; y: number; doors: readonly SwingDoor[] }[], private readonly stops: readonly Mesh[]) {
    this.floors = floors.map(({ mesh, y, doors }) => {
      let index = 0;
      const states = doors.map((door): State => { const state = { door, open: 0, index }; index += door.hang ? 1 : 2; return state; });
      const matrices = new Float32Array(index * 16);
      for (const s of states) writeDoor(matrices, s.index, s.door, 0);
      mesh.thinInstanceSetBuffer("matrix", matrices, 16, false);
      return { mesh, y, matrices, states };
    });
    for (const m of stops) {
      m.isVisible = false;
      m.collisionGroup = 0; // rays hit it, bodies pass
      m.unfreezeWorldMatrix();
      m.position.y = D.parkedY;
      m.computeWorldMatrix(true);
    }
  }

  /** Doors that are at least partly open, for tests. */
  get open(): number { return this.floors.reduce((n, f) => n + f.states.filter((s) => s.open > 0).length, 0); }

  /** `others`: people walking about on the player's floor. */
  update(player: Spot & { y: number }, others: readonly (Spot & { walking: boolean })[], dt: number): void {
    const last = this.last ?? player, v = dt > 0 ? { x: (player.x - last.x) / dt, z: (player.z - last.z) / dt } : { x: 0, z: 0 };
    this.last = { x: player.x, z: player.z };
    const step = dt / P.swingSeconds, shut: { far: number; state: State; y: number }[] = [];
    for (const f of this.floors) {
      const here = Math.abs(player.y - f.y) < CONFIG.entrances.interaction.heightReach;
      for (const s of f.states) {
        const d = s.door, wanted = here && (opensFor(d, player, v, s.open > 0) || others.some((p) => {
          if (!p.walking && !s.open) return false;
          const [along, across] = from(d, p.x, p.z);
          return Math.abs(across) < D.othersM && Math.abs(along) < d.width / 2;
        }));
        const open = Math.max(0, Math.min(1, s.open + (wanted ? step : -step)));
        if (open !== s.open) {
          s.open = open;
          f.mesh.thinInstancePartialBufferUpdate("matrix", writeDoor(f.matrices, s.index, d, open), s.index);
        }
        const far = Math.hypot(player.x - d.x, player.z - d.z);
        if (here && !open && far < D.stopM) shut.push({ far, state: s, y: f.y });
      }
    }
    shut.sort((a, b) => a.far - b.far);
    this.stops.forEach((m, i) => {
      const d = shut[i]?.state.door;
      if (d) {
        m.position.set(d.x - d.tx * d.width / 2, shut[i]!.y, d.z - d.tz * d.width / 2);
        m.rotation.y = Math.atan2(-d.tz, d.tx);
        m.scaling.set(d.width, d.height, 1);
      } else if (m.position.y === D.parkedY) return;
      else m.position.y = D.parkedY;
      m.computeWorldMatrix(true);
    });
  }
}
