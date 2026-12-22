import { uploadOnce } from "../core/gpuMemory";
import type { FurnitureSeat } from "../props/furnitureSeats";
import { Color3, DynamicTexture, Mesh, PointLight, type Scene, StandardMaterial, Vector3, VertexData } from "@babylonjs/core";
import { skyState } from "../world/sky";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import type { Walker } from "../player/walker";
import type { plantGateController } from "./plantGates";
import { courtDoors } from "./courtDoors";
import { ELLISTON_ENTRY } from "../../shared/warrenCourtFit";
import { gridPoint } from "../../shared/grid";
import { KISSAM_GRID } from "../../shared/kissamFrontFit";
import { DoorTransition } from "./doorTransition";
import { walkingDoor, type BuildingEntrance } from "../world/buildingEntrances";
import type { MeshData } from "../world/buildingGeometry";
import { buildAlumniInterior } from "../world/alumniInterior";
import { buildEbiInterior } from "../world/ebiInterior";
import { buildKirklandInterior } from "../world/kirklandInterior";
import type { InteriorBuild, InteriorElevator, InteriorStorey, RoomDoor } from "../world/interiorParts";
import { buildRothschildInterior } from "../world/rothschildInterior";
import { buildResidence } from "../world/warrenInterior";
import { buildKissamInterior } from "../world/kissamInterior";
import { buildMayfieldInterior } from "../world/mayfieldInterior";
import { buildPlanInterior } from "../world/planInterior";
import { INTERIOR_PLANS } from "../../shared/interiors";
import type { InteriorPlan } from "../../shared/interiorPlan";

const E = CONFIG.entrances;
const I = CONFIG.ebiInterior;

interface InteriorSource { networkRoom?: string; name: string; elevation: number; build: (door: BuildingEntrance) => InteriorBuild; lightColor: readonly [number, number, number] }

/** Buildings with a fitted interior, keyed by building id. Every other door only says one is coming. */
const INTERIORS: Record<string, InteriorSource> = {
  [I.buildingId]: { name: "ebiInterior", elevation: I.elevation, build: () => buildEbiInterior(), lightColor: [1.0, 0.92, 0.78] },
  [CONFIG.alumniInterior.buildingId]: {
    name: "alumniInterior", elevation: CONFIG.alumniInterior.elevation, build: () => buildAlumniInterior(), lightColor: CONFIG.alumniInterior.pointLightColor,
  },
  [CONFIG.rothschildInterior.buildingId]: {
    name: "rothschildInterior", elevation: CONFIG.rothschildInterior.elevation,
    build: buildRothschildInterior, lightColor: CONFIG.rothschildInterior.lightColor,
  },
  [CONFIG.kissamInterior.buildingId]: {
    name: "kissamInterior", elevation: CONFIG.kissamInterior.elevation, build: () => buildKissamInterior(), lightColor: CONFIG.kissamInterior.pointLightColor,
  },
};
for (const id of [CONFIG.residence.warren, CONFIG.residence.moore]) {
  INTERIORS[id] = {
    name: id === CONFIG.residence.warren ? "warrenInterior" : "mooreInterior",
    elevation: CONFIG.residence.elevation, build: () => buildResidence(id), lightColor: CONFIG.residence.lightColor,
  };
}
INTERIORS[CONFIG.kirklandInterior.buildingId] = { name: "kirklandInterior", elevation: CONFIG.kirklandInterior.elevation, build: buildKirklandInterior, lightColor: [1.0, 0.93, 0.8] };
for (const id of CONFIG.mayfieldInterior.blocks) {
  INTERIORS[id] = { name: "mayfieldInterior", elevation: CONFIG.mayfieldInterior.elevation, build: buildMayfieldInterior, lightColor: CONFIG.mayfieldInterior.lightColor };
}
/** Interiors written as data (shared/interiors) need no code of their own. */
const planSource = (plan: InteriorPlan): InteriorSource => ({
  networkRoom: plan.networkRoom, name: `${plan.slug}Interior`, elevation: plan.elevation, build: () => buildPlanInterior(plan), lightColor: plan.lightColor ?? CONFIG.planInterior.lightColor,
});
for (const plan of INTERIOR_PLANS) INTERIORS[plan.buildingId] = planSource(plan);
type Position = Pick<BuildingEntrance, "x" | "y" | "z">;

