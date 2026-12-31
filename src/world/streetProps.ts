import { BOOKSTORE, WEST_END_2525 } from "../../shared/fitBookstore";
import { COURT_BEDS } from "../../shared/warrenCourtFit";
import { worldJson } from "../core/worldJson";
import { fetchSpecSummary } from "./specRegionStore";
import { ZETA_TAU_ALPHA } from "../../shared/offcampus/zta";
import { SCARRITT } from "../../shared/fitScarritt";
import { SCARRITT_CAMPUS } from "../../shared/offcampus/scarritt";
import { ROTC_BLOCK } from "../../shared/offcampus/rotc-block";
import { SCARRITT_HOUSES } from "../../shared/offcampus/scarritt-houses";
import { onPhotoLawn } from "../../shared/offcampus/photoLawns";
import { ATO } from "../../shared/offcampus/alpha-tau-omega";
import { SIGMA_NU } from "../../shared/offcampus/sigma-nu";
import { PI_BETA_PHI } from "../../shared/offcampus/pi-beta-phi";
import { SAE } from "../../shared/offcampus/sae";
import { PHI_DELTA_THETA } from "../../shared/offcampus/phi-delta-theta";
import { ZBT } from "../../shared/offcampus/zbt";
import { MCS } from "../../shared/offcampus/mcs";
import { CHI_OMEGA } from "../../shared/offcampus/chio";
import { AXO } from "../../shared/offcampus/axo";
import { ADPI } from "../../shared/offcampus/adpi";
import { BCM } from "../../shared/offcampus/bcm";
import { LEADERSHIP_SERVICE } from "../../shared/offcampus/leadership-service";
import { KKG } from "../../shared/offcampus/kappa-kappa-gamma";
import { KAPPA_SIGMA } from "../../shared/offcampus/kappa-sigma";
import { AEPI } from "../../shared/offcampus/aepi";
import { NPHC } from "../../shared/offcampus/nphc";
import { ROTHSCHILD_FITS } from "../../shared/rothschildFit";
import { townhouses } from "../../shared/villageTownhouses";
import { southTower } from "../../shared/villageApartments";
import { villagePlanters } from "../../shared/villageMain";
import { KA } from "../../shared/offcampus/kappa-alpha";
import { COMMUNITY_EVENT_SPACE } from "../../shared/offcampus/community-event-space";
import { THETA } from "../../shared/offcampus/theta";
import { inGreekRow } from "../props/greekRow";
import { BETA } from "../../shared/offcampus/beta-theta-pi";
import { LAMBDA_CHI } from "../../shared/offcampus/lambda-chi-alpha";
import { KD, KD_PLANTERS } from "../../shared/offcampus/kappa-delta";
import { ST_AUGUSTINE } from "../../shared/offcampus/st-augustine";
import { TRI_DELTA } from "../../shared/offcampus/tri-delta";
import { PHI_PSI } from "../../shared/offcampus/phi-psi";
import { distanceToPeabodyBridge } from "./peabodyBridgeLayout";
import type { Colliders } from "../props/colliders";
import { CAMPUS_FITS_COMMONS } from "../../shared/campusFitsCommons";
import { WYATT_CENTER } from "../../shared/wyattCenterFit";
import { COMMONS_CENTER } from "../../shared/commonsCenterFit";
import { CAMPUS_FITS_CORE } from "../../shared/campusFitsCore";
import { CARMICHAEL, CARMICHAEL_SHRUBS } from "../../shared/carmichaelFit";
import { gridPoint, toGrid } from "../../shared/grid";
import { BEN_SCHULMAN_CENTER_FOR_JEWISH_LIFE } from "../../shared/fitBenSchulmanCenterForJewishLife";
import { MEDICAL_CENTER_NORTH } from "../../shared/fitMedicalCenterNorth";
import { ZERFOSS_HEALTH_CENTER } from "../../shared/fitZerfossHealthCenter";
import { BUTTRICK } from "../../shared/fitButtrick";
import { pavementLift } from "./buildingPaving";
import { KISSAM_GRID, KISSAM_BIKE_RACKS, KISSAM_FRONT_PAVING, inKissamFront } from "../../shared/kissamFrontFit";
import { inPlayZone } from "../../shared/playZone";
import { ZEPPOS } from "../../shared/zepposFit";
import { type Material, Color3, Mesh, MeshBuilder, Scene, StandardMaterial, Vector3, VertexBuffer } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import { writeMatrix } from "../props/instanceLod";
import { InstanceSet, propFar } from "../props/instanceSet";
import { configuredHoles, nearHole } from "./terrainHoles";
import { massingKeepOuts } from "../props/massingKeepOut";
import { makeGroundTest, placeStreetProps, rand01, type PropPoint } from "../props/streetProps";
import { pointInRing } from "./buildingParts";
import { buildingBase } from "./buildingBase";
import { terrainSurfaceAt } from "./buildingFacadeGrade";
import { fittedTerracePaths, type PathJson } from "./paths";
import { propLevels } from "./sitePropModels";
import { along, rackHoops } from "./siteProps";
import { NO_PROPS, type SiteProps } from "./sitePropsData";
import { groundUse } from "../props/placement";
import { besideWalks, NO_WALKS, outlines, walkTest, type Walks } from "./walkShapes";
import { bedPlants, type GroundArea } from "./groundCover";
import { createFoliageMaterial } from "./foliageMaterial";
import { leafMaps, leafMaterial } from "./hyperLeaves";
import { shrubMeshes } from "./hyperTrees";
import { isHyper } from "./hyperMaterial";
import { KECK_FREE_ELECTRON_LASER_CENTER } from "../../shared/fitKeckFreeElectronLaserCenter";
import { UNIVERSITY_SCHOOL } from "../../shared/fitUniversitySchool";
import { LANGFORD } from "../../shared/fitLangford";
import { MCTYEIRE } from "../../shared/fitMcTyeire";
import { STUDENT_WELLBEING } from "../../shared/fitStudentWellbeing";
import { ESKIND } from "../../shared/fitEskindBiomedicalLibrary";
import { LEAF, shrubLevels } from "./trees";
import { GARLAND } from "../../shared/fitGarland";
import { VETERANS_ADMINISTRATION } from "../../shared/fitVeteransAdministration";
import { UNIVERSITY_CLUB_OF_NASHVILLE } from "../../shared/fitUniversityClubOfNashville";
import { B_24TH_ANNEX } from "../../shared/fitB24thAnnex";
import { LOEWS } from "../../shared/fitLoews";
import { TWENTY_FIFTH_APARTMENTS, TWENTY_FIFTH_SHOPS } from "../../shared/fitTwentyFifthApartments";
import { TWENTY_FIFTH_TOWER } from "../../shared/fitTwentyFifthTower";
import { HOMEWOOD_SUITES } from "../../shared/fitHomewoodSuites";
import { gardenBushes } from "./gardenBushes";
import { inTreeClearing } from "../props/treeClearings";
import { roadTest } from "../props/roadSurface";
import { inParkClearing } from "../../shared/centennialPark";
import { inCornerClearing } from "../../shared/midtownCorner";
import { parkPlanting } from "../props/parkPlanting";

