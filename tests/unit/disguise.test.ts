import { describe, expect, it } from "vitest";
import { parseDisguiseOut, parseServerMsg } from "../../src/net/protocol";
import { cleanDisguise, DISGUISE_IDS, disguiseLabel, disguiseName, disguiseParts, disguiseScale, disguiseTagLift } from "../../src/player/disguise";

const FAKE_JWT = "aaa.bbb.ccc";

describe("disguise helpers", () => {
  it("accepts only chancellor, mrC, or null", () => {
    expect(cleanDisguise("chancellor")).toBe("chancellor");
    expect(cleanDisguise("mrC")).toBe("mrC");
    expect(cleanDisguise(null)).toBeNull();
    expect(cleanDisguise("squirrel")).toBeNull();
    expect(cleanDisguise(undefined)).toBeNull();
    expect(DISGUISE_IDS).toEqual(["chancellor", "mrC"]);
  });

  it("returns matching labels, scales, lifts, and geometry for each disguise", () => {
    expect(disguiseLabel(null)).toBe("Me");
    expect(disguiseName("chancellor")).toBe("Chancellor");
    expect(disguiseName("mrC")).toBe("Mr. C");
    expect(disguiseScale("chancellor")).toBeGreaterThan(1);
    expect(disguiseScale("mrC")).toBeGreaterThan(1);
    expect(disguiseTagLift("mrC")).toBeGreaterThan(disguiseTagLift("chancellor"));
    expect(disguiseParts("chancellor").length).toBeGreaterThan(10);
    expect(disguiseParts("mrC").length).toBeGreaterThan(10);
  });
});

describe("disguise protocol", () => {
  it("requires a valid JWT for non-null disguises and allows clearing null", () => {
    expect(parseDisguiseOut(JSON.stringify({ t: "disguise", disguise: "chancellor", token: FAKE_JWT }))).toEqual({
      t: "disguise", disguise: "chancellor", token: FAKE_JWT,
    });
    expect(parseDisguiseOut(JSON.stringify({ t: "disguise", disguise: "mrC", token: FAKE_JWT }))).toEqual({
      t: "disguise", disguise: "mrC", token: FAKE_JWT,
    });
    expect(parseDisguiseOut(JSON.stringify({ t: "disguise", disguise: "mrC" }))).toBeNull();
    expect(parseDisguiseOut(JSON.stringify({ t: "disguise", disguise: "mrC", token: "bad" }))).toBeNull();
    expect(parseDisguiseOut(JSON.stringify({ t: "disguise", disguise: "other", token: FAKE_JWT }))).toBeNull();
    expect(parseDisguiseOut(JSON.stringify({ t: "disguise", disguise: null }))).toEqual({
      t: "disguise", disguise: null, token: "",
    });
  });

  it("parses optional disguise on join messages and drops invalid values", () => {
    expect(parseServerMsg(JSON.stringify({ t: "join", id: 2, name: "Admin", look: null, disguise: "mrC" }))).toEqual({
      t: "join", id: 2, name: "Admin", look: null, disguise: "mrC",
    });
    expect(parseServerMsg(JSON.stringify({ t: "join", id: 2, name: "Admin", look: null, disguise: "chancellor" }))).toEqual({
      t: "join", id: 2, name: "Admin", look: null, disguise: "chancellor",
    });
    expect(parseServerMsg(JSON.stringify({ t: "join", id: 2, name: "Admin", look: null, disguise: "nope" }))).toEqual({
      t: "join", id: 2, name: "Admin", look: null,
    });
    expect(parseServerMsg(JSON.stringify({ t: "join", id: 2, name: "Admin", look: null }))).toEqual({
      t: "join", id: 2, name: "Admin", look: null,
    });
  });
});