interface Lobby {
  seats: FurnitureSeat[];
  meshes: Mesh[];
  shutter?: { target: BuildingEntrance; panel: Mesh; lift: number; seconds: number; open: boolean; progress: number };
  lights: PointLight[];
  outside: BuildingEntrance;
  returnTo: Position;
  /** Where the player appeared on entering: the inside of the door they came through. */
  arrival: { x: number; y: number; z: number; yaw: number };
  exits: BuildingEntrance[];
  elevators: InteriorElevator[];
  floorLights: Array<{ y: number; lights: PointLight[]; group?: string; meshes?: Mesh[] }>;
  lit?: number;
  /** The building's outside doors, noted while its chunk was loaded. */
  outsideDoors?: BuildingEntrance[];
  outsideFor?: InteriorBuild["outsideFor"];
  hinged: Array<{
    door: RoomDoor;
    panels: Mesh[];
    angle: number;
    target: number;
  }>;
  doors: Array<{ stop: InteriorElevator; leaves: Mesh[]; open: number }>;
}

function buildMesh(
  name: string,
  data: MeshData,
  material: StandardMaterial,
  scene: Scene,
  yOffset: number,
  collide: boolean,
): Mesh | null {
  if (!data.positions.length) return null;
  const mesh = new Mesh(name, scene);
  const vertices = new VertexData();
  vertices.positions = data.positions;
  vertices.normals = data.normals;
  vertices.colors = data.colors;
  vertices.uvs = data.uvs;
  vertices.indices = data.indices;
  vertices.applyToMesh(mesh);
  mesh.position.y = yOffset;
  mesh.layerMask = CONFIG.render.interiorLayerMask;
  mesh.checkCollisions = collide;
  mesh.isPickable = collide;
  mesh.material = material;
  mesh.freezeWorldMatrix();
  return mesh;
}

/** One generated interior is loaded on demand. Matching exits return to the exterior approach. */
export class BuildingAccess implements System {
  plantGates?: ReturnType<typeof plantGateController>;
  private gallery?: ReturnType<typeof courtDoors>;
  private loaded = new Map<string, BuildingEntrance[]>();
  private entrances: BuildingEntrance[] = [];
  private room: Lobby | undefined;
  private prompt = "";
  private readonly through: DoorTransition;
  private menu: InteriorElevator | undefined;
  private ride: { from: InteriorElevator; to: InteriorElevator; left: number } | undefined;
  private readonly material: StandardMaterial;
  private readonly glassMaterial: StandardMaterial;
  private readonly glowMaterial: StandardMaterial;
  private readonly clearMaterial: StandardMaterial;
  private readonly exteriorMaterial: StandardMaterial;
  private readonly tintedMaterial: StandardMaterial;
  private readonly unsubscribeTime: () => void;