const S = CONFIG.streetProps;
// Fits whose shrubs are planted here, so they use the same leaf bundles as every other bush.
const SHRUB_FITS = [ATO.massing!, SIGMA_NU.massing!, PI_BETA_PHI.massing!, SAE.massing!, PHI_DELTA_THETA.massing!, ZBT.massing!, AXO.massing!, ADPI.massing!, LANGFORD, MCTYEIRE, STUDENT_WELLBEING, ESKIND, BCM.massing!, LEADERSHIP_SERVICE.massing!, KKG.massing!, KAPPA_SIGMA.massing!, AEPI.massing!, NPHC.massing!, southTower.massing!, KA.massing, COMMUNITY_EVENT_SPACE.massing, THETA.massing, BETA.massing, LAMBDA_CHI.massing, KD.massing, ST_AUGUSTINE.massing, TRI_DELTA.massing, PHI_PSI.massing, CAMPUS_FITS_CORE["way/1465205768"]!, CAMPUS_FITS_CORE["way/1465205624"]!, BEN_SCHULMAN_CENTER_FOR_JEWISH_LIFE, ZERFOSS_HEALTH_CENTER, MEDICAL_CENTER_NORTH, BUTTRICK, KECK_FREE_ELECTRON_LASER_CENTER, BOOKSTORE.massing!, WEST_END_2525, UNIVERSITY_SCHOOL];
type HeightAt = (x: number, z: number) => number;
type Rgb = readonly [number, number, number];

