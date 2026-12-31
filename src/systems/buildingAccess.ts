import { uploadOnce } from "../core/gpuMemory";
import type { FurnitureSeat } from "../props/furnitureSeats";
import { ClusteredLightContainer, Color3, DynamicTexture, Mesh, PointLight, type Scene, StandardMaterial, Vector3, VertexBuffer, VertexData } from "@babylonjs/core";
import type { Light } from "@babylonjs/core/Lights/light";
import { FloorIndex } from "../props/floorIndex";
import { indoorLookup, SURFACE_NAMES, type SurfaceName } from "../world/surfaces";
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
import type { RoomLayout } from "./roomStrollers";
import { DoorTransition } from "./doorTransition";
import { SwingDoors } from "./swingDoors";
import { doorway, pointedAt, pointedOf } from "../player/pointing";
import { walkingDoor, type BuildingEntrance } from "../world/buildingEntrances";
import type { MeshData } from "../world/buildingGeometry";
import type { InteriorBuild, InteriorElevator, InteriorStorey, RoomDoor } from "../world/interiorParts";
import { ALDEAN_STAIRS, ALDEAN_STOOLS } from "../../shared/broadway/south";
import { street, toStreet } from "../../shared/broadway/frame";
import { LOTS, lotPoint } from "../../shared/broadway/lots";
import { ANNEX_LOT, CENTRAL_LOT } from "../../shared/honkyTonkPlan";
import { ANNEX as LUCKY_ANNEX, DOOR_NAME as LUCKY_DOOR, SALOON as LUCKY_SALOON } from "../../shared/luckyClubPlan";
import { HALL_DOOR, HALL_LOT } from "../../shared/foodHallPlan";
import { ROBERTS_LOT } from "../../shared/robertsPlan";
import { TOOTSIES_DECK_DOOR, TOOTSIES_LOT } from "../../shared/tootsiesPlan";
import { steady } from "../world/steadyFaces";
import { GARAGE_DOORS, GARAGE_LOT } from "../../shared/garagePlan";
import { runLiveScreen } from "../world/liveScreen";
import type { K1Boards } from "../world/k1Hall";
import { K1_HALL } from "../../shared/k1Track";
import { buildPlanInterior, type PlanInteriorBuild } from "../world/planInterior";
import { applyFinishes, litLike } from "../world/finishMaterial";
import { tagSurface } from "../world/hyperMaterial";
import { EBI_RESIDENCE } from "../../shared/interiors/ebi";
import { EBI_GAME } from "../../shared/interiors/ebiGame";
import { EBI_OUTSIDE_UNITS, EBI_UNIT_DOORS, ebiPublicDoors, ebiRoom } from "../../shared/interiors/ebiRooms";
import { INTERIOR_PLANS } from "../../shared/interiors";
import { PEABODY_LIBRARY_INTERIOR } from "../../shared/interiors/peabodyLibrary";
import type { InteriorPlan } from "../../shared/interiorPlan";

const E = CONFIG.entrances;
const I = CONFIG.ebiInterior;
const Lift = CONFIG.elevator;
const NO_SEATS: readonly FurnitureSeat[] = [];

// Lightweight door metadata extracted so the bespoke interior builders stay in lazy-loaded chunks.
const CASA_LOT = "way/465276092";
const CANDY_LOT = "way/465276098";
const casaDoors = (id: string): string[] => {
  const l = LOTS.find((q) => q.id === id)!;
  return [...l.doors, ...(l.extra?.doors ?? [])].map((d) => d.name ?? l.name).filter((n) => n.includes("Casa Rosa"));
};
const CASA_ROSA_DOORS: Readonly<Record<string, readonly string[]>> = { [CASA_LOT]: casaDoors(CASA_LOT), [CANDY_LOT]: casaDoors(CANDY_LOT) };
const LUCKY_LOTS = [LUCKY_SALOON, LUCKY_ANNEX] as const;
const HONKY_TONK_DOORS: Readonly<Record<string, readonly string[]>> = Object.fromEntries(
  [CENTRAL_LOT, ANNEX_LOT].map((id) => {
    const l = LOTS.find((q) => q.id === id)!;
    return [id, l.doors.map((d) => d.name ?? l.name)];
  }),
);
const robertsLot = LOTS.find((l) => l.id === ROBERTS_LOT)!;
const ROBERTS_DOORS: readonly string[] = [...new Set(robertsLot.doors.map((d) => d.name ?? robertsLot.name))];
const tootsiesLot = LOTS.find((l) => l.id === TOOTSIES_LOT)!;
const tootsiesHasDeckDoor = (tootsiesLot.extra?.doors ?? []).some((d) => d.name === TOOTSIES_DECK_DOOR);
const TOOTSIES_DOORS: readonly string[] = [...new Set([...tootsiesLot.doors.map((d) => d.name ?? tootsiesLot.name), ...(tootsiesHasDeckDoor ? [TOOTSIES_DECK_DOOR] : [])])];

type InteriorBuilder = (door: BuildingEntrance, boards: K1Boards) => PlanInteriorBuild;
interface InteriorSource {
  networkRoom?: string;
  inProgress?: true;
  entranceNames?: readonly string[];
  /** Other buildings with doors into the same rooms. */
  shares?: readonly string[];
  name: string;
  elevation: number;
  build?: InteriorBuilder;
  load?: () => Promise<InteriorBuilder>;
  lightColor: readonly [number, number, number];
  glass?: InteriorPlan["glass"];
}

function lazyBuilder(loader: () => Promise<InteriorBuilder>): () => Promise<InteriorBuilder> {
  let pending: Promise<InteriorBuilder> | undefined;
  return () => (pending ??= loader().catch((err: unknown) => { pending = undefined; throw err; }));
}