  constructor(private scene: Scene, private input: Input, private walker: Walker, private events: EventBus, destinationReady: () => boolean) {
    this.through = new DoorTransition({
      dolly: (s) => { walker.dolly = s; },
      fade: (on) => events.emit("fade", { on }),
      ready: () => {
        if (!destinationReady() || !scene.activeCamera?.isReady(true)) return false;
        if (this.room) return this.room.meshes.every((m) => !m.isVisible || m.isReady(true));
        const active = scene.getActiveMeshes();
        for (let i = 0; i < active.length; i++) if (!active.data[i]!.isReady(true)) return false;
        return true;
      },
    });
    this.material = new StandardMaterial("buildingLobby", scene);
    this.material.diffuseColor = Color3.White();
    this.material.emissiveColor = new Color3(0.16, 0.14, 0.12);
    this.material.specularColor = new Color3(0.06, 0.05, 0.04);
    this.material.maxSimultaneousLights = 10;
    this.material.fogEnabled = false;

    this.glassMaterial = new StandardMaterial("interiorGlass", scene);
    this.glassMaterial.diffuseColor = new Color3(...I.glassDiffuse);
    this.glassMaterial.emissiveColor = new Color3(...I.glassEmissive);
    this.glassMaterial.specularColor = Color3.Black();
    this.glassMaterial.fogEnabled = false;

    this.clearMaterial = this.glassMaterial.clone("interiorClear");
    this.clearMaterial.alpha = CONFIG.alumniInterior.clearAlpha;

    // Opaque exterior panes ignore room lights. Interior partitions retain collision at low opacity.
    this.exteriorMaterial = new StandardMaterial("exteriorWindow", scene);
    this.exteriorMaterial.disableLighting = true;
    this.exteriorMaterial.fogEnabled = false;
    this.exteriorMaterial.diffuseColor = Color3.Black();
    this.exteriorMaterial.specularColor = Color3.Black();
    this.tintedMaterial = this.exteriorMaterial.clone("tintedWindow");
    this.tintedMaterial.emissiveColor = new Color3(...CONFIG.planInterior.windowTint);
    this.tintedMaterial.alpha = CONFIG.planInterior.windowAlpha;
    const setDaylight = (hour: number): void => {
      const value = skyState(hour).elevationDeg > 0 ? 1 : 0;
      this.exteriorMaterial.emissiveColor.set(value, value, value);
    };
    setDaylight(CONFIG.time.startHour);
    this.unsubscribeTime = events.on("timeChanged", ({ hour }) => setDaylight(hour));

    this.glowMaterial = new StandardMaterial("interiorGlow", scene);
    this.glowMaterial.diffuseColor = Color3.White();
    this.glowMaterial.emissiveColor = new Color3(...I.fixtureEmissive);
    this.glowMaterial.disableLighting = true;
    this.glowMaterial.fogEnabled = false;
  }

  /** Every exterior door in the loaded chunks. */
  get furnitureSeats(): readonly FurnitureSeat[] { return this.room?.seats ?? []; }

  get doors(): readonly BuildingEntrance[] { return this.entrances; }

  /** The spot outside the door the player came in by, while they are indoors. A saved visit starts here rather than in the room. */
  get doorstep(): Position | null { return this.room?.returnTo ?? null; }

  /** The building id the player is currently inside, or null outdoors. */
  get currentBuilding(): string | null { return this.room?.outside.building ?? null; }

  setChunk(key: string, entrances: BuildingEntrance[]): void {
    if (entrances.length) this.loaded.set(key, entrances);
    else this.loaded.delete(key);
    this.entrances = [...this.loaded.values()].flat();
    const [x,z]=gridPoint(KISSAM_GRID,ELLISTON_ENTRY.u,ELLISTON_ENTRY.w);
    const entry=this.entrances.find(e=>e.building===CONFIG.residence.warren&&Math.abs(e.x-x)<0.01&&Math.abs(e.z-z)<0.01);
    if(entry)this.gallery??=courtDoors(this.scene,entry.y);
    else if(this.gallery){this.gallery.dispose();this.gallery=undefined;}
  }

