// The player's account: who is signed in, sign up with an emailed code, and sign in with a password. Guests never need any of this.
// The Supabase library is loaded on demand so it does not slow the first paint.
import { accountEmail, signInCode } from "../../shared/accountInput";
import { scheduleSlots, type ClassSlot } from "../../shared/scheduleImport";
import { tidyName } from "../net/protocol";
import { CONFIG } from "./config";
import { usableSpot, type Spot } from "./resume";
import type { Stats } from "./stats";

const A = CONFIG.account;

export interface AuthError { message: string; status?: number; code?: string }
export interface AuthUser { id: string; email: string; name: string | null; admin?: boolean }
type Reply = Promise<AuthError | null>;
/** The few Supabase calls the game needs, so tests can stand in for it. */
export interface AuthBackend {
  watch(onUser: (user: AuthUser | null) => void): void;
  signUp(email: string, password: string, name: string, redirectTo: string | undefined): Reply;
  signIn(email: string, password: string): Reply;
  verify(email: string, code: string): Reply;
  resendSignUp(email: string): Reply;
  sendResetCode(email: string): Reply;
  update(changes: { password?: string; name?: string }): Reply;
  signOut(): Reply;
  token(): Promise<string | null>;
  readStats(id: string): Promise<Stats | null>; // throws when the server cannot be read
  writeStats(id: string, stats: Stats): Promise<void>;
  readSpot(id: string): Promise<Spot | null>; // throws when the server cannot be read
  writeSpot(id: string, spot: Spot): Promise<void>;
  readNpc(id: string): Promise<NpcState>; // throws when the server cannot be read
  writeSchedule(id: string, slots: readonly ClassSlot[]): Promise<void>; // saving no classes also takes the NPC out of the world
  setNpcOn(id: string, on: boolean): Promise<void>;
  setHome(id: string, home: string | null): Promise<void>;
}

/** My NPC: the saved classes, whether the player has added the NPC to the world, and the building they live in (an OSM name, or null). */
export interface NpcState { slots: ClassSlot[]; on: boolean; home: string | null }

interface StatsRow { time_played_sec: number; distance_m: number; webs_swung: number; bonks: number; crashes: number; top_speed_mps: number; highest_m: number; discovered: string[]; golden_squirrels: number[] }

/** confirm: the password was right but the email was never verified, so a new code is on its way. */
export type Result = { ok: true } | { ok: false; message: string; confirm?: boolean };

