// Streets round campus built with the storefront kit of Lower Broadway (shared/broadway/kit.ts). Each strip is one street with its lots;
// tools/build/strips.ts puts their outlines on the map and reads their door levels off the ground.
import type { StreetFrame } from "../broadway/frame";
import type { Lot } from "../broadway/kit";
import { onSlope } from "../broadway/slope";
import { tidy } from "../broadway/tidy";

/** replaces: mapped outlines that several lots stand on, or that are gone. */
export interface Strip { id: string; name: string; frame: StreetFrame; lots: readonly Lot[]; replaces: readonly string[]; atlas?: number }
export const STRIPS: readonly Strip[] = ([] as Strip[]).map((s) => ({ ...s, lots: s.lots.map((l) => tidy(onSlope({ ...l, frame: s.frame }))) }));
