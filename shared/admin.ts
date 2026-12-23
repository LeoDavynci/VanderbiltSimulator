// What the relay, the database and the read only dashboard pass to each other.
export const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
export type Pair = [string, number];
export interface PlayerRow {
  id: string;
  name: string;
  email?: string;
  saved?: string;
  login: string | null;
  last: string | null;
  lifetime: number;
  active: number;
  sessions: number;
  idle: number;
  paused: number;
  discoveries: number;
  webs: number;
}
export interface Audience {
  accounts: number;
  guests: number;
  windows: {
    days: number;
    accounts: number;
    guests: number;
    fresh: number;
    returning: number;
    average: number | null;
    guestStats?: {
      fresh: number;
      returning: number;
      sessions: number;
      seconds: number;
      average: number | null;
    };
  }[];
}
export interface LiveDot {
  id: number; // temporary room slot, only used to tell dots apart
  name: string; // as shown over their head in the game
  x: number;
  z: number;
  room: string;
  guest: boolean;
  ride: 0 | 1 | 2 | 3;
}
/** One play session. left is null while they are still playing. */
export interface Visit {
  sid: string;
  name: string;
  guest: boolean;
  joined: string;
  left: string | null;
}
export interface ChatLine {
  at: string;
  name: string;
  text: string;
  guest: boolean;
}
export interface Report {
  log?: Visit[] | null;
  chat?: ChatLine[] | null;
  audience?: Audience;
  at: string;
  players: PlayerRow[];
  rooms: string[];
  counts?: Record<string, number>;
  online: string[];
  guests: string[];
  live?: LiveDot[];
  totals: {
    unique: number;
    first: number;
    guestSessions: number;
    median: number | null;
    day: number;
    week: number;
    month: number;
  };
  trend: Pair[];
  visits: Pair[];
  usage: Pair[];
  cohorts: { date: string; size: number; d1: number | null; d7: number | null }[];
}