async function supabaseBackend(): Promise<AuthBackend> {
  const { createClient } = await import("@supabase/supabase-js");
  const client = createClient(A.url, A.key), { auth } = client; // keeps the session in localStorage and renews it
  return {
    readStats: async (id) => {
      const { data, error } = await client.from("player_stats").select("*").eq("user_id", id).maybeSingle();
      if (error) throw new Error(error.message);
      const row = data as StatsRow | null;
      return row && { timePlayedSec: row.time_played_sec, distanceM: row.distance_m, websSwung: row.webs_swung, bonks: row.bonks, crashes: row.crashes, topSpeedMps: row.top_speed_mps, highestM: row.highest_m, discovered: row.discovered, goldenSquirrels: row.golden_squirrels };
    },
    writeStats: async (id, s) => {
      const { error } = await client.from("player_stats").upsert({
        user_id: id, time_played_sec: Math.floor(s.timePlayedSec), distance_m: Math.floor(s.distanceM), webs_swung: s.websSwung,
        bonks: s.bonks, crashes: s.crashes, top_speed_mps: s.topSpeedMps, highest_m: s.highestM,
        discovered: s.discovered, golden_squirrels: s.goldenSquirrels, updated_at: new Date().toISOString(),
      });
      if (error) throw new Error(error.message);
    },
    readSpot: async (id) => {
      const { data, error } = await client.from("player_stats").select("last_x,last_y,last_z").eq("user_id", id).maybeSingle();
      if (error) throw new Error(error.message);
      const row = data as { last_x: number | null; last_y: number | null; last_z: number | null } | null;
      return row ? usableSpot({ x: row.last_x, y: row.last_y, z: row.last_z }) : null;
    },
    writeSpot: async (id, spot) => { // an upsert of only these columns leaves the progress counters alone
      const { error } = await client.from("player_stats").upsert({ user_id: id, last_x: spot.x, last_y: spot.y, last_z: spot.z, updated_at: new Date().toISOString() });
      if (error) throw new Error(error.message);
    },
    readNpc: async (id) => {
      const { data, error } = await client.from("class_schedule").select("slots,npc_on,home").eq("user_id", id).maybeSingle();
      if (error) throw new Error(error.message);
      const row = data as { slots: unknown; npc_on: boolean; home: string | null } | null;
      const slots = scheduleSlots(row?.slots, CONFIG.mySchedule.maxClasses);
      return { slots, on: !!row?.npc_on && slots.length > 0, home: typeof row?.home === "string" && row.home ? row.home : null };
    },
    writeSchedule: async (id, slots) => {
      const { error } = await client.from("class_schedule").upsert({ user_id: id, slots, ...(slots.length ? {} : { npc_on: false }), updated_at: new Date().toISOString() });
      if (error) throw new Error(error.message);
    },
    setHome: async (id, home) => {
      const { error } = await client.from("class_schedule").upsert({ user_id: id, home, updated_at: new Date().toISOString() });
      if (error) throw new Error(error.message);
    },
    setNpcOn: async (id, on) => {
      const { error } = await client.from("class_schedule").upsert({ user_id: id, npc_on: on, updated_at: new Date().toISOString() });
      if (error) throw new Error(error.message);
    },
    watch: (onUser) => {
      auth.onAuthStateChange((_event, session) => {
        const user = session?.user, name: unknown = user?.user_metadata.name;
        // app_metadata is set from the Supabase dashboard only; players cannot edit it, unlike user_metadata.
        onUser(user?.email ? { id: user.id, email: user.email, name: typeof name === "string" ? name : null, admin: user.app_metadata.admin === true } : null);
      });
    },
    signUp: async (email, password, name, emailRedirectTo) => {
      const { data, error } = await auth.signUp({ email, password, options: { data: { name }, emailRedirectTo } });
      // Supabase answers a repeat sign up with a user that has no identities, and sends nothing.
      return error ?? (data.user?.identities?.length === 0 ? { message: "exists", code: "user_already_exists" } : null);
    },
    signIn: async (email, password) => (await auth.signInWithPassword({ email, password })).error,
    verify: async (email, token) => (await auth.verifyOtp({ email, token, type: "email" })).error,
    resendSignUp: async (email) => (await auth.resend({ type: "signup", email })).error,
    sendResetCode: async (email) => (await auth.signInWithOtp({ email, options: { shouldCreateUser: false } })).error,
    update: async ({ password, name }) => (await auth.updateUser({ password, data: name ? { name } : undefined })).error,
    signOut: async () => (await auth.signOut({ scope: "local" })).error,
    token: async () => (await auth.getSession()).data.session?.access_token ?? null, // renews an expired one
  };
}

const ok: Result = { ok: true };
const fail = (message: string): Result => ({ ok: false, message });
const UNREACHABLE = "Could not reach the sign in server. Check your connection and try again.";
const BAD_EMAIL = `Use your @${A.emailDomain} email address.`;
const SHORT_PASSWORD = `Use a password of at least ${A.passwordMin} characters.`;
const MESSAGES: Record<string, string> = {
  user_already_exists: "That email already has an account. Sign in instead.",
  invalid_credentials: "Wrong email or password.",
  otp_expired: "That code is wrong or has expired.",
  otp_disabled: "No account uses that email. Create one first.",
  weak_password: "Choose a stronger password.",
};

function explain(error: AuthError, otherwise: string): string {
  if (error.status === 429) return "Too many tries. Wait a while and try again.";
  return MESSAGES[error.code ?? ""] ?? otherwise;
}