// Lightweight Aldean landing and rooftop seating helpers so aldeanInterior.ts stays lazy-loaded.
const aldeanLot = LOTS.find((l) => l.id === CONFIG.aldean.buildingId)!;
const [aldeanU, aldeanW] = lotPoint(aldeanLot, 0);
const aldeanPoint = (x: number, b: number) => street(aldeanU - x, aldeanW + b);
const aldeanLocal = (x: number, z: number): [number, number] => { const [a, c] = toStreet(x, z); return [aldeanU - a, c - aldeanW]; };
const aldeanTop = { from: 9.3, to: aldeanLot.height, x: [13.65, 15.7] as const, head: 20 };
const [aAx, aAz] = aldeanPoint((aldeanTop.x[0] + aldeanTop.x[1]) / 2, aldeanTop.head);
const [aBx, aBz] = aldeanPoint((aldeanTop.x[0] + aldeanTop.x[1]) / 2, aldeanTop.head - 1);
const aldeanDown = Math.atan2(aBx - aAx, aBz - aAz);
const atAldeanLanding = (p: { x: number; y: number; z: number }): boolean => {
  const [x, b] = aldeanLocal(p.x, p.z);
  return p.y >= CONFIG.aldean.elevation + aldeanTop.to - 0.2 && x >= aldeanTop.x[0] && x <= aldeanTop.x[1] && b >= aldeanTop.head;
};
const aldeanSeats = (entry: BuildingEntrance): FurnitureSeat[] =>
  ALDEAN_STOOLS.map((a) => {
    const [x, z] = aldeanPoint(a, 19.25);
    return { x, z, y: entry.y, yaw: aldeanDown + Math.PI, kind: "chair", height: 0.74 };
  });

/** Buildings with a fitted interior, keyed by building id. Every other door only says one is coming. */
const INTERIORS: Record<string, InteriorSource> = {
  [CONFIG.aldean.buildingId]: {
    name: "aldeanInterior",
    elevation: CONFIG.aldean.elevation,
    load: lazyBuilder(() => import("../world/aldeanInterior").then((m) => steady(m.buildAldean))),
    lightColor: CONFIG.aldean.lightColor,
  },
  [I.buildingId]: {
    name: "ebiInterior",
    elevation: I.elevation,
    load: lazyBuilder(() => import("../world/ebiInterior").then((m) => () => m.buildEbiInterior())),
    lightColor: [1.0, 0.92, 0.78],
  },
  [CONFIG.alumniInterior.buildingId]: {
    name: "alumniInterior",
    elevation: CONFIG.alumniInterior.elevation,
    load: lazyBuilder(() => import("../world/alumniInterior").then((m) => () => m.buildAlumniInterior())),
    lightColor: CONFIG.alumniInterior.pointLightColor,
  },
  [CONFIG.rothschildInterior.buildingId]: {
    name: "rothschildInterior",
    elevation: CONFIG.rothschildInterior.elevation,
    load: lazyBuilder(() => import("../world/rothschildInterior").then((m) => m.buildRothschildInterior)),
    lightColor: CONFIG.rothschildInterior.lightColor,
  },
  [CONFIG.kissamInterior.buildingId]: {
    name: "kissamInterior",
    elevation: CONFIG.kissamInterior.elevation,
    load: lazyBuilder(() => import("../world/kissamInterior").then((m) => () => m.buildKissamInterior())),
    lightColor: CONFIG.kissamInterior.pointLightColor,
  },
};
const loadResidence = lazyBuilder(() => import("../world/warrenInterior").then((m) => (door) => m.buildResidence(door.building)));
for (const id of [CONFIG.residence.warren, CONFIG.residence.moore]) {
  INTERIORS[id] = {
    name: id === CONFIG.residence.warren ? "warrenInterior" : "mooreInterior",
    elevation: CONFIG.residence.elevation,
    load: () => loadResidence().then((fn) => (door, boards) => fn({ ...door, building: id }, boards)),
    lightColor: CONFIG.residence.lightColor,
  };
}
const loadKirkland = lazyBuilder(() => import("../world/kirklandInterior").then((m) => m.buildKirklandInterior));
INTERIORS[CONFIG.kirklandInterior.buildingId] = {
  name: "kirklandInterior",
  elevation: CONFIG.kirklandInterior.elevation,
  load: loadKirkland,
  lightColor: [1.0, 0.93, 0.8],
};
INTERIORS[CONFIG.stAugustineInterior.buildingId] = {
  name: "stAugustineInterior",
  elevation: CONFIG.stAugustineInterior.elevation,
  load: lazyBuilder(() => import("../world/stAugustineInterior").then((m) => m.buildStAugustineInterior)),
  lightColor: CONFIG.stAugustineInterior.lightColor,
};
const loadMayfield = lazyBuilder(() => import("../world/mayfieldInterior").then((m) => m.buildMayfieldInterior));
for (const id of CONFIG.mayfieldInterior.blocks) {
  INTERIORS[id] = { name: "mayfieldInterior", elevation: CONFIG.mayfieldInterior.elevation, load: loadMayfield, lightColor: CONFIG.mayfieldInterior.lightColor };
}
// Casa Rosa is entered from two lots: its own front door, and the candy shop's side door and roof deck.
const loadCasaRosa = lazyBuilder(() => import("../world/casaRosaInterior").then((m) => steady(m.buildCasaRosaInterior)));
for (const [id, entranceNames] of Object.entries(CASA_ROSA_DOORS)) {
  INTERIORS[id] = { name: "casaRosaInterior", elevation: CONFIG.casaRosa.elevation, load: loadCasaRosa, lightColor: CONFIG.casaRosa.lightColor, entranceNames, shares: Object.keys(CASA_ROSA_DOORS) };
}
const loadLuckyClub = lazyBuilder(() => import("../world/luckyClubInterior").then((m) => steady(m.buildLuckyClubInterior)));
for (const id of LUCKY_LOTS) {
  INTERIORS[id] = { name: "luckyClubInterior", elevation: CONFIG.luckyClub.elevation, load: loadLuckyClub, lightColor: CONFIG.luckyClub.lightColor, entranceNames: [LUCKY_DOOR], shares: LUCKY_LOTS };
}
// Honky Tonk Central is two buildings side by side with a front door each.
const loadHonkyTonk = lazyBuilder(() => import("../world/honkyTonkInterior").then((m) => steady(m.buildHonkyTonkInterior)));
for (const [id, entranceNames] of Object.entries(HONKY_TONK_DOORS)) {
  INTERIORS[id] = { name: "honkyTonkInterior", elevation: CONFIG.honkyTonk.elevation, load: loadHonkyTonk, lightColor: CONFIG.honkyTonk.lightColor, entranceNames, shares: Object.keys(HONKY_TONK_DOORS) };
}
INTERIORS[HALL_LOT] = {
  name: "foodHallInterior",
  elevation: CONFIG.foodHall.elevation,
  load: lazyBuilder(() => import("../world/foodHallInterior").then((m) => steady(m.buildFoodHallInterior))),
  lightColor: CONFIG.foodHall.lightColor,
  entranceNames: [HALL_DOOR],
};
INTERIORS[ROBERTS_LOT] = {
  name: "robertsInterior",
  elevation: CONFIG.barInteriors.roberts,
  load: lazyBuilder(() => import("../world/robertsInterior").then((m) => steady(m.buildRobertsInterior))),
  lightColor: CONFIG.barInteriors.lightColor,
  entranceNames: ROBERTS_DOORS,
};
INTERIORS[TOOTSIES_LOT] = {
  name: "tootsiesInterior",
  elevation: CONFIG.barInteriors.tootsies,
  load: lazyBuilder(() => import("../world/tootsiesInterior").then((m) => steady(m.buildTootsiesInterior))),
  lightColor: CONFIG.barInteriors.lightColor,
  entranceNames: TOOTSIES_DOORS,
};
INTERIORS[GARAGE_LOT] = {
  name: "garageInterior",
  elevation: CONFIG.garage.elevation,
  load: lazyBuilder(() => import("../world/garageInterior").then((m) => steady(m.buildGarageInterior))),
  lightColor: CONFIG.garage.lightColor,
  entranceNames: Object.values(GARAGE_DOORS),
};
// No campus door leads here: a ride does (travelTo).
INTERIORS[CONFIG.kartRace.buildingId] = {
  networkRoom: "k1-speed",
  name: "k1Hall",
  elevation: K1_HALL.y,
  load: lazyBuilder(() => import("../world/k1Hall").then((m) => (_door, boards) => m.buildK1Hall(boards))),
  lightColor: CONFIG.kartRace.lightColor,
};
/** Interiors written as data (shared/interiors) need no code of their own. */
const planSource = (plan: InteriorPlan): InteriorSource => ({
  networkRoom: plan.networkRoom, name: `${plan.slug}Interior`, elevation: plan.elevation, build: () => buildPlanInterior(plan), lightColor: plan.lightColor ?? CONFIG.planInterior.lightColor, glass: plan.glass,
  entranceNames: plan.entranceNames, inProgress: plan.inProgress, shares: plan.shares && [plan.buildingId, ...plan.shares],
});
// EBI holds separate interiors: the residence, the game room and a few units, each behind doors of its own name. Its other doors lead to the public halls.
const publicEbi = INTERIORS[I.buildingId]!;
const ebiNamed = [EBI_GAME, ...Object.entries(EBI_OUTSIDE_UNITS).map(([name, code]) => ({ ...ebiRoom(code), entranceNames: [name] }))].map(planSource);
const publicRestrooms = ebiPublicDoors(I.elevation);
for (const plan of INTERIOR_PLANS) for (const id of [plan.buildingId, ...(plan.shares ?? [])]) INTERIORS[id] = planSource(plan);
// Peabody Library's plan gets the vault, arches and glass over its hall from a module of its own.
INTERIORS[PEABODY_LIBRARY_INTERIOR.buildingId] = {
  ...planSource(PEABODY_LIBRARY_INTERIOR), build: undefined,
  load: lazyBuilder(() => import("../world/peabodyLibraryRotunda").then((m) => () => m.addPeabodyRotunda(buildPlanInterior(PEABODY_LIBRARY_INTERIOR)))),
};
// Snapshot the playable buildings before any temporary editor previews register plans.
export const interiorBuildingIds: ReadonlySet<string> = new Set(Object.keys(INTERIORS).filter(id => id !== CONFIG.kartRace.buildingId));

