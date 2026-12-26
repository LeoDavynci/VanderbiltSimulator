// The laptops on the tables, and sitting down at one: a prompt, the camera's way to the screen and back, and the screen itself, which
// loads when someone first logs in (src/ui/laptop).
import { Color3, Color4, DynamicTexture, Matrix, Mesh, MeshBuilder, type Scene, StandardMaterial, Vector3, VertexData } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import { keyLabel, type Input } from "../core/input";
import { smoothstep, stepBlend } from "../player/viewBlend";
import type { Walker } from "../player/walker";
import type { FurnitureSeat } from "../props/furnitureSeats";
import { laptopSpot, onLid, screenView, type LaptopSpot } from "../props/laptops";
import { el, uiRoot } from "../ui/dom";
import type { LaptopScreen } from "../ui/laptop/screen";

const L = CONFIG.laptop;

interface Host { capture(): void; name(): string | null }

function buildHull(scene: Scene): Mesh {
  const box = (width: number, height: number, depth: number, y: number, z: number, c: number): Mesh => {
    const m = MeshBuilder.CreateBox("laptopPart", { width, height, depth, faceColors: Array.from({ length: 6 }, () => new Color4(c, c, c * 1.03, 1)) }, scene);
    m.position.set(0, y, z);
    return m;
  };
  const [w, h, d] = L.base, mid = onLid(L.lid[1] / 2, -L.lid[2] / 2 - 0.001);
  const lid = box(L.lid[0], L.lid[1], L.lid[2], mid.y, mid.z, 0.6);
  lid.rotation.x = (L.leanDeg * Math.PI) / 180;
  const bezel = box(L.lid[0] - 0.006, L.lid[1] - 0.006, 0.001, onLid(L.lid[1] / 2, 0).y, onLid(L.lid[1] / 2, 0).z, 0.04);
  bezel.rotation.x = lid.rotation.x;
  const keys = [0, 1, 2, 3].map((row) => box(w - 0.05, 0.002, 0.02, h + 0.001, 0.078 - row * 0.025, 0.07));
  const hull = Mesh.MergeMeshes([box(w, h, d, h / 2, 0, 0.62), lid, bezel, ...keys, box(0.1, 0.002, 0.055, h + 0.0005, -0.07, 0.45)], true)!;
  hull.name = "laptopHulls";
  return hull;
}

function buildScreen(scene: Scene): Mesh {
  const [w, h] = L.screen, low = onLid((L.lid[1] - h) / 2, 0.002), high = onLid((L.lid[1] + h) / 2, 0.002);
  const data = new VertexData();
  data.positions = [-w / 2, low.y, low.z, w / 2, low.y, low.z, w / 2, high.y, high.z, -w / 2, high.y, high.z];
  data.normals = Array.from({ length: 4 }, () => [0, 0, -1]).flat();
  data.uvs = [0, 0, 1, 0, 1, 1, 0, 1];
  data.indices = [0, 1, 2, 0, 2, 3];
  const mesh = new Mesh("laptopScreens", scene);
  data.applyToMesh(mesh);
  const texture = new DynamicTexture("laptopWallpaper", { width: 512, height: 320 }, scene, true);
  const c = texture.getContext() as unknown as CanvasRenderingContext2D;
  const sky = c.createLinearGradient(0, 0, 512, 320);
  sky.addColorStop(0, "#201b16"); sky.addColorStop(1, "#6b5426");
  c.fillStyle = sky; c.fillRect(0, 0, 512, 320);
  c.textAlign = "center"; c.fillStyle = "#f4ecd9";
  c.font = "700 58px sans-serif"; c.fillText("DoreOS", 256, 160);
  c.font = "22px sans-serif"; c.fillText("Asleep, like its owner in lecture", 256, 204);
  texture.update();
  const material = new StandardMaterial("laptopScreens", scene);
  material.disableLighting = true;
  material.emissiveColor = Color3.White();
  material.diffuseTexture = texture;
  material.backFaceCulling = false;
  mesh.material = material;
  return mesh;
}

export class Laptops implements System {
  /** The open screen, for the headless test (dev builds). */
  screen: LaptopScreen | null = null;
  private readonly hull: Mesh;
  private readonly glass: Mesh;
  private readonly prompt = el("div", "u-abs u-prompt u-tag-prompt out", "", uiRoot());
  private drawn: readonly FurnitureSeat[] | null = null;
  private seat: FurnitureSeat | null = null; // the one we are logged in at
  private spot: LaptopSpot | null = null;
  private zoom = 0;
  private leaving = false;
  private menu = false;