  update(dt: number): void {
    const pose = this.walker.pose;
    this.gallery?.update(pose,dt);
    if (this.room) {
      this.lightFloor(this.room, pose.y);
      this.slideDoors(this.room, dt);
      const shutter = this.room.shutter;
      if (shutter && shutter.progress !== Number(shutter.open)) {
        const step = dt / shutter.seconds;
        const t = shutter.progress = shutter.open ? Math.min(1, shutter.progress + step) : Math.max(0, shutter.progress - step);
        shutter.panel.position.y = shutter.target.y + shutter.lift * t * t * (3 - 2 * t);
      }
    }
    if (this.through.busy) {
      this.through.update(dt);
      return;
    }
    if (!this.walker.sitting && this.room?.elevators.length && this.elevator(this.room, pose, dt)) return;
    if (this.room && this.roomDoors(this.room, pose, dt)) return;
    const walking = this.walker.enabled && !this.walker.riding && !this.walker.sitting && !this.walker.flying && !this.walker.squirrel;
    const gate = this.plantGates?.update(pose, dt, walking && !this.room && this.walker.motion.grounded, () => this.input.pressed(E.interaction.key));
    if (gate) {
      this.setPrompt(gate);
      return;
    }
    const shutter = this.room?.shutter;
    if (walking && shutter && walkingDoor([shutter.target], pose)) {
      if (this.input.pressed(E.interaction.key)) shutter.open = !shutter.open;
      this.setPrompt(shutter.open ? "Close café hatch" : "Open café hatch");
      return;
    }
    const target = walking ? walkingDoor(this.room ? this.room.exits : this.entrances, pose) : undefined;
    if (target && !this.room && !target.travel && !INTERIORS[target.building]) {
      this.setPrompt("Interior coming soon", true);
      return;
    }
    const pressed = target ? this.input.pressed(E.interaction.key) : false; // with no door in reach the E tap is left for rides
    if (target && pressed) {
      const { x, y, z } = pose;
      this.through.start(() => {
        if (this.room) this.leave(target);
        else if (target.travel) {
          const to = target.travel;
          this.walker.placeAt(to.x, to.y, to.z, to.yaw);
        } else this.enter(target, { x, y, z });
      });
      this.setPrompt("");
      return;
    }
    this.setPrompt(target ? (this.room ? (target.name ?? "Exit building") : target.travel?.prompt ?? `Enter ${target.name ?? "building"}`) : "");
  }

  /** Only the floor the player is on keeps its lamps: the material can light ten at once. */
  private lightFloor(room: Lobby, y: number): void {
    const current = room.floorLights.reduce((best, f) => (f.y <= y + 1 && f.y > best ? f.y : best), -Infinity);
    if (current === room.lit) return; // setEnabled resyncs every mesh in the scene
    room.lit = current;
    const group = room.floorLights.find((f) => f.y === current)?.group;
    for (const f of room.floorLights) {
      for (const l of f.lights) l.setEnabled(f.y === current || current === -Infinity);
      // Keep collision and the open stair intact while skipping hundreds of hidden bedroom doors.
      if (f.group && f.meshes) for (const m of f.meshes) m.isVisible = !group || group === f.group;
    }
  }

  /** The leaves slide apart while the floor menu or the ride holds that stop, and close again after. */
  private slideDoors(room: Lobby, dt: number): void {
    const held = this.menu ?? this.ride?.from;
    for (const d of room.doors) {
      const open = Math.min(0.97, Math.max(0, d.open + (d.stop === held ? dt : -dt) / CONFIG.elevator.slideSec));
      if (open === d.open) continue;
      d.open = open;
      for (const leaf of d.leaves) leaf.scaling.x = 1 - open;
    }
  }

  /** E at an elevator door opens the floor menu; a floor key fades out and moves the car. True while it has the controls. */
  private elevator(room: Lobby, pose: Position, dt: number): boolean {
    if (this.ride) {
      this.ride.left -= dt;
      if (this.ride.left > 0) return true;
      const { x, y, z, yaw } = this.ride.to.arrive;
      this.walker.placeAt(x, y, z, yaw);
      this.ride = undefined;
      this.events.emit("fade", { on: false });
      return true;
    }
    const at = this.walker.enabled ? walkingDoor(room.elevators, pose) as InteriorElevator | undefined : undefined;
    if (!at) {
      this.closeMenu();
      return false;
    }
    const pressed = this.input.pressed(E.interaction.key);
    if (!this.menu) {
      if (!pressed) {
        this.setPrompt("Call elevator");
        return true;
      }
      this.menu = at;
      this.setPrompt("");
      const floors = room.elevators.filter((e) => e.car === at.car && e.floor !== at.floor).map((e) => e.floor);
      this.events.emit("elevatorMenu", { floors });
      return true;
    }
    const to = room.elevators.find((e) => e.car === at.car && e.floor !== at.floor && this.input.pressed(e.floor === "B" ? "KeyB" : `Digit${e.floor}`));
    if (to) {
      this.closeMenu();
      this.ride = { from: at, to, left: CONFIG.alumniInterior.elevatorFadeSec };
      this.events.emit("fade", { on: true });
    } else if (pressed) this.closeMenu();
    return true;
  }

