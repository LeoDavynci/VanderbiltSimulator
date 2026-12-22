// Tag: who is playing, who is "it", and where the ring is. Pure rules, no engine imports. The relay holds the one game per room;
// each client draws the ring and leaves the game itself when it strays.

export interface TagGame { players: number[]; it: number; x: number; z: number }

/** Seconds a round lasts. Whoever is "it" when it runs out loses. */
export const TAG_ROUND_SEC = 60;
/** Seconds an unanswered invite stays open. */
export const TAG_INVITE_SEC = 20;
/** Seconds a new "it" cannot tag, so there are no instant tag backs. */
export const TAG_IMMUNE_SEC = 3;

/** Whether `from` may invite `to`: anyone can start a game, only its players can add to a running one. */
export const canInvite = (g: TagGame | null, from: number, to: number): boolean =>
  from !== to && (!g || (g.players.includes(from) && !g.players.includes(to)));

/** `to` accepted the invite from `from`. A new ring is centered at (x, z) and the inviter is "it". Null when the invite went stale. */
export function acceptInvite(g: TagGame | null, from: number, to: number, x: number, z: number): TagGame | null {
  if (!canInvite(g, from, to)) return null;
  return g ? { ...g, players: [...g.players, to] } : { players: [from, to], it: from, x, z };
}

/** A player quitting or dropping ends the game for everyone. Anyone else leaving changes nothing. */
export function leaveTag(g: TagGame, id: number): TagGame | null {
  return g.players.includes(id) ? null : g;
}

/** `from` hit `to`: the new game if that passes "it", otherwise null. */
export function passIt(g: TagGame | null, from: number, to: number): TagGame | null {
  return g && g.it === from && from !== to && g.players.includes(to) ? { ...g, it: to } : null;
}

export function cleanTagGame(raw: unknown): TagGame | null {
  const g = raw as Partial<TagGame> | null;
  return g && Array.isArray(g.players) && g.players.every(Number.isInteger) && Number.isInteger(g.it) && Number.isFinite(g.x) && Number.isFinite(g.z)
    ? { players: g.players, it: g.it!, x: g.x!, z: g.z! } : null;
}
