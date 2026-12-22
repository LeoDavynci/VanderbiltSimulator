import { describe, expect, it } from "vitest";
import { parseServerMsg, parseTagOut } from "../../src/net/protocol";
import { acceptInvite, canInvite, leaveTag, passIt } from "../../src/net/tag";

describe("tag rules", () => {
  const two = acceptInvite(null, 1, 2, 10, 20)!;
  const three = acceptInvite(two, 2, 3, 99, 99)!;

  it("starts a ring at the invite with the inviter it, and later players keep that ring", () => {
    expect(two).toEqual({ players: [1, 2], it: 1, x: 10, z: 20 });
    expect(three).toEqual({ players: [1, 2, 3], it: 1, x: 10, z: 20 });
  });
  it("lets only players add to a running game", () => {
    expect(canInvite(two, 3, 4)).toBe(false);
    expect(canInvite(two, 1, 2)).toBe(false);
    expect(canInvite(null, 1, 1)).toBe(false);
  });
  it("passes it only from it to a player", () => {
    expect(passIt(two, 1, 2)?.it).toBe(2);
    expect(passIt(two, 2, 1)).toBeNull();
    expect(passIt(two, 1, 3)).toBeNull();
  });
  it("ends when any player leaves", () => {
    expect(leaveTag(three, 3)).toBeNull();
    expect(leaveTag(three, 4)).toBe(three);
  });
  it("drops bad messages", () => {
    expect(parseTagOut('{"t":"tinvite","to":2,"x":null,"z":0}')).toBeNull();
    expect(parseTagOut('{"t":"tgot","from":40}')).toEqual({ t: "tgot", from: 40 });
    expect(parseTagOut('{"t":"tgot"}')).toBeNull();
    expect(parseServerMsg('{"t":"tag","game":{"players":"x"}}')).toBeNull();
    expect(parseServerMsg('{"t":"tag","game":null}')).toEqual({ t: "tag", game: null });
  });
});