  private closeMenu(): void {
    if (!this.menu) return;
    this.menu = undefined;
    this.events.emit("elevatorMenu", { floors: [] });
  }

  private roomDoors(room: Lobby, pose: Position, dt: number): boolean {
    let nearest: Lobby["hinged"][number] | undefined;
    let distance: number = E.interaction.reach;
    const p = CONFIG.planInterior;
    for (const state of room.hinged) {
      const { door, panels, angle, target } = state;
      const dx = pose.x - door.x, dz = pose.z - door.z;
      const along = dx * door.tx + dz * door.tz;
      const across = dz * door.tx - dx * door.tz;
      const sameLevel = Math.abs(pose.y - door.y) < E.interaction.heightReach;
      if (sameLevel && Math.abs(along) < door.width / 2 + E.interaction.sideReach && Math.abs(across) < distance) {
        nearest = state;
        distance = Math.abs(across);
      }
      if (angle === target) continue;
      const step = dt / p.swingSeconds;
      const next = angle + Math.max(-step, Math.min(step, target - angle));
      // Check distance to each moving panel before rotating it through the player.
      const blocked = sameLevel && door.leaves.some(({ side }) => {
        const x = along * side + door.width / 2;
        const a = next * Math.PI / 2;
        const t = Math.max(0, Math.min(door.width / panels.length, x * Math.cos(a) + across * Math.sin(a)));
        return Math.hypot(x - t * Math.cos(a), across - t * Math.sin(a)) < CONFIG.student.radius + p.leafDepth / 2;
      });
      if (blocked) continue;
      state.angle = next;
      panels.forEach((mesh, i) => {
        mesh.rotation.y = Math.atan2(-door.tz, door.tx) - door.leaves[i]!.side * next * Math.PI / 2;
        mesh.computeWorldMatrix(true);
      });
    }
    if (!nearest || !this.walker.enabled || this.walker.sitting || this.walker.riding || this.walker.flying || this.walker.squirrel) return false;
    const d = nearest.door;
    this.setPrompt(`${nearest.target ? "Close" : "Open"} ${d.name}`);
    if (this.input.pressed(E.interaction.key)) {
      nearest.target = nearest.target ? 0 : (pose.z - d.z) * d.tx > (pose.x - d.x) * d.tz ? -1 : 1;
    }
    return true;
  }

  private setPrompt(text: string, info = false): void {
    if (text === this.prompt) return;
    this.prompt = text;
    this.events.emit("doorPrompt", { text, info });
  }

  private enter(door: BuildingEntrance, approach: Position): void {
    this.enterFitted(INTERIORS[door.building]!, door, approach);
  }

