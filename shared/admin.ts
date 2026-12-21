export const roles = ["Owner", "Developer", "Moderator", "Analyst"] as const;
export type Role = (typeof roles)[number];
export const permissions = {
  Owner: ["profiles", "email", "moderate", "controls", "audit"],
  Developer: ["profiles", "controls", "audit"],
  Moderator: ["profiles", "moderate"],
  Analyst: [],
} satisfies Record<Role, string[]>;
export const can = (role: Role, feature: string) => (permissions[role] as string[]).includes(feature);
export const moderation = ["Kick", "Mute", "Unmute", "Ban", "Unban"] as const;
export const controls = ["Announcement", "Weather", "Time", "Meteor", "Snowballs", "Web swing"] as const;
export type Action = (typeof moderation)[number] | (typeof controls)[number];
export interface Command {
  id: string;
  action: Action;
  target: string;
  value: string;
  minutes: number;
  reason: string;
}
export const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
export function validCommand(c: Command, role: Role) {
  if (
    !c ||
    ![c.target, c.reason, c.value, c.id].every((v) => typeof v === "string") ||
    !uuid.test(c.id) ||
    !c.reason.trim() ||
    c.reason.length > 180 ||
    c.value.length > 200 ||
    ![5, 15, 30, 60, 1440].includes(c.minutes)
  )
    return false;
  if (moderation.some((a) => a === c.action))
    return (
      can(role, "moderate") &&
      (uuid.test(c.target) ||
        (["Kick", "Mute", "Unmute"].includes(c.action) && /^guest:[\w-]{1,32}:[0-9a-f-]{36}$/.test(c.target)))
    );
  if (!can(role, "controls") || !/^[\w-]{1,32}$/.test(c.target)) return false;
  switch (c.action) {
    case "Announcement":
      return !!c.value.trim();
    case "Weather":
      return ["clear", "cloudy", "rain", "fog", "snow", "auto"].includes(c.value);
    case "Time":
      return /^([0-9]|1[0-9]|2[0-3])$/.test(c.value);
    case "Meteor":
    case "Snowballs":
    case "Web swing":
      return ["Enabled", "Disabled"].includes(c.value);
    default:
      return false;
  }
}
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
  muted?: string;
  banned?: string;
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
export interface Report {
  audience?: Audience;
  role: Role;
  at: string;
  players: PlayerRow[];
  rooms: string[];
  counts?: Record<string, number>;
  online: string[];
  guests: string[];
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
  chat: { name: string; message: string; sent_at: string; user_id: string }[];
  audit: {
    id: string;
    actor: string;
    action: string;
    target: string;
    status: string;
    created_at: string;
    reason?: string;
  }[];
}