  constructor(
    scene: Scene,
    private readonly input: Input,
    private readonly events: EventBus,
    private readonly walker: Walker,
    private readonly seats: () => readonly FurnitureSeat[],
    private readonly host: Host,
  ) {
    this.hull = buildHull(scene);
    this.glass = buildScreen(scene);
    const metal = new StandardMaterial("laptopHulls", scene);
    metal.emissiveColor = new Color3(0.14, 0.14, 0.14); // not black in rooms whose lamps light only their own floor
    this.hull.material = metal;
    for (const m of [this.hull, this.glass]) { m.isPickable = false; m.checkCollisions = false; m.setEnabled(false); }
    const button = el("button", "u-tag-btn", "", this.prompt);
    el("kbd", "", keyLabel(L.key), button);
    el("span", "", "Log in to the laptop", button);
    button.onclick = () => this.open();
    window.addEventListener("keydown", this.onKey, true);
    events.on("screenChanged", ({ screen }) => { this.menu = screen !== "none"; if (this.menu) this.end(); });
  }

  update(dt: number): void {
    this.place();
    const at = this.walker.sitting;
    if (this.seat && (at !== this.seat || !this.walker.enabled)) this.end(); // knocked off the chair, moved by a rescue or a door
    const offer = !this.seat && !!at?.laptop && this.input.active && !this.walker.talkingTo && !this.walker.inGame();
    this.prompt.classList.toggle("out", !offer);
    if (offer && this.input.pressed(L.key)) this.open();
    if (!this.seat || !this.spot) return;
    this.zoom = this.walker.reduceMotion ? Number(!this.leaving) : stepBlend(this.zoom, this.leaving ? 0 : 1, dt, L.zoomSec);
    if (this.leaving && this.zoom === 0) { this.end(); return; }
    this.aim(smoothstep(this.zoom), this.spot);
    this.screen?.show(this.zoom === 1);
  }

  /** The walker puts its own camera back every frame before this runs, so the way out ends exactly on it. */
  private aim(k: number, spot: LaptopSpot): void {
    const camera = this.walker.camera, view = screenView(spot, camera.getEngine().getAspectRatio(camera));
    const from = camera.position.add(camera.getForwardRay(1).direction);
    camera.position = Vector3.Lerp(camera.position, new Vector3(view.eye.x, view.eye.y, view.eye.z), k);
    camera.upVector.set(0, 1, 0);
    camera.setTarget(Vector3.Lerp(from, new Vector3(view.target.x, view.target.y, view.target.z), k));
    camera.fov += ((L.fovDeg * Math.PI) / 180 - camera.fov) * k;
    if (k > L.hideAt) this.walker.avatarView.setVisible(false); // the camera passes through the head
  }

  private open(): void {
    const at = this.walker.sitting;
    if (this.seat || !at?.laptop || !this.input.active) return;
    this.seat = at;
    this.spot = laptopSpot(at);
    this.zoom = 0;
    this.leaving = false;
    document.body.classList.add("is-laptop"); // the menus ignore the mouse coming free
    this.input.setEnabled(false);
    if (document.pointerLockElement) document.exitPointerLock();
    void import("../ui/laptop/screen").then(({ LaptopScreen }) => {
      if (this.seat === at && !this.leaving && !this.screen) this.screen = new LaptopScreen(this.host.name(), () => this.leave());
    }).catch((error: unknown) => {
      console.warn("The laptop would not start", error);
      if (this.seat !== at) return;
      this.events.emit("toast", { title: "Laptop", body: "It is installing updates. Try again in a bit." });
      this.leave();
    });
  }

  /** Log out: the camera goes back to the player, who gets the controls when it is there. */
  private leave(): void {
    this.leaving = true;
    this.screen?.close();
    this.screen = null;
  }

  /** Everything back at once. Safe to call when nobody is logged in. */
  private end(): void {
    if (!this.seat) return;
    this.leave();
    this.seat = this.spot = null;
    this.zoom = 0;
    document.body.classList.remove("is-laptop");
    if (this.menu) return; // the menu that closed us holds the mouse and the keys
    this.input.setEnabled(true);
    this.host.capture();
  }

  /** While logged in no key reaches the game: the listeners behind this one never hear it. Browser shortcuts still work. */
  private readonly onKey = (e: KeyboardEvent): void => {
    if (!this.seat) return;
    e.stopImmediatePropagation();
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === "Escape") { e.preventDefault(); if (!e.repeat) this.leave(); }
    else this.screen?.key(e);
  };

  /** Redraw when the seats around the player changed: a chunk came or went, or they went through a door. */
  private place(): void {
    const seats = this.seats();
    if (seats === this.drawn) return;
    this.drawn = seats;
    const spots = seats.flatMap((s) => laptopSpot(s) ?? []);
    const matrices = new Float32Array(spots.length * 16);
    spots.forEach((s, i) => Matrix.RotationY(s.yaw).setTranslationFromFloats(s.x, s.y, s.z).copyToArray(matrices, i * 16));
    const inside = this.walker.indoors;
    for (const m of [this.hull, this.glass]) {
      m.setEnabled(spots.length > 0);
      m.layerMask = inside ? CONFIG.render.interiorLayerMask : CONFIG.render.outdoorLayerMask;
      m.material!.fogEnabled = !inside;
      if (!spots.length) continue;
      m.thinInstanceSetBuffer("matrix", matrices, 16, true);
      m.thinInstanceRefreshBoundingInfo(true);
    }
  }
}
