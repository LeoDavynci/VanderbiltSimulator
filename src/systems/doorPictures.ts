// What is seen through the doors, as pictures: of the rooms, taken once by tools/doors/render.ts and shipped as one sheet (public/doors), and of the
// street, taken on the way in, so its light and weather are those outside. Both come from pictureThrough().
import { isLite, uploadOnce } from "../core/gpuMemory";
import { type AbstractMesh, type BaseTexture, Constants, DynamicTexture, FreeCamera, Matrix, RawTexture, RenderTargetTexture, type Scene, Texture, Vector3 } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { BuildingEntrance } from "../world/buildingEntrances";

const P = CONFIG.crowd.social.door.pictures;

/** Where a picture is on its sheet: u0, v0, u1, v1. */
export type Place = readonly [number, number, number, number];
export interface DoorPictures { texture: BaseTexture | null; placeOf: (door: BuildingEntrance) => Place | null; ask?: (building: string) => void }

/** The nth place of a sheet, from its bottom left corner. The first one stays white, for what has no picture. Half a texel in, so neighbors do not bleed. */
export const placeAt = (n: number, cols: number, rows: number): Place => {
  const col = n % cols, row = Math.floor(n / cols), in_ = 0.5 / P.px;
  return [(col + in_) / cols, (row + in_) / rows, (col + 1 - in_) / cols, (row + 1 - in_) / rows];
};

/** The view out through a door the way its normal points, as if the opening were a window: P.px square, bottom row first, in the colors a picture file has. */
export async function pictureThrough(scene: Scene, door: BuildingEntrance, wanted: (mesh: AbstractMesh) => boolean): Promise<Uint8Array> {
  const { x, y, z, nx, nz, width, height } = door, high = y + height / 2, before = scene.activeCamera;
  const cam = new FreeCamera("doorPicture", new Vector3(x - nx * P.backM, high, z - nz * P.backM), scene, false);
  cam.setTarget(new Vector3(x, high, z));
  cam.freezeProjectionMatrix(Matrix.PerspectiveFovLH(2 * Math.atan(height / 2 / P.backM), width / height, P.backM + P.clearM, before?.maxZ ?? 1000));
  const shot = new RenderTargetTexture("doorPicture", P.px, scene, false, true, Constants.TEXTURETYPE_HALF_FLOAT);
  shot.activeCamera = cam;
  shot.noPrePassRenderer = true;
  shot.renderListPredicate = wanted;
  try {
    shot.render();
    const seen = (await shot.readPixels()) as Float32Array, linear = scene.imageProcessingConfiguration.applyByPostProcess; // with post processing on, materials hand over light, not colors
    return Uint8Array.from(seen, (v, i) => (i % 4 === 3 ? 255 : 255 * Math.min(1, Math.max(0, v)) ** (linear ? 1 / 2.2 : 1)));
  } finally {
    shot.dispose(); cam.dispose();
  }
}

/** The rooms as seen from the street. The sheet is fetched the first time a door with a picture shows. */
export class RoomPictures implements DoorPictures {
  texture: Texture | null = null;
  private sheet: { rows: number; doors: Record<string, [x: number, z: number, place: number][]> } | null = null;
  private asked = false;
  constructor(private readonly scene: Scene, private readonly has: ReadonlySet<string>) {}

  /** The picture taken at the closest door of the same building: every door leads into the same rooms. */
  placeOf(door: BuildingEntrance): Place | null {
    if (!this.has.has(door.building)) return null;
    const far = ([x, z]: readonly number[]): number => Math.hypot(x! - door.x, z! - door.z), found = this.sheet?.doors[door.building]?.reduce((a, b) => (far(b) < far(a) ? b : a));
    return found && this.sheet ? placeAt(found[2], P.rooms.cols, this.sheet.rows) : null;
  }

  /** Call when a door of a building shows. */
  ask(building: string): void {
    if (this.asked || !this.has.has(building)) return;
    this.asked = true;
    const warn = (): void => console.warn("No pictures of the rooms: the doorways stay plain"), place = (sheet: Texture): void => { sheet.wrapU = sheet.wrapV = Texture.CLAMP_ADDRESSMODE; this.texture = sheet; };
    if (isLite(this.scene)) { // the sheet takes 24 MB, and a phone shows a doorway in fewer pixels than it has
      const image = new Image();
      image.onload = () => {
        const sheet = new DynamicTexture("doorRooms", { width: image.width, height: image.height }, this.scene, true);
        sheet.getContext().drawImage(image, 0, 0);
        uploadOnce(sheet);
        place(sheet);
      };
      image.onerror = warn;
      image.src = "/doors/rooms.webp";
    } else { const sheet: Texture = new Texture("/doors/rooms.webp", this.scene, { onLoad: () => place(sheet), onError: warn }); }
    fetch("/doors/rooms.json").then((r) => r.json()).then((sheet) => { this.sheet = sheet as NonNullable<RoomPictures["sheet"]>; }).catch(() => {}); // plain doorways, as above
  }
}

/** The street as seen from the room the player is in. */
export class StreetPictures implements DoorPictures {
  texture: RawTexture | null = null;
  private doors: BuildingEntrance[] = [];
  private readonly sheet = new Uint8Array(P.street.cols * P.street.rows * P.px ** 2 * 4).fill(255);
  constructor(private readonly scene: Scene, private readonly outside: (exit: BuildingEntrance) => BuildingEntrance | undefined, private readonly mine: (mesh: AbstractMesh) => boolean) {}

  placeOf(exit: BuildingEntrance): Place | null {
    const out = this.outside(exit), n = out ? this.doors.indexOf(out) : -1;
    return n < 0 ? null : placeAt(n + 1, P.street.cols, P.street.rows);
  }

  /** Takes the pictures on the way in, while the screen is black. */
  // shortcut: they stay as they were on the way in, take them again when somebody stays inside for hours
  async take(doors: readonly BuildingEntrance[]): Promise<void> {
    const { cols, rows } = P.street, wide = P.px * 4, all = doors.slice(0, cols * rows - 1), S = CONFIG.render;
    this.doors = [];
    const wanted = (m: AbstractMesh): boolean => (m.layerMask & S.outdoorLayerMask) !== 0 && m.isEnabled() && m.isVisible && !this.mine(m);
    const shots = await Promise.all(all.map((d) => pictureThrough(this.scene, d, wanted)));
    shots.forEach((shot, i) => {
      const col = (i + 1) % cols, row = Math.floor((i + 1) / cols);
      for (let y = 0; y < P.px; y++) this.sheet.set(shot.subarray(y * wide, (y + 1) * wide), ((row * P.px + y) * cols + col) * wide);
    });
    if (this.texture) this.texture.update(this.sheet);
    else { this.texture = RawTexture.CreateRGBATexture(this.sheet, cols * P.px, rows * P.px, this.scene, false, false, Texture.BILINEAR_SAMPLINGMODE); this.texture.wrapU = this.texture.wrapV = Texture.CLAMP_ADDRESSMODE; }
    this.doors = all;
  }
}