const allowsEntrance = (source: InteriorSource | undefined, door: BuildingEntrance): boolean =>
  !!source && (!source.entranceNames || source.entranceNames.includes(door.name ?? ""));
export function interiorForDoor(door: BuildingEntrance): InteriorSource | undefined {
  const named = door.building === I.buildingId && ebiNamed.find((source) => allowsEntrance(source, door));
  if (named) return named;
  const source = INTERIORS[door.building];
  if (allowsEntrance(source, door)) return source;
  return door.building === I.buildingId ? publicEbi : undefined;
}
type Position = Pick<BuildingEntrance, "x" | "y" | "z">;

interface LiftDoor {
  stop: InteriorElevator;
  leaves: Mesh[];
  barrier: Mesh;
  open: number;
}

interface LiftSession {
  door: LiftDoor;
  stops: LiftDoor[];
  inside: boolean;
  boarded: boolean;
  ride?: { destination: number; current: number; left: number };
}

interface Lobby {
  unitDoors?: typeof EBI_UNIT_DOORS;
  hallReturn?: Lobby["arrival"];
  floor?: FloorIndex; // built on the first step inside
  /** The same room for the people who walk about in it. */
  layout: RoomLayout;
  seats: FurnitureSeat[];
  meshes: Mesh[];
  shutter?: { target: BuildingEntrance; panel: Mesh; lift: number; seconds: number; open: boolean; progress: number };
  lights: Light[];
  outside: BuildingEntrance;
  returnTo: Position;
  /** Where the player appeared on entering: the inside of the door they came through. */
  arrival: { x: number; y: number; z: number; yaw: number };
  exits: BuildingEntrance[];
  elevators: InteriorElevator[];
  floorLights: Array<{ y: number; lights: Light[]; group?: string; meshes?: Mesh[]; /** Drawn only on this floor. */ own?: Mesh[] }>;
  lit?: number;
  /** The building's outside doors, noted while its chunk was loaded. */
  outsideDoors?: BuildingEntrance[];
  outsideFor?: InteriorBuild["outsideFor"];
  swinging?: SwingDoors;
  hinged: Array<{
    door: RoomDoor;
    panels: Mesh[];
    angle: number;
    target: number;
  }>;
  /** Track barrier collider kept solid while driving a kart, passable on foot for spectators. */
  trackGuard?: Mesh;
  doors: LiftDoor[];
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
  tagSurface(mesh, data.colors, "indoors");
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
  /** Draws the timing boards in the K1 hall: main hands over the race system's painter. */
  kartBoards: K1Boards = { live: () => {}, top: () => {} };
  private gallery?: ReturnType<typeof courtDoors>;
  private loaded = new Map<string, BuildingEntrance[]>();
  private entrances: BuildingEntrance[] = [];
  rooftopSeats: readonly FurnitureSeat[] = NO_SEATS;
  private room: Lobby | undefined;
  private prompt = "";
  private readonly through: DoorTransition;
  private loadingInterior = false;
  private enterSeq = 0;
  private lift: LiftSession | undefined;
  private liftChoice: string | undefined;
  private readonly unsubscribeLift: () => void;
  private readonly material: StandardMaterial;
  private readonly glassMaterial: StandardMaterial;
  private readonly glowMaterial: StandardMaterial;
  private readonly clearMaterial: StandardMaterial;
  private readonly exteriorMaterial: StandardMaterial;
  private readonly tintedMaterial: StandardMaterial;
  private readonly unsubscribeTime: () => void;

