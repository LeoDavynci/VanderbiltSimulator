// While a football game is on only the stadium is drawn and only a few systems run. One switch: everything else simply rests where it was, and goes on when it is turned off.
import type { AbstractMesh, Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { Game, System } from "../core/game";
import type { Lighting } from "./lighting";

const { chunk: [CX, CZ], around: R } = CONFIG.football.game.stadium;
const near = (x: number, z: number): boolean => Math.abs(x - CX) <= R && Math.abs(z - CZ) <= R;
/** What the camera on the field can see, by mesh name: the stadium itself, the ground it stands on, the closest buildings as plain blocks, the lights, the sky and the weather. */
export function inStadium(name: string): "keep" | "block" | null {
  if (/^(flood|skyDome|rain$|snow$)/.test(name)) return "keep";
  const m = /^(chunk|buildings|paths)_(-?\d+)_(-?\d+)(?:_(.*))?$/.exec(name);
  if (!m) return null;
  const x = Number(m[2]), z = Number(m[3]), rest = m[4] ?? "", home = x === CX && z === CZ;
  if (m[1] === "chunk") return rest === "terrain" && near(x, z) ? "keep" : null;
  if (home) return /shell|solid|far/.test(rest) ? null : "keep";
  return m[1] === "buildings" && rest === "shell" && near(x, z) ? "block" : null;
}

export class StadiumOnly {
  private readonly own = new Set<AbstractMesh>(); // made by the football game
  private kept: AbstractMesh[] = [];
  private blocks: { mesh: AbstractMesh; was: boolean }[] = [];
  private all: Scene["getActiveMeshCandidates"] | null = null;
  private making = false;
  private readonly unwatch: () => void;

  /** runs: the systems that go on, asked once each time it is turned on. */
  constructor(private readonly scene: Scene, private readonly game: Game, private readonly lighting: Lighting, private readonly runs: () => ReadonlySet<System>) {
    const watch = scene.onNewMeshAddedObservable.add((m) => { if (this.making) this.own.add(m); });
    this.unwatch = () => { scene.onNewMeshAddedObservable.remove(watch); };
  }

  /** Meshes made in here belong to the game, and are drawn. */
  make<T>(work: () => T): T {
    const was = this.making;
    this.making = true;
    try { return work(); } finally { this.making = was; }
  }

  get on(): boolean { return this.all !== null; }

  start(): void {
    if (this.on) return;
    this.game.only = this.runs();
    this.kept = this.scene.meshes.filter((m) => inStadium(m.name) === "keep");
    this.blocks = this.scene.meshes.filter((m) => inStadium(m.name) === "block").map((mesh) => ({ mesh, was: mesh.isVisible }));
    for (const { mesh } of this.blocks) mesh.isVisible = true;
    const list = { data: [] as AbstractMesh[], length: 0 }, add = (m: AbstractMesh): void => { if (!m.isDisposed() && m.isEnabled() && m.layerMask !== 0) list.data[list.length++] = m; };
    this.all = this.scene.getActiveMeshCandidates;
    this.scene.getActiveMeshCandidates = () => {
      list.length = 0;
      this.kept.forEach(add); for (const { mesh } of this.blocks) add(mesh); this.own.forEach(add);
      list.data.length = list.length;
      return list;
    };
    const stands = this.scene.meshes.filter((m) => m.name === `buildingShadow_${CX}_${CZ}`);
    this.lighting.only(() => [...stands, ...[...this.own].filter((m) => /^(crowd_|football_|football$)/.test(m.name) && m.isVisible && m.isEnabled())]);
  }

  /** Lets go of meshes that are gone. */
  tidy(): void { for (const m of this.own) if (m.isDisposed()) this.own.delete(m); }

  stop(): void {
    if (!this.all) return;
    this.scene.getActiveMeshCandidates = this.all;
    this.all = null;
    for (const { mesh, was } of this.blocks) if (!mesh.isDisposed()) mesh.isVisible = was;
    this.kept = []; this.blocks = []; this.own.clear();
    this.lighting.only(null);
    this.game.only = null;
  }

  dispose(): void { this.stop(); this.unwatch(); }
}