export class Account {
  /** The signed in address, or null for a guest. */
  email: string | null = null;
  name: string | null = null;
  id: string | null = null;
  /** May fly and teleport. */
  admin = false;
  /** My NPC for the signed in player, null until loaded or for a guest. */
  npc: NpcState | null = null;
  /** Called whenever npc changes. */
  onNpc: () => void = () => {};
  /** Runs before signing out, while the session can still write. */
  beforeSignOut: () => Promise<void> = async () => {};
  /** Called whenever someone signs in, signs out or is renamed, including a session restored on load. */
  onChange: () => void = () => {};
  private backend: Promise<AuthBackend> | null = null;

  constructor(private readonly load: () => Promise<AuthBackend> = supabaseBackend) {}

  /** Restore a saved session. A failure leaves the player a guest. */
  async start(): Promise<void> {
    try { await this.connect(); } catch { /* offline: play as a guest */ }
  }

  /** Create the account. It cannot be used until the emailed code is confirmed. */
  async signUp(rawName: string, rawEmail: string, password: string, redirectTo?: string): Promise<Result> {
    const name = tidyName(rawName), email = accountEmail(rawEmail, A.emailDomain);
    if (!name) return fail("Choose another display name.");
    if (!email) return fail(BAD_EMAIL);
    if (password.length < A.passwordMin) return fail(SHORT_PASSWORD);
    return this.call((b) => b.signUp(email, password, name, redirectTo), "Could not create the account. Try again later.");
  }

  async signIn(rawEmail: string, password: string): Promise<Result> {
    const email = accountEmail(rawEmail, A.emailDomain);
    if (!email) return fail(BAD_EMAIL);
    if (!password) return fail("Enter your password.");
    try {
      const backend = await this.connect(), error = await backend.signIn(email, password);
      if (!error) return ok;
      if (error.code !== "email_not_confirmed") return fail(explain(error, "Could not sign in. Try again later."));
      const resent = await backend.resendSignUp(email);
      return resent ? fail(explain(resent, "Could not send the code. Try again later.")) : { ok: false, confirm: true, message: "Verify your email first. We sent you a new code." };
    } catch {
      return fail(UNREACHABLE);
    }
  }

  /** Send the sign up code again. */
  async resendSignUp(rawEmail: string): Promise<Result> {
    const email = accountEmail(rawEmail, A.emailDomain);
    if (!email) return fail(BAD_EMAIL);
    return this.call((b) => b.resendSignUp(email), "Could not send the code. Try again later.");
  }

  /** Email a code to someone who forgot their password. */
  async sendResetCode(rawEmail: string): Promise<Result> {
    const email = accountEmail(rawEmail, A.emailDomain);
    if (!email) return fail(BAD_EMAIL);
    return this.call((b) => b.sendResetCode(email), "Could not send the code. Try again later.");
  }

  /**
   * Prove the address with the emailed code, then set the password (and name). Sign up runs this too: setting the password again here
   * means one typed earlier by someone else for this address stops working.
   */
  async confirm(rawEmail: string, rawCode: string, password: string, rawName = ""): Promise<Result> {
    const email = accountEmail(rawEmail, A.emailDomain), code = signInCode(rawCode, A.codeLength), name = tidyName(rawName) || undefined;
    if (rawName.trim() && !name) return fail("Choose another display name.");
    if (!email) return fail(BAD_EMAIL);
    if (password.length < A.passwordMin) return fail(SHORT_PASSWORD);
    if (this.email !== email) { // already signed in: the code was accepted on an earlier try
      if (!code) return fail(`Enter the ${A.codeLength} digit code from the email.`);
      const verified = await this.call((b) => b.verify(email, code), "That code is wrong or has expired.");
      if (!verified.ok) return verified;
    }
    return this.call(async (b) => {
      const error = await b.update({ password, name });
      if (error?.code !== "same_password") return error;
      return name ? b.update({ name }) : null; // the password was already right
    }, "Your email is verified, but the password was not saved. Try again.");
  }

  async rename(rawName: string): Promise<Result> {
    const name = tidyName(rawName);
    if (!name) return fail("Choose another display name.");
    return this.call((b) => b.update({ name }), "Could not save the name. Try again.");
  }

  /** The login token the relay checks before showing a chat line, or null for a guest. */
  async token(): Promise<string | null> {
    try { return await (await this.connect()).token(); } catch { return null; }
  }