  private enterFitted(source: InteriorSource, door: BuildingEntrance, approach: Position): void {
    const built = source.build(door);
    const y = source.elevation;
    const parts = [{ id: "", ...built }, ...(built.storeys ?? [])];
    const partMeshes = parts.map((part) => [
      buildMesh(`${source.name}${part.id}Solid`, part.solid, this.material, this.scene, y, true),
      buildMesh(`${source.name}${part.id}Detail`, part.detail, this.material, this.scene, y, false),
      buildMesh(`${source.name}${part.id}Glow`, part.glow, this.glowMaterial, this.scene, y, false),
      buildMesh(`${source.name}${part.id}Glass`, part.glass, this.glassMaterial, this.scene, y, true),
    ].filter((m): m is Mesh => m !== null));
    const clear = built.clear ? buildMesh(`${source.name}Clear`, built.clear, this.clearMaterial, this.scene, y, true) : null;
    const meshes = partMeshes.flat().concat(clear ? [clear] : []);
    // One static sheet for small printed details. Its lifetime matches the fitted room.
    let doorMaterial=this.material;
    if (built.decals) {
      const { mesh, size, paint } = built.decals;
      const texture = new DynamicTexture(source.name + "Print", size, this.scene, true);
      paint(texture.getContext() as unknown as CanvasRenderingContext2D);
      texture.hasAlpha = true;
      uploadOnce(texture);
      const print = new StandardMaterial(source.name + "Print", this.scene);
      print.diffuseTexture = texture;
      print.disableLighting = true;
      print.emissiveColor = Color3.White();
      print.fogEnabled = false;
      const labels = buildMesh(source.name + "Labels", mesh, print, this.scene, y, false)!;
      if(built.decals.surfaceFinish) {
        // Reuse the residence sheet for lit plaster and maple. Unprinted
        // solid faces have UV (0,0), in the white margin of the sheet.
        texture.wrapU=texture.wrapV=0;
        const finish=this.material.clone(source.name+"Finish");
        finish.diffuseTexture=texture;
        doorMaterial=finish;
        for(const group of partMeshes)for(const m of group)if(m.name.endsWith("Solid"))m.material=finish;
        labels.onDisposeObservable.addOnce(()=>finish.dispose());
      }
      labels.onDisposeObservable.addOnce(() => print.dispose(false, true));
      meshes.push(labels);
    }
    for (const [name, data, material] of [
      ["ExteriorWindows", built.exteriorWindows, this.exteriorMaterial],
      ["TintedWindows", built.tintedWindows, this.tintedMaterial],
    ] as const) {
      if (data) {
        const panes = buildMesh(source.name + name, data, material, this.scene, y, true);
        if (panes) {
          // Pane color comes entirely from the material, independent of the frame or wall finish.
          panes.useVertexColors = false;
          meshes.push(panes);
        }
      }
    }
    const walk = built.walk && buildMesh(`${source.name}Walk`, built.walk, this.material, this.scene, y, true);
    if (walk) {
      walk.isVisible = false;
      meshes.push(walk);
    }

    const hinged = (built.roomDoors ?? []).map((door) => ({
      door, angle: 0, target: 0,
      panels: door.leaves.map(({ data, side }) => {
        const mesh = buildMesh(source.name + door.name, data, doorMaterial, this.scene, 0, true)!;
        mesh.unfreezeWorldMatrix();
        mesh.position.set(door.x - side * door.tx * door.width / 2, door.y, door.z - side * door.tz * door.width / 2);
        mesh.rotation.y = Math.atan2(-door.tz, door.tx);
        mesh.computeWorldMatrix(true);
        meshes.push(mesh);
        const index = parts.findIndex((part) => Math.abs(y + ((part as Partial<InteriorStorey>).y ?? 0) - door.y) < 0.01);
        partMeshes[index]?.push(mesh);
        return mesh;
      }),
    }));
    const isolate = built.isolateLights === true;
    const perPart = parts.map((part, floor) => ({
      group: part.renderGroup, meshes: partMeshes[floor],
      // Level 1 is the base part; storeys sit at their own level. Isolated storeys all stay lit, so they share one level.
      y: y + ((part as Partial<InteriorStorey>).y ?? (floor && !isolate ? CONFIG.alumniInterior.levels[part.id as keyof typeof CONFIG.alumniInterior.levels] : 0)),
      lights: part.lights.map((l, idx) => {
        const pl = new PointLight(`${source.name}${part.id}Light_${idx}`, new Vector3(l.x, l.y, l.z), this.scene);
        pl.diffuse = new Color3(...source.lightColor);
        pl.specular = new Color3(0.25, 0.2, 0.15);
        pl.intensity = l.intensity;
        pl.range = l.range;
        // Each light reaches only its own storey, so every storey gets the full light budget.
        if (isolate) pl.includedOnlyMeshes = partMeshes[floor]!;
        return pl;
      }),
    }));
    const floorLights = isolate ? [{ y, lights: perPart.flatMap((f) => f.lights) }] : perPart;
    const lights = floorLights.flatMap((f) => f.lights);

    const doors = (built.elevators ?? []).map((stop) => ({
      stop,
      open: 0,
      leaves: stop.leaves.map((leaf, i) => {
        const mesh = buildMesh(`${source.name}Lift${stop.car}${stop.floor}_${i}`, leaf.mesh, this.material, this.scene, y, false)!;
        mesh.unfreezeWorldMatrix();
        mesh.position.set(leaf.x, stop.y, leaf.z);
        mesh.rotation.y = stop.yaw;
        perPart.find((f) => f.group && Math.abs(f.y - stop.y) < 0.01)?.meshes?.push(mesh);
        meshes.push(mesh);
        return mesh;
      }),
    }));
    let shutter: Lobby["shutter"];
    if (built.shutter) {
      const { mesh, target, lift, seconds } = built.shutter;
      const panel = buildMesh(source.name + "Shutter", mesh, this.material, this.scene, y, true)!;
      panel.unfreezeWorldMatrix();
      meshes.push(panel);
      const open = built.shutter.initiallyOpen ?? false;
      panel.position.y = target.y + (open ? lift : 0);
      shutter = { target, lift, seconds, panel, open, progress: Number(open) };
    }
    const arrival = built.spawn(door);
    const outsideDoors = this.entrances.filter((e) => e.building === door.building);
    const seats = parts.flatMap((part) => (part.seats ?? []).map((seat) => ({ ...seat, y: seat.y + y })));
    this.room = { hinged, shutter, seats, meshes, lights, doors, outsideDoors, outsideFor: built.outsideFor, exits: built.exits, elevators: built.elevators ?? [], floorLights, outside: door, returnTo: approach, arrival };
    this.walker.setIndoors(true);
    this.events.emit("indoorsChanged", { indoors: true, room: source.networkRoom });
    this.walker.placeAt(arrival.x, arrival.y, arrival.z, arrival.yaw);
  }

