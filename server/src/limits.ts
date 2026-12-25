// What one connection may cost the relay. Pure rules, no Workers imports, so they are unit tested with the game.

export const MESSAGE_RATE = 60, MESSAGE_BURST = 120; // per second and at once: a player sends about 5 poses a second, 30 in a go-kart, plus the odd action
export const SPORT_RATE = 8, SPORT_BURST = 16; // sport events passed on: a shot is three in about two seconds. More are dropped, not punished
export const MESSAGE_MAX = 8192; // characters or bytes: the longest honest one is a chat line with its login token
export const HI_MS = 10_000; // a connection that has not introduced itself by then is closed
export const IDLE_MS = 5 * 60_000; // and one that has said nothing for this long
export const SWEEP_MS = 5_000;
export const REFUSED_MS = 2_000; // extra wait after a chat line the database refused
export const ADMIN_TRIES = 5; // different tokens one connection may ask Supabase about

export interface Budget { left: number; heardAt: number; since: number }
export const newBudget = (now: number, burst = MESSAGE_BURST): Budget => ({ left: burst, heardAt: now, since: now });

/** Count a message arriving at `now`. False once the connection has sent more than it may, or one that is too long. */
export function spend(b: Budget, now: number, size: number, rate = MESSAGE_RATE, burst = MESSAGE_BURST): boolean {
  b.left = Math.min(burst, b.left + ((now - b.heardAt) / 1000) * rate) - 1;
  b.heardAt = now;
  return b.left >= 0 && size <= MESSAGE_MAX;
}

/** True for a connection that never said hi, or has gone silent. */
export const expired = (b: Budget, hi: boolean, now: number): boolean => (hi ? now - b.heardAt > IDLE_MS : now - b.since > HI_MS);
