import { expect, it } from "vitest";
import { logScore } from "../../server/src/chatLog";
import { parseDiscOut, parseHoopOut, parseKickOut } from "../../src/net/protocol";

it("carries the login token with a sport score, and keeps the history under it", async () => {
  expect(parseHoopOut('{"t":"bscore","points":4,"token":"a.b.c"}')).toMatchObject({ token: "a.b.c" });
  expect(parseKickOut('{"t":"kick","end":1,"x":0,"z":0,"needle":0,"token":"a.b.c"}')).toMatchObject({ token: "a.b.c" });
  expect(parseDiscOut(JSON.stringify({ t: "disc", throws: Array(9).fill(1), token: "a.b.c" }))).toMatchObject({ token: "a.b.c" });
  expect(parseHoopOut('{"t":"bscore","points":4,"token":7}')).not.toHaveProperty("token");
  let sent: { url: string; body: unknown } | undefined;
  await logScore("a.b.c", "discgolf", 200, (async (url: string, init: RequestInit) => { sent = { url, body: JSON.parse(init.body as string) }; return new Response(); }) as typeof fetch);
  expect(sent?.url).toMatch(/rpc\/log_score$/);
  expect(sent?.body).toEqual({ game: "discgolf", score: 200 });
});