  /** Screenshot scripts (dev builds only): step straight into an interior, from no door in particular. */
  visit(buildingId: string, plan?: InteriorPlan): { exits: BuildingEntrance[]; elevators: InteriorElevator[]; floors: number[]; spawn: Position } | null {
    if (plan) INTERIORS[buildingId] = planSource(plan);
    const source = INTERIORS[buildingId];
    if (!source) return null;
    if (this.room) this.leave();
    const { x, y, z } = this.walker.pose; // leaving brings you back here
    const door: BuildingEntrance = { building: buildingId, x, y, z, nx: 0, nz: 1, width: 1, height: 2 };
    this.enterFitted(source, door, door);
    const room = this.room as Lobby | undefined;
    return room ? { exits: room.exits, elevators: room.elevators, floors: room.floorLights.map((f) => f.y), spawn: room.arrival } : null;
  }

  /** K while stuck indoors: back to the inside of the entrance used. False when not indoors or mid transition. */
  respawnInside(): boolean {
    const room = this.room;
    if (!room || this.through.busy) return false;
    this.closeMenu();
    this.ride = undefined;
    const a = room.arrival;
    this.walker.placeAt(a.x, a.y, a.z, a.yaw);
    return true;
  }

  leave(via?: BuildingEntrance): void {
    if (!this.room) return;
    const room = this.room;
    const matched = via && room.outsideFor?.(via, room.outsideDoors ?? []);
    const out = matched ?? room.outside;
    const step = E.interaction.arriveStep;
    const { x, y, z } = matched ? { x: matched.x + matched.nx * step, y: matched.y, z: matched.z + matched.nz * step } : room.returnTo;
    this.room = undefined;
    this.closeMenu();
    this.ride = undefined;
    this.walker.setIndoors(false);
    this.events.emit("indoorsChanged", { indoors: false });
    for (const m of room.meshes) m.dispose();
    for (const l of room.lights) l.dispose();
    this.walker.placeAt(x, y, z, Math.atan2(out.nx, out.nz));
  }

  dispose(): void {
    if (this.room) this.leave();
    this.gallery?.dispose();
    this.plantGates?.dispose();
    this.material.dispose();
    this.glassMaterial.dispose();
    this.glowMaterial.dispose();
    this.clearMaterial.dispose();
    this.unsubscribeTime();
    this.exteriorMaterial.dispose();
    this.tintedMaterial.dispose();
    this.setPrompt("");
  }
}
