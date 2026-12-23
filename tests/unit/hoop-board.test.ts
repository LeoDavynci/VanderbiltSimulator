import { describe, expect, it, vi } from "vitest";
import { HOOP_SITES } from "../../shared/basketballHoops";
import { EventBus } from "../../src/core/events";
import { defaultSave } from "../../src/core/save";
import { addScore, nearHoop, possiblePoints, topScores } from "../../src/net/hoops";
import { parseHoopOut, parseServerMsg } from "../../src/net/protocol";
import { HoopBoard } from "../../src/systems/hoopBoard";

const board = [{ name: "Ann", points: 30 }, { name: "Bo", points: 20 }, { name: "Cy", points: 10 }, { name: "Di", points: 4 }];

describe("points without a miss", () => {
  it("keeps one best per name, highest first", () => {
    expect(addScore(board, "Di", 25).map((e) => e.name)).toEqual(["Ann", "Di", "Bo", "Cy"]);
    expect(addScore(board, "Ann", 5)[0]).toEqual({ name: "Ann", points: 30 });
  });
  it("shows the podium and your own place", () => {
    expect(topScores(board, "Di").map((e) => e.rank)).toEqual([1, 2, 3, 4]);
    expect(topScores(board, "Bo")).toHaveLength(3);
  });
  it("only believes someone who has been at a hoop long enough", () => {
    expect(nearHoop(HOOP_SITES[0]!.x + 5, HOOP_SITES[0]!.z)).toBe(true);
    expect(nearHoop(5000, 5000)).toBe(false);
    expect(possiblePoints(2, 0, 1e6)).toBe(false);
    expect(possiblePoints(40, 1000, 2500)).toBe(true);
    expect(possiblePoints(900, 1000, 11000)).toBe(false);
  });
  it("parses only sound messages", () => {
    expect(parseHoopOut('{"t":"bask"}')).toEqual({ t: "bask" });
    expect(parseHoopOut('{"t":"bscore","points":12}')).toEqual({ t: "bscore", points: 12 });
    for (const bad of ['{"t":"bscore","points":1.5}', '{"t":"bscore","points":99999}', '{"t":"bscore"}', "null", "x"]) expect(parseHoopOut(bad)).toBeNull();
    expect(parseServerMsg('{"t":"bboard","board":[{"name":"Ann","points":4}],"top":{"name":"Bo","points":9},"record":true}')).toEqual({ t: "bboard", board: [{ name: "Ann", points: 4 }], top: { name: "Bo", points: 9 }, record: true });
    expect(parseServerMsg('{"t":"bboard","board":[{"name":"Ann"}],"top":null}')).toBeNull();
  });
  it("shows the final score over the week's board, again once the relay has added it", () => {
    const bus = new EventBus(), b = new HoopBoard(bus, { me: () => "Bo", ask: () => {}, post: () => {}, record: () => {} }, defaultSave(), () => {}), seen: { title: string; body: string }[] = [];
    bus.on("toast", (t) => { seen.push(t); });
    b.receive(board, null);
    b.finish(40);
    b.leave(40);
    b.receive(addScore(board, "Bo", 40), null);
    expect(seen.map((t) => t.body.split("\n")[0])).toEqual(["Final score: 40", "Final score: 40"]);
    expect(seen[1]!.body).toContain("1. Bo  40");
  });
  it("saves a new best at once, and shows the board only after a streak that beats your place on it", () => {
    const post = vi.fn(), save = defaultSave(), bus = new EventBus(), b = new HoopBoard(bus, { me: () => "Bo", ask: () => {}, post, record: () => {} }, save, () => {});
    let toasts = 0;
    bus.on("toast", () => { toasts++; });
    b.streak(6); b.streak(4);
    expect(save.bestBasketball).toBe(6);
    b.receive(board, board[0]!);
    b.finish(6);
    expect(toasts).toBe(0);
    b.receive(board, board[0]!);
    expect(toasts).toBe(0);
    b.finish(21);
    expect(post).toHaveBeenLastCalledWith(21);
    b.receive(addScore(board, "Bo", 21), board[0]!);
    expect(toasts).toBe(1);
    expect(b.top).toEqual({ name: "Ann", points: 30 });
  });
});
