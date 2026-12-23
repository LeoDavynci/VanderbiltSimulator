import { randomGuestName } from "../net/protocol";

/** The guest name saved in a cookie string, or a new one. */
export function guestNameFrom(cookies: string, random = Math.random): string {
  return /(?:^|; )vandy_guest=(Commodore\d{4})(?:;|$)/.exec(cookies)?.[1] ?? randomGuestName(random);
}

/** The same guest name on every visit from this browser. Blocked cookies just mean a new one each time. */
export function rememberGuestName(): string {
  const name = guestNameFrom(document.cookie);
  document.cookie = `vandy_guest=${name}; max-age=31536000; path=/; SameSite=Lax`; // each visit renews the year
  return name;
}
