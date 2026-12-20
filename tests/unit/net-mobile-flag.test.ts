import { describe, expect, it } from "vitest";
import { parseHi, parseServerMsg } from "../../src/net/protocol";

describe("mobile flag", () => {
  it("passes through hi and join only when it is exactly true", () => {
    expect(parseHi(JSON.stringify({ t: "hi", name: "A", look: null, mobile: true }))?.mobile).toBe(true);
    expect(parseHi(JSON.stringify({ t: "hi", name: "A", look: null, mobile: "yes" }))).not.toHaveProperty("mobile");
    expect(parseServerMsg(JSON.stringify({ t: "join", id: 3, name: "A", look: null, mobile: true }))).toMatchObject({ t: "join", mobile: true });
    expect(parseServerMsg(JSON.stringify({ t: "join", id: 3, name: "A", look: null }))).not.toHaveProperty("mobile");
  });
});
