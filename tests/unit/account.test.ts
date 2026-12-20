import { describe, expect, it } from "vitest";
import { accountEmail, signInCode } from "../../shared/accountInput";
import { Account, type AuthBackend, type AuthError, type AuthUser } from "../../src/core/account";

function fake(errors: Partial<Record<keyof AuthBackend, AuthError>> = {}) {
  const calls: unknown[][] = [];
  let tell: (user: AuthUser | null) => void = () => {};
  const reply = async (name: keyof AuthBackend, ...args: unknown[]): Promise<AuthError | null> => { calls.push([name, ...args]); return errors[name] ?? null; };
  const backend: AuthBackend = {
    watch: (cb) => { tell = cb; },
    signUp: (email, password, name) => reply("signUp", email, password, name),
    signIn: async (email, password) => { const e = await reply("signIn", email, password); if (!e) tell({ id: "1", email, name: "Ann" }); return e; },
    verify: async (email, code) => { const e = await reply("verify", email, code); if (!e) tell({ id: "1", email, name: null }); return e; },
    resendSignUp: (email) => reply("resendSignUp", email),
    sendResetCode: (email) => reply("sendResetCode", email),
    update: (changes) => reply("update", changes),
    signOut: async () => { tell(null); return null; },
    token: async () => null,
    readStats: async () => null,
    writeStats: async () => {},
    readSpot: async () => null, writeSpot: async () => {},
    readNpc: async () => ({ slots: [], on: false, home: null }),
    writeSchedule: async () => {},
    setNpcOn: async () => {}, setHome: async () => {},
  };
  return { calls, account: new Account(async () => backend), restore: (user: AuthUser) => tell(user) };
}

const EMAIL = "ann@vanderbilt.edu", PASSWORD = "correct horse";

describe("account input", () => {
  it("accepts only vanderbilt.edu addresses, lowercased", () => {
    expect(accountEmail("  Ann.B@Vanderbilt.EDU ", "vanderbilt.edu")).toBe("ann.b@vanderbilt.edu");
    for (const bad of ["ann@gmail.com", "ann@vanderbilt.edu.evil.com", "ann@evilvanderbilt.edu", "ann@sub.vanderbilt.edu", "a@b@vanderbilt.edu", "@vanderbilt.edu", "vanderbilt.edu", ""])
      expect(accountEmail(bad, "vanderbilt.edu"), bad).toBeNull();
  });
  it("reads a code of the right length, ignoring spaces", () => {
    expect(signInCode(" 123 456 ", 6)).toBe("123456");
    for (const bad of ["12345", "1234567", "12345a", ""]) expect(signInCode(bad, 6), bad).toBeNull();
  });
});

describe("Account", () => {
  it("refuses another domain, a short password or no name before calling the server", async () => {
    const f = fake();
    for (const result of [await f.account.signUp("Ann", "ann@gmail.com", PASSWORD), await f.account.signUp("Ann", EMAIL, "short"), await f.account.signUp("  ", EMAIL, PASSWORD)])
      expect(result.ok).toBe(false);
    expect(f.calls).toEqual([]);
  });
  it("signs up, verifies the code, and sets the password again", async () => {
    const f = fake();
    expect(await f.account.signUp("Ann", "Ann@vanderbilt.edu", PASSWORD)).toEqual({ ok: true });
    expect(await f.account.confirm(EMAIL, "123456", PASSWORD, "Ann")).toEqual({ ok: true });
    expect(f.calls).toEqual([["signUp", EMAIL, PASSWORD, "Ann"], ["verify", EMAIL, "123456"], ["update", { password: PASSWORD, name: "Ann" }]]);
  });
  it("treats an unchanged password as success and still saves the name", async () => {
    let first = true;
    const f = fake();
    const inner = new Account(async () => ({
      watch: () => {}, readSpot: async () => null, writeSpot: async () => {}, signUp: async () => null, signIn: async () => null, verify: async () => null, resendSignUp: async () => null, sendResetCode: async () => null, signOut: async () => null, token: async () => null, readStats: async () => null, writeStats: async () => {}, readNpc: async () => ({ slots: [], on: false, home: null }), writeSchedule: async () => {}, setNpcOn: async () => {}, setHome: async () => {},
      update: async (changes) => { f.calls.push(["update", changes]); const e = first ? { message: "x", code: "same_password" } : null; first = false; return e; },
    }));
    expect(await inner.confirm(EMAIL, "123456", PASSWORD, "Ann")).toEqual({ ok: true });
    expect(f.calls).toEqual([["update", { password: PASSWORD, name: "Ann" }], ["update", { name: "Ann" }]]);
  });
  it("does not set a password when the code is wrong", async () => {
    const f = fake({ verify: { message: "x", code: "otp_expired" } });
    expect(await f.account.confirm(EMAIL, "000000", PASSWORD)).toMatchObject({ ok: false, message: "That code is wrong or has expired." });
    expect(f.calls.map((c) => c[0])).toEqual(["verify"]);
  });
  it("signs in with a password, reports the name, and signs out", async () => {
    const f = fake(), seen: (string | null)[] = [];
    f.account.onChange = () => seen.push(f.account.name);
    expect(await f.account.signIn(EMAIL, PASSWORD)).toEqual({ ok: true });
    await f.account.signOut();
    expect(seen).toEqual(["Ann", null]);
  });
  it("sends a new code when the email was never verified", async () => {
    const f = fake({ signIn: { message: "x", code: "email_not_confirmed" } });
    expect(await f.account.signIn(EMAIL, PASSWORD)).toMatchObject({ ok: false, confirm: true });
    expect(f.calls.map((c) => c[0])).toEqual(["signIn", "resendSignUp"]);
  });
  it("explains common failures", async () => {
    expect(await fake({ signIn: { message: "x", code: "invalid_credentials" } }).account.signIn(EMAIL, PASSWORD)).toMatchObject({ message: "Wrong email or password." });
    expect(await fake({ signUp: { message: "x", code: "user_already_exists" } }).account.signUp("Ann", EMAIL, PASSWORD)).toMatchObject({ message: expect.stringContaining("already has an account") });
    expect(await fake({ sendResetCode: { message: "x", status: 429 } }).account.sendResetCode(EMAIL)).toMatchObject({ message: expect.stringContaining("Too many") });
  });
  it("restores a saved session on start", async () => {
    const f = fake();
    await f.account.start();
    f.restore({ id: "1", email: EMAIL, name: "Ann" });
    expect([f.account.email, f.account.name]).toEqual([EMAIL, "Ann"]);
  });
  it("stays a guest when the server cannot be reached, and tries again later", async () => {
    let tries = 0;
    const account = new Account(async () => { tries++; throw new Error("offline"); });
    await account.start();
    expect(await account.signIn(EMAIL, PASSWORD)).toMatchObject({ ok: false });
    expect(account.email).toBeNull();
    expect(tries).toBe(2);
  });
});

describe("admin", () => {
  it("follows the signed in user, even when nothing else about them changed", async () => {
    const f = fake(), user = { id: "1", email: EMAIL, name: "Ann" };
    await f.account.start();
    f.restore(user);
    expect(f.account.admin).toBe(false);
    f.restore({ ...user, admin: true });
    expect(f.account.admin).toBe(true);
    f.restore(null as never);
    expect(f.account.admin).toBe(false);
  });
});