function paint(m: Mesh, [r, g, b]: Rgb): Mesh {
  const c: number[] = [];
  for (let i = 0; i < m.getTotalVertices(); i++) c.push(r, g, b, 1);
  m.setVerticesData(VertexBuffer.ColorKind, c);
  return m;
}

function merged(name: string, parts: Mesh[]): Mesh {
  const m = Mesh.MergeMeshes(parts, true, true, undefined, false, false) as Mesh;
  m.name = name;
  return m;
}

// Unit meshes sit on y=0.
// Flower heads scattered from the crown to near the ground of a unit shrub (centre y 0.4, half width 0.5, half height 0.38), tinted per instance.
export function flowerLevels(scene: Scene, name = "flower", F: { count: number; size: number; lift: number } = CONFIG.ground.cover.shrubs.flowers): Mesh[] {
  return [F.count, Math.ceil(F.count / 3)].map((count, level) => merged(`street_${name}_${level}`, Array.from({ length: count }, (_, i) => {
    // Even steps in height with a golden-angle turn, jittered so no ring or spiral shows.
    const up = 0.95 - (i + rand01(1, i) * 0.8) / count * 1.45, ring = Math.sqrt(1 - up * up), turn = i * 2.39996 + rand01(2, i);
    const head = MeshBuilder.CreateIcoSphere("f", { radius: F.size * (0.4 + 0.2 * rand01(3, i)) * (level ? 1.5 : 1), subdivisions: 1, flat: false }, scene); // 20 triangles: a garden shows over a thousand of these shrubs
    head.position.set(Math.cos(turn) * ring * (0.5 + F.lift), 0.4 + up * (0.38 + F.lift), Math.sin(turn) * ring * (0.5 + F.lift));
    head.bakeCurrentTransformIntoVertices();
    return paint(head, [1, 1, 1]);
  })));
}

// Bins and bollards: one cylinder tinted per instance.
function postLevels(scene: Scene): Mesh[] {
  return [10, 5].map((tess, k) => {
    const c = MeshBuilder.CreateCylinder("p", { height: 1, diameter: 1, tessellation: tess }, scene);
    c.position.y = 0.5; c.bakeCurrentTransformIntoVertices();
    return merged(`street_post_${k}`, [paint(c, [1, 1, 1])]);
  });
}

// Bike rack: three hoops close up, one slab far away.
function rackLevels(scene: Scene): Mesh[] {
  const metal: Rgb = [0.55, 0.57, 0.6];
  const box = (w: number, h: number, d: number, x: number, y: number) => {
    const b = MeshBuilder.CreateBox("r", { width: w, height: h, depth: d }, scene);
    b.position.set(x, y, 0); b.bakeCurrentTransformIntoVertices();
    return paint(b, metal);
  };
  const near: Mesh[] = [];
  for (const x of [-0.4, 0, 0.4]) near.push(box(0.04, 0.7, 0.04, x, 0.35), box(0.04, 0.04, 0.5, x, 0.7));
  near.push(box(1, 0.03, 0.03, 0, 0.35));
  return [merged("street_rack_0", near), merged("street_rack_1", [box(1, 0.7, 0.05, 0, 0.35)])];
}

function kissamRackLevels(scene: Scene): Mesh[] {
  const { size: [width, height, depth], collarRadius, collar } = S.kissamRack;
  const [r, g, b] = CONFIG.massing.tones.iron;
  const metal: Rgb = [r, g, b];
  return [true, false].map((close, level) => {
    const post = MeshBuilder.CreateBox("rackPost", { width, height, depth }, scene);
    post.position.y = height / 2;
    post.bakeCurrentTransformIntoVertices();
    const parts = [post];
    if (close) for (const side of [-1, 1]) {
      const path = collar.map(([x, y]) => new Vector3(side * x, y, 0));
      parts.push(MeshBuilder.CreateTube("rackCollar", { path, radius: collarRadius, tessellation: 6 }, scene));
    }
    return merged(`street_kissamRack_${level}`, parts.map((part) => paint(part, metal)));
  });
}

const FLOWER: readonly Rgb[] = [[0.9, 0.2, 0.3], [0.95, 0.8, 0.2], [0.95, 0.95, 0.9]];
const BOLLARD: Rgb = [0.35, 0.36, 0.38];

interface Item { p: PropPoint; y?: number; size: readonly number[]; color: Rgb }

