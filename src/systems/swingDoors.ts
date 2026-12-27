// Room doors inside a building. The player opens and shuts the one the dot is on with E, and they stay that way. Other people open them by
// walking through. All leaves on a floor are copies of one mesh, so a floor of 200 doors is one draw call, and only the ones that move are
// written again. A shut door blocks the player and the camera, a moving or open one nobody.
import type { Mesh } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { pointedAt, type Pointer } from "../player/pointing";
import type { SwingDoor } from "../world/interiorParts";

const P = CONFIG.planInterior, D = P.swingDoor, A = CONFIG.pointing;
interface Spot { x: number; z: number }
/** `held`: the player left it open. */
interface State { door: SwingDoor; open: number; held: boolean; index: number }
interface Floor { mesh: Mesh; y: number; matrices: Float32Array; states: State[] }

/** Where a point is from the middle of a doorway: along its wall, and across it toward the side the leaves swing to. */
const from = (d: SwingDoor, x: number, z: number): [along: number, across: number] => [(x - d.x) * d.tx + (z - d.z) * d.tz, (x - d.x) * d.nx + (z - d.z) * d.nz];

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

  /** `floors`: one leaf mesh per storey at its floor height. `stops`: a few unseen copies of it, put in the shut doors nearest the player to block the way and the camera. */
  constructor(floors: readonly { mesh: Mesh; y: number; doors: readonly SwingDoor[] }[], private readonly stops: readonly Mesh[]) {
    this.floors = floors.map(({ mesh, y, doors }) => {
      let index = 0;
      const states = doors.map((door): State => { const state = { door, open: 0, held: false, index }; index += door.hang ? 1 : 2; return state; });
      const matrices = new Float32Array(index * 16);
      for (const s of states) writeDoor(matrices, s.index, s.door, 0);
      mesh.thinInstanceSetBuffer("matrix", matrices, 16, false);
      return { mesh, y, matrices, states };
    });
    for (const m of stops) {
      m.isVisible = false;
      m.unfreezeWorldMatrix();
      m.position.y = D.parkedY;
      m.computeWorldMatrix(true);
    }
  }

  /** Doors that are at least partly open, for tests. */
  get open(): number { return this.floors.reduce((n, f) => n + f.states.filter((s) => s.open > 0).length, 0); }

  /** The door the player at `at` points at: how far along the pointer it is, whether it is open, and what E does. An open one counts by its leaves, and by its doorway when the dot is on nothing nearer. */
  pointed(p: Pointer, at: Spot & { y: number }): { far: number; open: boolean; use: () => void } | undefined {
    const I = CONFIG.entrances.interaction;
    let best: { far: number; open: boolean; use: () => void } | undefined;
    for (const f of this.floors) {
      if (Math.abs(at.y - f.y) >= I.heightReach) continue;
      for (const s of f.states) {
        const d = s.door, [along, across] = from(d, at.x, at.z), half = d.width / 2;
        if (Math.abs(along) > half + I.reach || Math.abs(across) > I.reach) continue;
        const upright = { y: f.y, tall: d.height }, gap = { ...upright, ax: d.x - d.tx * half, az: d.z - d.tz * half, bx: d.x + d.tx * half, bz: d.z + d.tz * half, wide: A.leafM };
        let far = pointedAt(p, gap);
        if (s.held) {
          far += A.through;
          for (const side of d.hang ? [d.hang] : [-1, 1]) {
            const x = d.x + side * d.tx * half, z = d.z + side * d.tz * half, long = d.hang ? d.width : half;
            far = Math.min(far, pointedAt(p, { ...upright, ax: x, az: z, bx: x + d.nx * long, bz: z + d.nz * long, wide: A.leafM }));
          }
        }
        if (far < (best?.far ?? Infinity)) best = { far, open: s.held, use: () => { s.held = !s.held; } };
      }
    }
    return best;
  }

  /** `others`: people walking about on the player's floor. Returns whether a doorway came free or got shut, for the player's push and the camera. */
  update(player: Spot & { y: number }, others: readonly (Spot & { walking: boolean })[], dt: number): boolean {
    const step = dt / P.swingSeconds, shut: { far: number; state: State; y: number }[] = [];
    let changed = false;
    for (const f of this.floors) {
      const here = Math.abs(player.y - f.y) < CONFIG.entrances.interaction.heightReach;
      for (const s of f.states) {
        const d = s.door, within = (p: Spot, m: number): boolean => { const [along, across] = from(d, p.x, p.z); return Math.abs(across) < m && Math.abs(along) < d.width / 2; };
        const wanted = s.held || here && (others.some((p) => (p.walking || s.open > 0) && within(p, D.othersM)) || s.open > 0 && within(player, d.stall ? D.stallClearM : D.clearM));
        const open = Math.max(0, Math.min(1, s.open + (wanted ? step : -step)));
        if (open !== s.open) {
          changed ||= !s.open || !open;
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
    return changed;
  }
}
