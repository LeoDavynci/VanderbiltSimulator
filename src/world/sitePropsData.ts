import type { Pt } from "./pathsGeometry";

/** props.json (tools/build/props.ts): street furniture and free-standing fences at their real places. */
export type PropKind = "rack" | "bin" | "table" | "chair" | "hydrant" | "stop" | "pole" | "phone" | "repair" | "flagpole";
/** yaw: a rack's hoops stand in a row along it (its own x). Everything else looks that way. n: hoops of a rack, or the color of a chair. */
export interface SiteProp { kind: PropKind; x: number; z: number; yaw: number; n?: number }
export interface SiteFence { kind: "iron" | "chain" | "stone" | "hedge"; points: readonly Pt[] }
export interface SiteProps { props: SiteProp[]; fences: SiteFence[] }
export const NO_PROPS: SiteProps = { props: [], fences: [] };