function makeSet(scene: Scene, levels: Mesh[], items: Item[], heightAt: HeightAt, mat: StandardMaterial, far = S.lodFar): InstanceSet | null {
  if (!items.length) { levels.forEach((l) => l.dispose()); return null; }
  const m = new Float32Array(items.length * 16), col = new Float32Array(items.length * 4);
  items.forEach(({ p, y, size, color }, i) => {
    writeMatrix(m, i, p.x, y ?? heightAt(p.x, p.z), p.z, p.yaw, size[0]!, size[1]!, size[2]!);
    col.set([color[0], color[1], color[2], 1], i * 4);
  });
  levels.forEach((l) => (l.material = mat));
  return new InstanceSet(scene, levels, m, col, { farDist: propFar(scene, far), nearRadius: CONFIG.props.nearRadius, cosHalf: CONFIG.props.cosHalf, refillSec: CONFIG.props.refillSec });
}

const vary = (size: readonly number[], t: number): readonly number[] => size.map((v) => v * (0.8 + 0.4 * t));
const pick = <T>(a: readonly T[], t: number): T => a[Math.min(a.length - 1, Math.floor(t * a.length))]!;


/** Where a parked bike or scooter can stand. */
export interface Rack { x: number; z: number; yaw: number; y?: number } // y: only where paving is raised above the terrain
export async function loadStreetProps(scene: Scene, heightAt: HeightAt = () => 0, colliders?: Colliders, simpleFoliage = false): Promise<(System & { racks: Rack[]; sets: InstanceSet[]; bins: { x: number; y: number; z: number }[]; cover(test?: (x: number, z: number) => boolean): void }) | null> {
  let paths: PathJson[], buildings: { id: string; footprint: [number, number][] }[];
  try {
    [paths, buildings] = await Promise.all([worldJson<PathJson[]>("paths.json"), worldJson<typeof buildings>("buildings.json")]);
  } catch {
    return null; // optional data, no street props without it
  }
  let ground: GroundArea[] = [];
  try { ground = await worldJson("ground.json"); } catch { /* optional, beds then stay bare */ }
  const specs = await fetchSpecSummary();
  const walks = await worldJson<Walks>("walks.json").catch(() => NO_WALKS), onOutline = walkTest(walks);
  const fittedPaths = paths.flatMap(fittedTerracePaths);
  const use = groundUse({ buildings, fits: specs, ways: [...fittedPaths, ...outlines(walks)] });
  const onGrass = (x: number, z: number, r: number): boolean => use(x, z) === null && use(x, z, r) === null && !onOutline(x, z, r);
  const open = makeGroundTest(buildings.map((b) => b.footprint), fittedPaths, S.pathMargin);
  const site = await worldJson<SiteProps>("props.json").catch(() => NO_PROPS), realRacks = site.props.filter((p) => p.kind === "rack"), realRackHoops = realRacks.flatMap(rackHoops), realBins = site.props.filter((p) => p.kind === "bin");
  const P = CONFIG.siteProps, clearOf = (real: readonly { x: number; z: number }[], gap: number) => (p: PropPoint): boolean => !real.some((q) => Math.hypot(p.x - q.x, p.z - q.z) < gap);
  // Where the beds are mapped, bushes stand in them and not in a guessed row along every wall.
  const bedCells = new Set(ground.filter((a) => a.open).flatMap((a) => a.rings[0]!.map(([x, z]) => `${Math.floor(x / P.bedGap)},${Math.floor(z / P.bedGap)}`)));
  const byBed = ({ x, z }: PropPoint): boolean => [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => bedCells.has(`${Math.floor(x / P.bedGap) + i},${Math.floor(z / P.bedGap) + j}`)));
  const placed = placeStreetProps(buildings.map((b) => b.footprint), fittedPaths, S);
  const offWalk = <T extends PropPoint>(list: readonly T[], r: number) => besideWalks(list, (x, z, rad = r) => !onGrass(x, z, rad), (x, z) => open.free(x, z) && onGrass(x, z, r), r, S.maxShift);
  const raw = { ...placed, bins: offWalk(placed.bins.filter(clearOf(realBins, P.realBinGap)), CONFIG.colliders.binR), racks: offWalk(placed.racks.filter(clearOf(realRackHoops, P.realRackGap)), CONFIG.colliders.rackR), hedges: offWalk(placed.hedges.filter((p) => !byBed(p)), S.pathMargin), flowers: offWalk(placed.flowers, S.pathMargin) };
  const rand = CAMPUS_FITS_CORE["way/1465205768"];
  const sarratt = CAMPUS_FITS_CORE["way/1465205624"]; // same grid as Rand
  const deck = rand?.slabs?.filter((slab) => slab.facadeGrade) ?? [];
  const zepposGround = makeGroundTest([], massingKeepOuts(ZEPPOS), S.pathMargin);
  const commons = [...Object.values(CAMPUS_FITS_COMMONS), ...Object.values(COMMONS_CENTER), ...Object.values(WYATT_CENTER)];
  const commonsPaving = commons.flatMap((fit) => fit?.pavements?.map(({ points }) =>
    points.map(([u, w]) => gridPoint(fit.grid, u, w))) ?? []);
  const commonsDecks = commons.flatMap((fit) => fit?.slabs?.filter((slab) => slab.facadeGrade).map(({ u, w }) => ({
    minU: u[0], maxU: u[1], minW: w[0], maxW: w[1], grid: fit.grid,
  })) ?? []);
  const lawns = specs.flatMap(({ massing: m }) => (m?.groundPaint ?? []).filter((g) => g.lawn).map((g) => g.points.map(([u, w]) => gridPoint(m!.grid, u, w))));
  const onRoad = roadTest(paths.filter((q) => q.kind === "road" && !q.area));
  const holes = configuredHoles(); // nothing grows in a sunken areaway or on its wall
  const keep = <T extends { x: number; z: number }>(list: readonly T[]) => list.filter((p) => {
    if (!inPlayZone(p.x, p.z) || inParkClearing(p.x, p.z) || inCornerClearing(p.x, p.z) || nearHole(holes, p.x, p.z) || onRoad(p.x, p.z) || distanceToPeabodyBridge(p.x, p.z) <= CONFIG.peabodyBridge.vegetationClearance || !zepposGround.free(p.x, p.z)) return false;
    const lewis = S.lewisApproach;
    if (Math.hypot(p.x - lewis.x, p.z - lewis.z) < lewis.clearRadius) return false;
    if (commonsPaving.some((ring) => pointInRing(p.x, p.z, ring))) return false;
    if (commonsDecks.some(({ minU, maxU, minW, maxW, grid }) => {
      const [u, w] = toGrid(grid, p.x, p.z);
      return u >= minU && u <= maxU && w >= minW && w <= maxW;
    })) return false;
    if (!rand) return true;
    const [u, w] = toGrid(rand.grid, p.x, p.z);
    if ([rand, sarratt].some((fit) => fit?.pavements?.some((p) => (p.foundation || p.tone === "yardBrick") && pointInRing(u, w, p.points)))) return false;
    return !deck.some((slab) => u >= slab.u[0] && u <= slab.u[1] && w >= slab.w[0] && w <= slab.w[1]);
  });
  const ambient = ({ x, z }: PropPoint) => !inGreekRow(x, z);
  const vaAnnexLawn = ({ x, z }: Pick<PropPoint, "x" | "z">) => { // the annex front lawn has no bushes or bins in the photos
    const [u, w] = toGrid(VETERANS_ADMINISTRATION.grid, x, z);
    return u > -541 && u < -480 && w > 303 && w < 318;
  };
  const r = { ...raw, hedges: keep(raw.hedges).filter((p) => ambient(p) && !vaAnnexLawn(p) && onGrass(p.x, p.z, S.pathMargin)), flowers: keep(raw.flowers).filter((p) => ambient(p) && onGrass(p.x, p.z, S.pathMargin)), bins: keep(raw.bins).filter(({ x, z }) => {
    if (vaAnnexLawn({ x, z }) || onPhotoLawn(x, z) || !onGrass(x, z, CONFIG.colliders.binR)) return false;
    const [entryU, entryW] = toGrid(LEADERSHIP_SERVICE.massing!.grid, x, z);
    if (Math.abs(entryU + 334.05) < 2.1 && entryW > 126 && entryW < 132.3) return false;
    const [u, w] = toGrid(NPHC.massing!.grid, x, z);
    return u < -360 || u > -351 || w < 20 || w > 44;
  }), bollards: keep(raw.bollards).filter(({ x, z }) => !lawns.some((ring) => pointInRing(x, z, ring)) && !onRoad(x, z, S.pathMargin) && !["road", "building", "water"].includes(use(x, z, S.pathMargin) ?? "")), racks: keep(raw.racks).filter(({ x, z }) => !inKissamFront(x, z) && !onPhotoLawn(x, z) && onGrass(x, z, CONFIG.colliders.rackR)) };
  const CC = CONFIG.colliders;
  for (const [list, rad, h] of [[[...r.bins, ...realBins], CC.binR, S.binSize[1]], [r.bollards, CC.bollardR, S.bollardSize[1]], [r.racks, CC.rackR, S.rackSize[1]]] as const)
    for (const q of list) colliders?.add({ x: q.x, z: q.z, r: rad, y0: heightAt(q.x, q.z), h });
  const B = CONFIG.ground.cover.shrubs;
  const plants = [...bedPlants(ground, B.spacing, B.seed).map((p) => ({ ...p, leafyFrac: B.leafyFrac })), ...bedPlants(ground, B.openSpacing, B.seed, true).map((p) => ({ ...p, leafyFrac: B.openLeafyFrac }))];
  const shrubs: Item[] = keep(plants).filter(ambient).filter((p) => onGrass(p.x, p.z, S.pathMargin)).map((p) => {
    const q = (p.t * 7.31) % 1; // second draw, so size and color vary independently of the kind
    return { p, size: vary(p.t > 1 - p.leafyFrac ? B.leafy : B.size, q), color: pick(LEAF, q) }; // the same greens as the trees
  });
  const hyper = isHyper(scene), foliage = hyper ? leafMaterial(scene, "shrubFoliage", await leafMaps(scene)) : createFoliageMaterial(scene, "shrubFoliage", false, simpleFoliage); // the camera is never inside a bush
  const mat = new StandardMaterial("streetProps", scene);
  mat.specularColor = Color3.Black();
  const campusShrubs: Item[] = [];
  for (const [id, fit] of [["way/544597224", MCS.massing!], ["way/856050857", ZETA_TAU_ALPHA.massing!], ["way/544597172", CAMPUS_FITS_COMMONS["way/544597172"]!]] as const) {
    const house = buildings.find((building) => building.id === id);
    if (!house) continue;
    const { baseY } = buildingBase(house.footprint, heightAt);
    fit.shrubs?.forEach(({u, w, size, y}, i) => {
      const [x, z] = gridPoint(fit.grid, u, w);
      const t = i % LEAF.length / LEAF.length;
      campusShrubs.push({ p: { x, z, t, yaw: i * 2.4 }, y: y === undefined ? heightAt(x, z) : baseY + y, size, color: pick(LEAF, t) });
    });
  }
  const kd = buildings.find((building) => building.id === "way/856050859");
  if (kd) {
    const { baseY } = buildingBase(kd.footprint, heightAt);
    KD_PLANTERS.forEach((plant, i) => {
      const [x, z] = gridPoint(KD.massing.grid, plant.u, plant.w);
      const t = i % LEAF.length / LEAF.length;
      campusShrubs.push({ p: { x, z, t, yaw: i * 2.4 }, y: baseY + plant.y, size: [1.38, 0.95, 1.29], color: pick(LEAF, t) });
    });
  }
  const carmichael = buildings.find((building) => building.id === "relation/19167610");
  if (carmichael) {
    const { baseY } = buildingBase(carmichael.footprint, heightAt);
    CARMICHAEL_SHRUBS.forEach((shrub, i) => {
      const [x, z] = gridPoint(CARMICHAEL.grid, shrub.u, shrub.w);
      const t = i % LEAF.length / LEAF.length;
      campusShrubs.push({ p: { x, z, t, yaw: 0 }, y: baseY + shrub.y, size: vary(S.hedgeSize, t), color: pick(LEAF, t) });
    });
  }
  for (const fit of SHRUB_FITS) (fit.shrubs ?? []).forEach(({ u, w, size }, i) => {
    const [x, z] = gridPoint(fit.grid, u, w);
    const t = i % LEAF.length / LEAF.length;
    campusShrubs.push({ p: { x, z, t, yaw: i * 2.4 }, size, color: pick(LEAF, t) });
  });
  const hedges: Item[] = [
    ...campusShrubs,
    ...r.hedges.map((p) => ({ p, size: vary(S.hedgeSize, p.t), color: pick(LEAF, p.t) })),
    ...keep(site.fences.filter((f) => f.kind === "hedge").flatMap((f) => along(f.points, P.hedgeStep))).filter((p) => onGrass(p.x, p.z, S.pathMargin)).map((p, i) => ({ p: { ...p, t: rand01(S.seed, i) }, size: P.hedgeSize, color: pick(LEAF, rand01(S.seed, i)) })),
    ...r.flowers.map((p) => ({ p, size: B.size, color: pick(LEAF, p.t) })), // full bush shape: a flattened one buries its flowers
  ];
  // Blooming shrubs are ordinary green ones with flower heads in the same transform.
  const blooms: Item[] = [
    ...hedges.slice(hedges.length - r.flowers.length),
    ...shrubs.filter(({ p }) => p.t < B.bloomFrac),
  ].map((item) => ({ ...item, color: pick(FLOWER, (item.p.t * 13.7) % 1) }));
  const posts: Item[] = [
    ...r.bollards.map((p) => ({ p, size: S.bollardSize, color: BOLLARD })),
  ];
  const binItems: Item[] = [...r.bins, ...realBins.map((p) => ({ ...p, t: 0 }))].map((p) => ({ p, size: [1, 1, 1], color: [1, 1, 1] }));
  const racks: Item[] = r.racks.map((p) => ({ p, size: S.rackSize, color: [1, 1, 1] as Rgb }));
  const kissamRacks: Item[] = KISSAM_BIKE_RACKS.map((p) => {
    const { x, z } = p;
    const y = terrainSurfaceAt(heightAt, x, z) + pavementLift(KISSAM_FRONT_PAVING[0]!);
    colliders?.add({ x, z, r: S.kissamRack.collisionRadius, y0: y, h: S.kissamRack.size[1] });
    return { p, y, size: [1, 1, 1], color: [1, 1, 1] };
  });
  const planting = [...hedges, ...shrubs].filter(({ p }) => !inTreeClearing(p.x, p.z) && Math.hypot(p.x - CONFIG.sculpture.x, p.z - CONFIG.sculpture.z) > CONFIG.sculpture.clearR);
  // Warren court planting hugs the terraces. Distribute the shrubs in each
  // bed on a golden-angle spiral so a group reads as one uneven canopy.
  for (const [u,w,ru,rw,count,height,flowers] of COURT_BEDS) {
    for (let i=0; i<count; i++) {
      const t = rand01(Math.round(u*100),i), yaw = i*2.39996;
      const radius = Math.sqrt((i+0.5)/count);
      const [x,z] = gridPoint(KISSAM_GRID,u+ru*radius*Math.cos(yaw),w+rw*radius*Math.sin(yaw));
      const span = 1.13 + t*0.46;
      const item: Item = { p: { x,z,t,yaw }, size: [span,height*(1.05+t*0.5),span*0.87], color: pick(LEAF,t) };
      planting.push(item);
      if (flowers && i%3 !== 1) blooms.push({ ...item, color: pick(FLOWER,(u*0.94)%1) });
    }
  }
  for (const { p, size, bloom, mass } of parkPlanting()) {
    const leaf = pick(LEAF, p.t), k = mass && bloom ? CONFIG.centennialPark.massTint : 0;
    const item: Item = { p, size, color: k ? [leaf[0] + (bloom![0] - leaf[0]) * k, leaf[1] + (bloom![1] - leaf[1]) * k, leaf[2] + (bloom![2] - leaf[2]) * k] : leaf };
    planting.push(item);
    if (bloom) blooms.push({ ...item, color: bloom });
    if (bloom && mass) blooms.push({ ...item, p: { ...p, yaw: p.yaw + 1.3 }, size: [size[0] * 1.04, size[1] * 1.08, size[2] * 1.04], color: bloom }); // twice the flowers
  }
  // Preserve the fitted beds within the townhouse and Rothschild clearings.
  const court = CONFIG.rothschildInterior.buildingId;
  const beds = { ...townhouses, "way/544597244": CHI_OMEGA, [court]: { massing: ROTHSCHILD_FITS[court] } };
  for (const [id, fit] of Object.entries(beds)) {
    const building = buildings.find(b => b.id === id);
    if (!building || !fit.massing) continue;
    const { baseY } = buildingBase(building.footprint, heightAt);
    const { grid, shrubs } = fit.massing;
    shrubs?.forEach(({ u, w, size, y }, i) => {
      const [x, z] = gridPoint(grid, u, w);
      const t = i % LEAF.length / LEAF.length;
      planting.push({ p: { x, z, t, yaw: i * 2.4 }, y: y === undefined ? heightAt(x, z) : baseY + y, size, color: pick(LEAF, t) });
    });
  }
  // The bushes of the Garland rock garden stand in its clearing too, on the soil of its beds.
  const asters: Item[] = []; // many small heads, where a campus bloom has a few big ones
  const garland = buildings.find((building) => building.id === "way/261715432");
  if (garland) for (const { x, y, z, yaw, size, color, flower } of gardenBushes(GARLAND, buildingBase(garland.footprint, heightAt).baseY, heightAt)) {
    const item: Item = { p: { x, z, t: 0, yaw }, y, size, color };
    planting.push(item);
    if (flower) asters.push({ ...item, color: flower });
  }
  for (const [id, fit] of [["relation/10268615", VETERANS_ADMINISTRATION], ["way/544597160", UNIVERSITY_CLUB_OF_NASHVILLE], ["way/778186583", B_24TH_ANNEX], ["way/544658976", LOEWS], ["way/662260823", HOMEWOOD_SUITES], ["way/662264299", TWENTY_FIFTH_APARTMENTS], ["way/837512899", TWENTY_FIFTH_SHOPS], ["way/662264300", TWENTY_FIFTH_TOWER], ["way/558056302", SCARRITT], ...Object.entries({ ...SCARRITT_CAMPUS, ...ROTC_BLOCK, ...SCARRITT_HOUSES }).map(([id, spec]) => [id, spec.massing!] as const)] as const) {
    const building = buildings.find((b) => b.id === id);
    if (building) for (const { x, y, z, yaw, size, color } of gardenBushes(fit, buildingBase(building.footprint, heightAt).baseY, heightAt))
      planting.push({ p: { x, z, t: 0, yaw }, y, size, color });
  }
  // These shrubs sit on constructed beds inside the clearing for the Village drive.
  const village = buildings.find((building) => building.id === "way/234871502");
  if (village) {
    const { baseY } = buildingBase(village.footprint, heightAt);
    villagePlanters.planters.forEach(({ u, w, y, size }, i) => {
      const [x, z] = gridPoint(villagePlanters.grid, u, w);
      const t = i % LEAF.length / LEAF.length;
      planting.push({ p: { x, z, t, yaw: i * 2.4 }, y: baseY + y, size, color: pick(LEAF, t) });
    });
  }
  const sets = [
    makeSet(scene, hyper ? await shrubMeshes(scene, foliage.mat) : shrubLevels(scene, foliage.mat), planting, heightAt, foliage.mat, hyper ? CONFIG.hyper.trees.shrubFar : B.far),
    makeSet(scene, flowerLevels(scene), blooms.filter(({ p }) => Math.hypot(p.x - CONFIG.sculpture.x, p.z - CONFIG.sculpture.z) > CONFIG.sculpture.clearR), heightAt, mat, S.bushFar),
    makeSet(scene, flowerLevels(scene, "aster", CONFIG.gardenPlants.bushFlowers), asters, heightAt, mat, S.bushFar),
    makeSet(scene, postLevels(scene), posts, heightAt, mat),
    makeSet(scene, propLevels(scene, "bin", mat), binItems, heightAt, mat),
    makeSet(scene, rackLevels(scene), racks, heightAt, mat),
    makeSet(scene, kissamRackLevels(scene), kissamRacks, heightAt, mat),
  ].filter((s): s is InstanceSet => s !== null);
  const cover = (test?: (x: number, z: number) => boolean) => sets.forEach((s) => s.cover(test));
  const rideRacks: Rack[] = [...r.racks, ...realRacks.map((p) => rackHoops(p).at(-1)!), // beside the end of the row
     ...kissamRacks.filter((_, i) => i % CONFIG.rides.kissamEvery === 0).map(({ p, y }) => ({ ...p, y }))];
  const bins = [...r.bins, ...realBins].map(({ x, z }) => ({ x, y: heightAt(x, z), z }));
  return { bins, racks: rideRacks, sets, cover, ...running(sets, foliage, mat) };
}

/** Out here so that what runs from now on does not keep the ground lookups of the loader in memory. */
function running(sets: readonly InstanceSet[], foliage: { mat: Material; setTime(sec: number): void }, mat: StandardMaterial): System {
  let clock = 0;
  return { update: (dt) => { clock += dt; foliage.setTime(clock); sets.forEach((s) => s.update(dt)); }, dispose: () => { sets.forEach((s) => s.dispose()); mat.dispose(); foliage.mat.dispose(); } };
}