  constructor(private scene: Scene, private input: Input, private walker: Walker, private events: EventBus, destinationReady: () => boolean) {
    this.unsubscribeLift = events.on("elevatorSelect", ({ floor }) => {
      if (input.active && this.lift?.inside && !this.lift.ride) this.liftChoice = floor;
    });
    this.through = new DoorTransition({
      dolly: (s) => { walker.dolly = s; },
      fade: (on) => events.emit("fade", { on }),
      ready: () => {
        if (this.loadingInterior) return false;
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
    this.material.maxSimultaneousLights = CONFIG.planInterior.surfaceLamps + 2;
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

  get furnitureSeats(): readonly FurnitureSeat[] { return this.room?.seats ?? NO_SEATS; }

  /** Keep passersby out of private rooms while leaving desks usable by players. */
  get publicSeats(): readonly FurnitureSeat[] { return this.room?.hallReturn ? NO_SEATS : this.furnitureSeats; }

  /** Every exterior door in the loaded chunks. */
  get doors(): readonly BuildingEntrance[] { return this.entrances; }

  /** The room the player is in, for the people who walk about in it, or null outdoors. */
  get layout(): RoomLayout | null { return this.room?.hallReturn ? null : this.room?.layout ?? null; }

  /** The spot outside the door the player came in by, while they are indoors. A saved visit starts here rather than in the room. */
  get doorstep(): Position | null { return this.room?.returnTo ?? null; }

  /** The building id the player is currently inside, or null outdoors. */
  get currentBuilding(): string | null { return this.room?.outside.building ?? null; }

  /** Lucky has its own live show. Only the other honky-tonks use the street band's indoor mix. */
  get broadwayBar(): boolean {
    const id = this.currentBuilding;
    return !!id && (id === CONFIG.aldean.buildingId || id in CASA_ROSA_DOORS || id in HONKY_TONK_DOORS || id === ROBERTS_LOT || id === TOOTSIES_LOT);
  }

  /** Whether the room's cafe hatch is open, or null when the room has none. */
  get hatchOpen(): boolean | null { return this.room?.shutter?.open ?? null; }

  /** The barista puts the hatch back up. */
  openHatch(): void { if (this.room?.shutter) this.room.shutter.open = true; }

  /** Opens a door inside the room, away from the player, or closes it. */
  swingDoor(name: string, open: boolean): void {
    const state = this.room?.hinged.find((h) => h.door.name === name);
    if (state && !!state.target !== open) this.swing(state);
  }

  private swing(state: Lobby["hinged"][number]): void {
    const d = state.door, pose = this.walker.pose;
    state.target = state.target ? 0 : (pose.z - d.z) * d.tx > (pose.x - d.x) * d.tz ? -1 : 1;
  }

  setChunk(key: string, entrances: BuildingEntrance[]): void {
    if (entrances.length) this.loaded.set(key, entrances);
    else this.loaded.delete(key);
    this.entrances = [...this.loaded.values()].flat();
    const deck = this.entrances.find(d => d.name === ALDEAN_STAIRS);
    this.rooftopSeats = deck ? aldeanSeats(deck) : NO_SEATS;
    const [x,z]=gridPoint(KISSAM_GRID,ELLISTON_ENTRY.u,ELLISTON_ENTRY.w);
    const entry=this.entrances.find(e=>e.building===CONFIG.residence.warren&&Math.abs(e.x-x)<0.01&&Math.abs(e.z-z)<0.01);
    if(entry)this.gallery??=courtDoors(this.scene,entry.y);
    else if(this.gallery){this.gallery.dispose();this.gallery=undefined;}
  }

  /** The material of the room's floor under a point at foot height, or null outdoors. */
  floorAt(x: number, y: number, z: number): SurfaceName | null {
    if (!this.room) return null;
    const S = CONFIG.audio.step;
    this.room.floor ??= new FloorIndex(this.room.meshes.filter((m) => /(Solid|Detail)$/.test(m.name)).map((m) => ({
      positions: m.getVerticesData(VertexBuffer.PositionKind)!, indices: m.getIndices()!, colors: m.getVerticesData(VertexBuffer.ColorKind)!, y: m.position.y,
    })));
    const color = this.room.floor.at(x, y, z, S.floorAbove, S.floorBelow);
    return color && SURFACE_NAMES[(this.floorNames ??= indoorLookup())(...color)]!;
  }
  private floorNames?: ReturnType<typeof indoorLookup>;

  update(dt: number): void {
    const pose = this.walker.pose;
    this.gallery?.update(pose,dt);
    if (this.room) {
      if (this.room.trackGuard) this.room.trackGuard.checkCollisions = this.walker.kart !== null;
      this.lightFloor(this.room, pose.y);
      this.slideDoors(this.room, dt);
      if (this.room.swinging?.update(pose, this.passersby(), dt)) this.walker.clearWallStop();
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
    if (this.room?.doors.length && this.elevator(this.room, pose, dt)) return;
    if (this.room && this.roomDoors(this.room, pose, dt)) return;
    const walking = this.walker.enabled && !this.walker.riding && !this.walker.sitting && !this.walker.flying && !this.walker.squirrel
      && (!!this.room || !this.walker.inGame()); // nobody goes in during a game, but a round of tag never shuts anyone inside
    if (walking && this.room && this.currentBuilding === CONFIG.aldean.buildingId && atAldeanLanding(pose)) {
      const exit = this.room.exits[1]!;
      this.setPrompt("");
      this.through.start(() => this.leave(exit));
      return;
    }
    const gate = this.plantGates?.update(pose, dt, walking && !this.room && this.walker.motion.grounded, () => this.input.pressed(E.interaction.key));
    if (gate) {
      this.setPrompt(gate);
      return;
    }
    const shutter = this.room?.shutter;
    if (walking && shutter && this.pointedDoor([shutter.target], pose, CONFIG.alumniInterior.cafe.hatchReach)) {
      if (this.input.pressed(E.interaction.key)) shutter.open = !shutter.open;
      this.setPrompt(shutter.open ? "Close café hatch" : "Open café hatch");
      return;
    }
    const swing = walking ? this.room?.swinging?.pointed(this.walker.pointer, pose) : undefined;
    if (swing && swing.far < this.seatFar) {
      this.setPrompt(swing.open ? "Close door" : "Open door");
      if (this.input.pressed(E.interaction.key)) swing.use();
      return;
    }
    const unit = walking && this.room?.unitDoors ? this.pointedDoor(this.room.unitDoors, pose, E.interaction.walkInReach) : undefined;
    const target: BuildingEntrance | undefined = unit ?? (walking ? this.pointedDoor(this.room ? this.room.exits : this.entrances, pose) : undefined);
    if (target && !this.room && !target.travel && !interiorForDoor(target)) {
      this.setPrompt("Interior coming soon", true);
      return;
    }
    const through = target?.walkIn && walkingDoor([target], pose, E.interaction.walkInReach);
    const pressed = through ? true : target ? this.input.pressed(E.interaction.key) : false; // with no door in reach the E tap is left for rides
    if (target && pressed) {
      const { x, y, z } = pose;
      this.through.start(() => {
        if (this.room && unit) {
          const room = this.room;
          const plan = ebiRoom(unit.code);
          this.releaseRoom(room);
          this.enterFitted(planSource(plan), room.outside, room.returnTo, {
            x: unit.x + unit.nx * plan.spawnStep!, z: unit.z + unit.nz * plan.spawnStep!, y: unit.y, yaw: Math.atan2(unit.nx, unit.nz),
          });
        } else if (this.room) this.leave(target);
        else if (target.travel) {
          const to = target.travel;
          this.walker.placeAt(to.x, to.y, to.z, to.yaw);
        } else this.enter(target, { x, y, z });
      });
      this.setPrompt("");
      return;
    }
    this.setPrompt(target && !target.walkIn ? (this.room ? (target.name ?? "Exit building") : target.travel?.prompt ?? `Enter ${target.name ?? "building"}${INTERIORS[target.building]?.inProgress ? " (interior in progress)" : ""}`) : "");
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
      for (const m of f.own ?? []) m.isVisible = f.y === current || current === -Infinity;
    }
  }

  /** Puts more lamps than one surface takes into one clustered light, which gives every pixel the lamps in reach of it. */
  private shareLights(name: string, cluster: boolean, lamps: PointLight[]): Light[] {
    if (!cluster || lamps.length <= CONFIG.planInterior.surfaceLamps || !ClusteredLightContainer.IsLightSupported(lamps[0]!)) return lamps;
    return [new ClusteredLightContainer(name, lamps, this.scene)];
  }

  private slideDoors(room: Lobby, dt: number): void {
    const held = this.lift?.ride ? undefined : this.lift?.door;
    for (const d of room.doors) {
      const open = Math.min(1, Math.max(0, d.open + (d === held ? dt : -dt) / Lift.slideSec));
      if (open === d.open) continue;
      d.open = open;
      d.barrier.checkCollisions = open < 1;
      if (open === 1) this.walker.clearWallStop();
      for (const leaf of d.leaves) leaf.scaling.x = 1 - open;
    }
  }

  private elevator(room: Lobby, pose: Position, dt: number): boolean {
    const session = this.lift;
    if (session?.ride) {
      const ride = session.ride;
      if (session.door.open > 0) return true;
      ride.left -= dt;
      if (ride.left > 0) return true;

      ride.current += Math.sign(ride.destination - ride.current);
      if (ride.current === ride.destination) {
        // Each landing has a copy of the same cabin. Change floors behind the closed doors.
        session.door = session.stops[ride.destination]!;
        const { cabin, y, nx, nz } = session.door.stop;
        this.walker.rescue(cabin.x - nx * Lift.depth / 2, y + Lift.floorHeight, cabin.z - nz * Lift.depth / 2);
        this.lightFloor(room, y);
        session.ride = undefined;
      } else ride.left = Lift.floorSec;
      this.showLift(session);
      return true;
    }

    const walking = this.walker.enabled && !this.walker.sitting && !this.walker.riding && !this.walker.flying && !this.walker.squirrel;
    const near = walking ? walkingDoor(room.elevators, pose) : undefined, at = session ? near : walking ? this.pointedDoor(room.elevators, pose) : undefined;
    if (session) {
      const { stop, open } = session.door;
      const dx = pose.x - stop.cabin.x, dz = pose.z - stop.cabin.z;
      const depth = -(dx * stop.nx + dz * stop.nz), side = Math.abs(dx * stop.nz - dz * stop.nx);
      const clearance = CONFIG.student.radius + Lift.doorHalfDepth;
      const level = pose.y > stop.y - E.interaction.heightReach && pose.y < stop.y + Lift.doorHeight;
      const inside = level && depth >= clearance && depth < Lift.depth && side <= stop.width / 2 + Lift.carMargin;
      if (inside !== session.inside) {
        session.inside = inside;
        session.boarded ||= inside;
        this.liftChoice = undefined;
        this.showLift(session);
      }
      if (inside) {
        const picked = this.liftChoice;
        this.liftChoice = undefined;
        if (walking && open === 1) {
          const destination = session.stops.findIndex(({ stop: next }) => next !== stop && (
            next.floor === picked || (next.floor === "B" ? this.input.pressed("KeyB") : this.input.pressed(`Digit${next.floor}`))
          ));
          if (destination >= 0) {
            session.door.barrier.checkCollisions = true;
            session.ride = { destination, current: session.stops.indexOf(session.door), left: Lift.floorSec };
            this.showLift(session);
          }
        }
        return true;
      }
      const threshold = level && Math.abs(depth) < clearance && side < stop.width / 2 + clearance;
      if (threshold) return true;
      if (!session.boarded && at === stop) {
        this.setPrompt("Step into elevator", true);
        return true;
      }
      this.closeLift();
    }
    if (!at) return false;
    this.setPrompt("Call elevator");
    if (this.input.pressed(E.interaction.key)) {
      const door = room.doors.find((d) => d.stop === at)!;
      const stops = room.doors.filter((d) => d.stop.car === door.stop.car).sort((a, b) => a.stop.y - b.stop.y);
      this.lift = { door, stops, inside: false, boarded: false };
      this.setPrompt("Step into elevator", true);
    }
    return true;
  }

  private showLift(session: LiftSession): void {
    const { ride, stops, door, inside } = session;
    this.setPrompt(!inside && !session.boarded ? "Step into elevator" : "", !inside);
    this.events.emit("elevatorMenu", inside ? {
      floors: stops.map(({ stop }) => stop.floor),
      current: ride ? stops[ride.current]!.stop.floor : door.stop.floor,
      destination: ride && stops[ride.destination]!.stop.floor,
    } : { floors: [] });
  }

  private closeLift(): void {
    if (!this.lift) return;
    this.lift = undefined;
    this.liftChoice = undefined;
    this.events.emit("elevatorMenu", { floors: [] });
  }

  private roomDoors(room: Lobby, pose: Position, dt: number): boolean {
    let nearest: Lobby["hinged"][number] | undefined;
    let distance = Infinity;
    const pointer = this.walker.pointer;
    const p = CONFIG.planInterior;
    for (const state of room.hinged) {
      const { door, panels, angle, target } = state;
      const dx = pose.x - door.x, dz = pose.z - door.z;
      const along = dx * door.tx + dz * door.tz;
      const across = dz * door.tx - dx * door.tz;
      const sameLevel = Math.abs(pose.y - door.y) < E.interaction.heightReach;
      if (sameLevel && Math.abs(along) < door.width / 2 + E.interaction.sideReach && Math.abs(across) < E.interaction.reach) {
        const { x, y, z, tx, tz, width } = door, far = pointedAt(pointer, doorway({ x, y, z, nx: -tz, nz: tx, width, height: door.height }));
        if (far < distance) { nearest = state; distance = far; }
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
      if (next === target) this.walker.clearWallStop();
      panels.forEach((mesh, i) => {
        mesh.rotation.y = Math.atan2(-door.tz, door.tx) - door.leaves[i]!.side * next * Math.PI / 2;
        mesh.computeWorldMatrix(true);
      });
    }
    if (!nearest || distance >= this.seatFar || !this.walker.enabled || this.walker.sitting || this.walker.riding || this.walker.flying || this.walker.squirrel) return false;
    const d = nearest.door;
    this.setPrompt(`${nearest.target ? "Close" : "Open"} ${d.name}`);
    if (this.input.pressed(E.interaction.key)) this.swing(nearest);
    return true;
  }

  /** The seat the dot is on, which main hands over: with one in front of a door, E sits down. */
  pointedSeat: () => { far: number } | undefined = () => undefined;
  /** Asked only with a door to compare: it looks through every seat around. */
  private get seatFar(): number { return this.pointedSeat()?.far ?? Infinity; }

  /** The doorway in reach that the dot is on. One people just walk through only has to be in reach. */
  private pointedDoor<T extends BuildingEntrance>(doors: readonly T[], pose: Position, reach?: number): T | undefined {
    const near = doors.filter((d) => walkingDoor([d], pose, reach)), on = pointedOf(this.walker.pointer, near.filter((d) => !d.walkIn), doorway);
    return on && on.far < this.seatFar ? on.one : walkingDoor(near.filter((d) => d.walkIn), pose, reach);
  }

  private setPrompt(text: string, info = false): void {
    if (text === this.prompt) return;
    this.prompt = text;
    this.events.emit("doorPrompt", { text, info });
  }

  private enter(door: BuildingEntrance, approach: Position, afterEnter?: (room: Lobby) => void): void {
    const source = interiorForDoor(door) ?? INTERIORS[door.building]!;
    if (source.build) {
      this.enterFitted(source, door, approach);
      if (this.room) afterEnter?.(this.room);
      return;
    }
    const seq = ++this.enterSeq;
    this.loadingInterior = true;
    void source.load!().then((build) => {
      source.build = build;
      if (seq !== this.enterSeq || this.room) return;
      try {
        this.enterFitted(source, door, approach);
        if (this.room) afterEnter?.(this.room);
      } catch (err: unknown) {
        console.error(`Could not build interior ${source.name}`, err);
      }
    }).catch((err: unknown) => {
      console.error(`Could not load interior ${source.name}`, err);
    }).finally(() => {
      if (seq === this.enterSeq) this.loadingInterior = false;
    });
  }

  /** Preload a lazy interior module so synchronous visit() calls succeed. */
  async preload(buildingId: string): Promise<boolean> {
    const source = INTERIORS[buildingId];
    if (!source) return false;
    if (!source.build && source.load) source.build = await source.load();
    return !!source.build;
  }

  /** People walking about on the player's floor, who open doors too: main hands over the ones from roomStrollers. */
  passersby: () => readonly { x: number; z: number; walking: boolean }[] = () => [];

  /** Printed details on one painted sheet, freed together. */
  private printed(room: string, what: string, { mesh, size, paint }: NonNullable<InteriorBuild["signs"]>, y: number): { texture: DynamicTexture; labels: Mesh } {
    const name = `${room}${what}Print`, texture = new DynamicTexture(name, size, this.scene, true);
    paint(texture.getContext() as unknown as CanvasRenderingContext2D);
    texture.hasAlpha = true;
    uploadOnce(texture);
    const print = new StandardMaterial(name, this.scene);
    print.diffuseTexture = texture;
    print.disableLighting = true;
    print.emissiveColor = Color3.White();
    print.fogEnabled = false;
    const labels = buildMesh(`${room}${what}Labels`, mesh, print, this.scene, y, false)!;
    labels.onDisposeObservable.addOnce(() => print.dispose(false, true));
    return { texture, labels };
  }

  /** Told on the way in, while the campus still shows, with the doors that lead inside. */
  onGoingIn: (doors: readonly BuildingEntrance[]) => void = () => {};

  /** The campus door a way out of this room leads to, given as it is drawn (roomDoor.ts may have moved it). */
  outsideOf(way: BuildingEntrance): BuildingEntrance | undefined {
    const room = this.room, far = (e: BuildingEntrance): number => Math.hypot(e.x - way.x, e.y - way.y, e.z - way.z);
    const exit = room?.exits.length ? room.exits.reduce((a, b) => (far(b) < far(a) ? b : a)) : undefined;
    return exit && room?.outsideFor?.(exit, room.outsideDoors ?? []);
  }

  private enterFitted(source: InteriorSource, door: BuildingEntrance, approach: Position, hallReturn?: Lobby["arrival"], resume?: Lobby["arrival"]): void {
    if (!source.build) return;
    if (!hallReturn && !resume) this.onGoingIn(this.doorsTo(door.building, source));
    const built = source.build(door, this.kartBoards);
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
      const { texture, labels } = this.printed(source.name, "", built.decals, y);
      if(built.decals.surfaceFinish) {
        // Reuse the residence sheet for lit plaster and maple. Unprinted
        // solid faces have UV (0,0), in the white margin of the sheet.
        texture.wrapU=texture.wrapV=0;
        const finish=litLike(this.material,source.name+"Finish");
        finish.diffuseTexture=texture;
        doorMaterial=finish;
        const lit=built.decals.surfaceFinish==="all"?/(Solid|Detail)$/:/Solid$/;
        for(const group of partMeshes)for(const m of group)if(lit.test(m.name))m.material=finish;
        labels.onDisposeObservable.addOnce(()=>finish.dispose());
      }
      meshes.push(labels);
    }
    if (built.finishes) applyFinishes(this.scene, this.material, source.name, built.finishes, partMeshes.flat().filter((m) => /(Solid|Detail)$/.test(m.name)));
    if (built.signs) meshes.push(this.printed(source.name, "Sign", built.signs, y).labels);
    for (const screen of built.screens ?? []) {
      const mesh = buildMesh(source.name + screen.id, screen.mesh, this.glowMaterial, this.scene, y, false)!;
      runLiveScreen(this.scene, mesh, screen);
      meshes.push(mesh);
    }
    this.tintedMaterial.emissiveColor.copyFromFloats(...(source.glass?.tint ?? CONFIG.planInterior.windowTint));
    this.tintedMaterial.alpha = source.glass?.alpha ?? CONFIG.planInterior.windowAlpha;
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
    // Painted scenery behind clear glass. It never collides, and it goes dark with the exterior panes at night.
    const backdrop = built.backdrop && buildMesh(`${source.name}Backdrop`, built.backdrop, this.exteriorMaterial, this.scene, y, false);
    if (backdrop) meshes.push(backdrop);
    let ceilings: Mesh | undefined;
    for (const [name, data] of [["Walk", built.walk], ["Ceilings", built.ceilings], ["GuardExtensions", built.guardExtensions]] as const) {
      const collider = data && buildMesh(source.name + name, data, this.material, this.scene, y, true);
      if (!collider) continue;
      collider.isVisible = false;
      if (name === "Ceilings") ceilings = collider;
      if (name === "GuardExtensions") collider.metadata = { cameraPassThrough: true };
      meshes.push(collider);
    }
    const trackGuard = built.trackGuard && buildMesh(source.name + "TrackGuard", built.trackGuard, this.material, this.scene, y, this.walker.kart !== null) || undefined;
    if (trackGuard) {
      trackGuard.isVisible = false;
      trackGuard.metadata = { cameraPassThrough: true };
      meshes.push(trackGuard);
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
    const swinging = (built.storeys ? [built, ...built.storeys] : [built]).flatMap((part, n) => {
      if (!part.swingDoors?.length) return [];
      const floorY = y + ((part as Partial<InteriorStorey>).y ?? 0);
      return ([["Leaves", built.swingLeaf], ["StallLeaves", built.stallLeaf]] as const).flatMap(([name, leaf], stall) => {
        const doors = part.swingDoors!.filter((d) => Number(!!d.stall) === stall);
        if (!leaf || !doors.length) return [];
        const mesh = buildMesh(`${source.name}${parts[n]!.id}${name}`, leaf, this.material, this.scene, floorY, false)!;
        partMeshes[n]!.push(mesh);
        return [{ mesh, y: floorY, doors }];
      });
    });
    const stops = swinging.length ? Array.from({ length: CONFIG.planInterior.swingDoor.stops }, (_, i) => buildMesh(`${source.name}DoorStop${i}`, (built.swingLeaf ?? built.stallLeaf)!, this.material, this.scene, 0, true)!) : [];
    meshes.push(...swinging.map((f) => f.mesh), ...stops);
    const isolate = built.isolateLights === true;
    const perPart = parts.map((part, floor) => ({
      group: part.renderGroup, meshes: partMeshes[floor], own: part.ownDetail && partMeshes[floor]!.filter((m) => /(Detail|Leaves)$/.test(m.name)),
      // Level 1 is the base part; storeys sit at their own level. Isolated storeys all stay lit, so they share one level.
      y: y + ((part as Partial<InteriorStorey>).y ?? (floor && !isolate ? CONFIG.alumniInterior.levels[part.id as keyof typeof CONFIG.alumniInterior.levels] : 0)),
      lights: this.shareLights(`${source.name}${part.id}Lights`, built.clusterLights === true, part.lights.map((l, idx) => {
        const pl = new PointLight(`${source.name}${part.id}Light_${idx}`, new Vector3(l.x, l.y, l.z), this.scene);
        pl.diffuse = new Color3(...(l.color ?? source.lightColor));
        pl.specular = new Color3(0.25, 0.2, 0.15);
        pl.intensity = l.intensity;
        pl.range = l.range;
        return pl;
      })),
    }));
    // Each light reaches only its own storey, so every storey gets the full light budget.
    if (isolate) for (const { lights, meshes } of perPart) for (const l of lights) l.includedOnlyMeshes = meshes!;
    const floorLights = isolate ? [{ y, lights: perPart.flatMap((f) => f.lights) }] : perPart;
    const lights = floorLights.flatMap((f) => f.lights);

    const doors: LiftDoor[] = (built.elevators ?? []).map((stop) => {
      const name = `${source.name}Lift${stop.car}${stop.floor}`;
      const barrier = buildMesh(name + "Barrier", stop.cabin.barrier, this.material, this.scene, y, true)!;
      barrier.isVisible = false;
      meshes.push(barrier);
      const leaves = stop.cabin.leaves.map((leaf, i) => {
        const mesh = buildMesh(`${name}_${i}`, leaf.mesh, this.material, this.scene, y, false)!;
        mesh.unfreezeWorldMatrix();
        mesh.position.set(leaf.x, stop.y, leaf.z);
        mesh.rotation.y = stop.yaw;
        perPart.find((f) => Math.abs(f.y - stop.y) < 0.01)?.meshes?.push(mesh);
        meshes.push(mesh);
        return mesh;
      });
      return { stop, barrier, leaves, open: 0 };
    });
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
    const arrival = resume ?? built.spawn(door);
    const outsideDoors = this.doorsTo(door.building, source);
    const seats = parts.flatMap((part) => (part.seats ?? []).map((seat) => ({ ...seat, y: seat.y + y })));
    const leaves = new Set([...hinged.flatMap((h) => h.panels), ...swinging.map((f) => f.mesh), ...stops, ...(ceilings ? [ceilings] : [])]);
    const unitDoors = source === INTERIORS[EBI_RESIDENCE.buildingId] ? EBI_UNIT_DOORS : source === publicEbi ? publicRestrooms : undefined;
    this.room = { unitDoors, hallReturn, layout: { meshes: meshes.filter((m) => !leaves.has(m)), hinged: hinged.map((h) => h.door), exits: built.exits }, hinged, swinging: swinging.length ? new SwingDoors(swinging, stops) : undefined, shutter, seats, meshes, lights, doors, trackGuard, outsideDoors, outsideFor: built.outsideFor, exits: built.exits, elevators: built.elevators ?? [], floorLights, outside: door, returnTo: approach, arrival };
    this.walker.setIndoors(true);
    this.events.emit("indoorsChanged", { indoors: true, room: source.networkRoom });
    this.walker.placeAt(arrival.x, arrival.y, arrival.z, arrival.yaw);
  }

  /** Through the usual fade into an interior with no door on campus, from wherever we stand. Leaving brings us back there. */
  travelTo(id: string): void {
    if (this.room || this.through.busy || !INTERIORS[id]) return;
    const door = this.doorHere(id), { x, y, z } = door;
    this.through.start(() => this.enter(door, { x, y, z }));
    this.setPrompt("");
  }

  /** On the way through a door or a fade, until the other side is drawn. */
  get moving(): boolean { return this.through.busy; }

  /** Through the fade to somewhere else on the map: to a spot inside a building when it has an interior, else to its doorstep, or just outdoors with null. land sets us down there. */
  sendTo(to: { building: string; inside: { x: number; z: number; yaw: number } } | null, land: () => void): void {
    if (this.room || this.through.busy) return;
    this.through.start(() => {
      land();
      if (to && INTERIORS[to.building]) try {
        const step = this.doorHere(to.building);
        this.enter({ ...step, nx: -step.nx, nz: -step.nz }, step, (room) => {
          const { inside } = to;
          room.arrival = { ...inside, y: room.arrival.y };
          this.walker.placeAt(inside.x, room.arrival.y, inside.z, inside.yaw);
        });
      } catch (e) { console.error("Could not go inside", e); } // stay on the doorstep: throwing here would leave the screen black
    });
    this.setPrompt("");
  }

  private doorHere(building: string): BuildingEntrance {
    const { x, y, z, yaw } = this.walker.pose;
    return { building, x, y, z, nx: Math.sin(yaw), nz: Math.cos(yaw), width: 1, height: 2 };
  }

  /** Screenshot scripts (dev builds only): step straight into an interior, from no door in particular. */
  visit(buildingId: string, plan?: InteriorPlan): { exits: BuildingEntrance[]; elevators: InteriorElevator[]; floors: number[]; spawn: Position } | null {
    if (plan) INTERIORS[buildingId] = planSource(plan);
    const source = INTERIORS[buildingId];
    if (!source) return null;
    if (!source.build) {
      void this.preload(buildingId).catch((err: unknown) => console.error(`Could not preload interior ${source.name}`, err));
      console.warn(`Interior ${source.name} is still loading; await buildingAccess.preload("${buildingId}") before visit()`);
      return null;
    }
    this.enterSeq++;
    this.loadingInterior = false;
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
    this.closeLift();
    const a = room.arrival;
    this.walker.placeAt(a.x, a.y, a.z, a.yaw);
    return true;
  }

  /** The loaded outside doors that lead into a building's interior. */
  private doorsTo(building: string, source = INTERIORS[building]): BuildingEntrance[] {
    if (building === I.buildingId) return this.entrances.filter(e => e.building === building && interiorForDoor(e) === source);
    return this.entrances.filter((e) => (e.building === building || !!INTERIORS[building]?.shares?.includes(e.building)) && allowsEntrance(INTERIORS[e.building], e));
  }

  leave(via?: BuildingEntrance): void {
    this.enterSeq++;
    this.loadingInterior = false;
    if (!this.room) return;
    const room = this.room;
    this.releaseRoom(room);
    if (via && room.hallReturn) {
      this.enterFitted(interiorForDoor(room.outside)!, room.outside, room.returnTo, undefined, room.hallReturn);
      return;
    }
    const matched = via && room.outsideFor?.(via, room.outsideDoors?.length ? room.outsideDoors : this.doorsTo(room.outside.building, interiorForDoor(room.outside))); // sent in from afar, the doors loaded after us
    const out = matched ?? room.outside;
    const step = matched?.walkIn ? E.interaction.walkInStep : E.interaction.arriveStep;
    const { x, y, z } = matched ? { x: matched.x + matched.nx * step, y: matched.y, z: matched.z + matched.nz * step } : room.returnTo;
    this.walker.setIndoors(false);
    this.events.emit("indoorsChanged", { indoors: false });
    this.walker.placeAt(x, y, z, Math.atan2(out.nx, out.nz));
  }

  private releaseRoom(room: Lobby): void {
    this.room = undefined;
    this.closeLift();
    for (const m of room.meshes) m.dispose();
    for (const l of room.lights) l.dispose(false, true); // a clustered light owns a material and textures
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
    this.unsubscribeLift();
    this.exteriorMaterial.dispose();
    this.tintedMaterial.dispose();
    this.setPrompt("");
  }
}
