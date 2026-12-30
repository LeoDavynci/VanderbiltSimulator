import { CONFIG } from "./config";
import type { Tier } from "../systems/qualityMath";
import type { Style } from "../systems/realismMath";
import type { Mix } from "./mixer";
import type { Look } from "../player/character";
import type { SocialSave } from "../npc/regulars";
import type { TeamId } from "../sim/footballTypes";
import type { QuestFacts } from "../quests/questMath";
import type { TourState } from "../tour/tourMath";

export type FunToy = "swing" | "doubleJump" | "glider" | "ledgeGrab" | "dive";
export interface FunSettings { toys: Record<FunToy, boolean>; keys: Record<FunToy, string | null> }

const TOYS: readonly FunToy[] = ["swing", "doubleJump", "glider", "ledgeGrab", "dive"];

export const defaultFun = (): FunSettings => {
  const k = CONFIG.funMode.keys;
  return {
    toys: { swing: true, doubleJump: true, glider: true, ledgeGrab: true, dive: true },
    keys: { swing: k.swing, doubleJump: null, glider: k.glider, ledgeGrab: k.ledgeGrab, dive: k.dive },
  };
};

/**
 * The web swing toys are always on; only their keys are the player's choice, and an explicit null key is kept.
 * The swing slot on the hotbar turns them on (Walker.swingMode). Ledge grab works in every mode.
 */
export function funSettings(save: Pick<SaveData, "settings">): FunSettings {
  const d = defaultFun();
  const f = save.settings.fun as Partial<{ toys: Partial<FunSettings["toys"]>; keys: Partial<FunSettings["keys"]> }> | undefined;
  if (!f) return d;
  for (const t of TOYS) {
    const key = f.keys?.[t];
    const moved = (t === "glider" && key === "KeyX") || (t === "ledgeGrab" && key === "KeyC"); // old defaults now belong to slide and zoom
    if (key !== undefined && !moved) d.keys[t] = key;
  }
  return d;
}

export interface FootballRecord { wins: number; losses: number }
export type FootballRecords = Partial<Record<TeamId, FootballRecord>>;
const FOOTBALL_TEAMS: readonly TeamId[] = ["alabama", "arkansas", "auburn", "florida", "georgia", "kentucky", "lsu", "mississippi-state", "missouri", "oklahoma", "ole-miss", "south-carolina", "tennessee", "texas", "texas-am"];
/** Only real opponents with whole numbers of games survive, whatever the stored text holds. */
export function readFootball(raw: unknown): FootballRecords {
  const out: FootballRecords = {}, from = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
  const games = (n: unknown): number => (typeof n === "number" && Number.isFinite(n) ? Math.min(1e6, Math.max(0, Math.floor(n))) : 0);
  for (const id of FOOTBALL_TEAMS) {
    if (!Object.hasOwn(from, id)) continue;
    const r = from[id] as Partial<FootballRecord> | null, record = { wins: games(r?.wins), losses: games(r?.losses) };
    if (record.wins + record.losses) out[id] = record;
  }
  return out;
}

export interface SaveData {
  guestName?: string; // Only a nickname explicitly chosen while signed out.
  version: 1;
  position?: { x: number; y: number; z: number }; // where the player last stood on foot (a doorstep when indoors); older saves hold 0,0,0 for none
  mode: string;
  timeOfDay: number;
  discovered: string[];
  goldenSquirrels?: number[]; // indexes of the hidden golden squirrels found so far
  timePlayedSec?: number;
  distanceM?: number;
  websSwung?: number;
  bonks?: number;
  crashes?: number;
  topSpeedMps?: number;
  highestM?: number;
  statsOwner?: string; // the account id these counters and finds were last combined with
  bestRunSec?: number;
  bestSnowScore?: number;
  dashBest?: Partial<Record<100 | 200 | 400 | 800, number>>; // your best track dash for each distance, seconds
  grandPrixLaps?: number[]; // this computer's fastest completed laps, seconds
  bestBasketball?: number; // most points in a row without a miss
  longestKickYd?: number; // longest field goal made at FirstBank Stadium
  discTop25?: { pts: number; sec: number }; // your best round of disc golf since targets came within 25 m
  discDay?: { day: string; pts: number; sec: number }; // your best round of disc golf on that race day
  bestKickScore?: number; // most field goal points in one visit
  kickWeek?: { week: string; pts: number }; // the most in one visit in that race week, kept here for playing alone
  football?: FootballRecords; // finished football games against each SEC team; checked by readFootball
  racesDone?: { day: string; routes: string[] }; // the speed runs finished on that race day
  tours?: Record<string, TourState>; // how far each tour got, by tour id; checked by readTour
  quests?: Record<string, QuestFacts>; // how far each quest got, by quest id; checked by readFacts
  social?: SocialSave; // which regulars the player has met, and who among them became friends; checked by readSocial
  cash?: number; // Commodore Cash balance, kept on this computer only
  cashDay?: string; // the race day the daily bonus was last paid
  newsSeen?: string; // id of the last NEW THIS WEEK popup shown
  newsCount?: number; // joins that have shown it; unset with newsSeen means one
  swingTipSeen?: boolean; // the first-time web swing tip has been shown
  sportGuidesSeen?: string[]; // ids of sports whose first-time popup has been shown
  look?: Look; // character screen choice, normalized on load
  settings: { sensitivity: number; volume: number; mix?: Mix; fov?: number; speedFov?: boolean; reduceMotion?: boolean; firstPerson: boolean; quality?: Tier; style?: Style; adminStyle?: boolean; resolution?: number; fpsCap?: number; renderDistance?: number; fun?: FunSettings }; // quality unset means pick from hardware, adminStyle: an admin chose the style
}

export const defaultSave = (): SaveData => ({
  version: 1,
  mode: "student",
  timeOfDay: CONFIG.time.startHour,
  discovered: [],
  settings: { sensitivity: 1, volume: 0.7, firstPerson: false }, // resolution and fpsCap unset so quality tier defaults apply
});

// A missing, corrupt, or wrong-version save starts fresh and never throws.
export function loadSave(store: Pick<Storage, "getItem"> & Partial<Pick<Storage, "setItem">> = localStorage): SaveData {
  try {
    const raw = store.getItem(CONFIG.save.key);
    const data = raw ? (JSON.parse(raw) as SaveData & { name?: unknown }) : null;
    const d = defaultSave();
    if (data?.version !== 1) return d;
    if (data.football !== undefined) data.football = readFootball(data.football);
    const hadName = "name" in data;
    delete data.name;
    const save: SaveData = { ...d, ...data, settings: { ...d.settings, ...data.settings } };
    if (hadName && store.setItem) writeSave(save, store as Pick<Storage, "setItem">);
    return save;
  } catch {
    return defaultSave();
  }
}

export function writeSave(data: SaveData, store: Pick<Storage, "setItem"> = localStorage): void {
  try {
    store.setItem(CONFIG.save.key, JSON.stringify(data));
  } catch {
    // Quota or private mode: losing a save must never crash the game.
  }
}