  async readStats(id: string): Promise<Stats | null> { return (await this.connect()).readStats(id); }
  async writeStats(id: string, stats: Stats): Promise<void> { return (await this.connect()).writeStats(id, stats); }

  /** Where the signed in player last stood (null for a guest, or before the first save). Set by loadSpot. */
  spot: Spot | null = null;
  /** True once loadSpot has heard back, so a first visit is not mistaken for a slow server. */
  spotLoaded = false;

  /** Read the saved spot. A server that cannot be reached leaves what was there. */
  async loadSpot(): Promise<void> {
    const id = this.id;
    if (!id) { this.spot = null; this.spotLoaded = false; return; }
    try { this.spot = await (await this.connect()).readSpot(id); } catch { return; }
    if (this.id === id) this.spotLoaded = true;
  }

  /** Remember where the player is for the next visit. Quiet: a failed write just means the next one tries again. */
  async saveSpot(spot: Spot): Promise<boolean> {
    const id = this.id;
    if (!id) return false;
    try { await (await this.connect()).writeSpot(id, spot); this.spot = spot; return true; } catch { return false; }
  }

  /** Read the signed in player's NPC (null for a guest) and tell onNpc. A server that cannot be reached leaves what was there. */
  async loadNpc(): Promise<void> {
    const id = this.id;
    try { this.npc = id ? await (await this.connect()).readNpc(id) : null; } catch { return; }
    if (this.id === id) this.onNpc();
  }

  /** Save the classes. With none, the NPC comes out of the world too. */
  async saveSchedule(slots: readonly ClassSlot[]): Promise<Result> {
    const id = this.id, clean = scheduleSlots(slots, CONFIG.mySchedule.maxClasses);
    if (!id) return fail("Sign in to save your schedule.");
    const result = await this.call(async (b) => { await b.writeSchedule(id, clean); return null; }, "Could not save your schedule. Try again.");
    if (result.ok) { this.npc = { slots: clean, on: !!this.npc?.on && clean.length > 0, home: this.npc?.home ?? null }; this.onNpc(); }
    return result;
  }

  /** Where the NPC lives: its day starts and ends there. null clears it. Needs no saved classes. */
  async saveHome(rawHome: string | null): Promise<Result> {
    const id = this.id, home = rawHome && rawHome.length <= 120 ? rawHome : null;
    if (!id) return fail("Sign in to save your home.");
    const result = await this.call(async (b) => { await b.setHome(id, home); return null; }, "Could not save your home. Try again.");
    if (result.ok) { this.npc = { slots: this.npc?.slots ?? [], on: this.npc?.on ?? false, home }; this.onNpc(); }
    return result;
  }

  /** Add the NPC to the world, or take it out. Adding needs saved classes. */
  async setNpcOn(on: boolean): Promise<Result> {
    const id = this.id;
    if (!id) return fail("Sign in to add your NPC.");
    if (on && !this.npc?.slots.length) return fail("Import your schedule first.");
    const result = await this.call(async (b) => { await b.setNpcOn(id, on); return null; }, "Could not update your NPC. Try again.");
    if (result.ok && this.npc) { this.npc = { ...this.npc, on }; this.onNpc(); }
    return result;
  }

  async signOut(): Promise<Result> {
    await this.beforeSignOut().catch(() => {});
    return this.call((b) => b.signOut(), "Could not sign out. Try again.");
  }

  private connect(): Promise<AuthBackend> {
    this.backend ??= this.load().then((b) => {
      b.watch((user) => {
        const email = user?.email ?? null, name = user?.name ?? null, admin = user?.admin ?? false;
        this.id = user?.id ?? null;
        if (email === this.email && name === this.name && admin === this.admin) return;
        this.admin = admin;
        this.email = email;
        this.name = name;
        this.onChange();
      });
      return b;
    }).catch((error: unknown) => { this.backend = null; throw error; }); // the next attempt loads again
    return this.backend;
  }

  private async call(run: (b: AuthBackend) => Reply, otherwise: string): Promise<Result> {
    try {
      const error = await run(await this.connect());
      return error ? fail(explain(error, otherwise)) : ok;
    } catch {
      return fail(UNREACHABLE);
    }
  }
}
