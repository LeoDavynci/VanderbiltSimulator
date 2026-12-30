import { EMOTES } from "../../src/player/emotes";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BITE_HIT, DRONE_FLAG, DRONE_Y_MIN, DRONE_Y_STEP, cleanLook, cleanName, randomGuestName, tidyName, decodePose, decodeRelayed, encodePose, LOOK_MAX_CHARS, NAME_MAX, parseHi, parseHitOut, parseServerMsg, parseSnowThrow, POSE_BYTES, RELAYED_BYTES, RELAYED_WEB_BYTES, WEB_BYTES, relayPose, legacyRelayedPose, type NetPose } from "../../src/net/protocol";
import { lerpYaw, push, sample, type Snap } from "../../src/net/interp";

const pose: NetPose = { x: 12.5, y: 3.25, z: -40.75, yaw: 1.5, speed: 5.5, vy: -2.5, grounded: true, slide: false, glide: true, squirrel: false, ride: 2, down: false, punch: false };
const snap = (t: number, x: number, over: Partial<NetPose> = {}): Snap => ({ t, pose: { ...pose, x, z: 0, ...over } });

describe("net protocol", () => {
  it("assigns a four-digit Commodore name that survives the relay name filter", () => {
    expect(randomGuestName(() => 0)).toBe("Commodore0000");
    expect(randomGuestName(() => 0.0423)).toBe("Commodore0423");
    expect(cleanName(randomGuestName(() => 0.99999))).toBe("Commodore9999");
  });
  it("checks chosen guest names and rejects blocked names even on direct socket messages", () => {
    for (const name of ["Alex Lee", "Vandy_21", "Scunthorpe", "Dickinson", "Cassandra"]) {
      expect(parseHi(JSON.stringify({ t:"hi", name }))?.name).toBe(name);
    }
    for (const name of ["sh1t", "f.u.c.k", "fuuuuck", "ＦＵＣＫ", "shit123"]) {
      expect(tidyName(name)).toBe("");
      expect(parseHi(JSON.stringify({ t:"hi", name }))?.name).toBe("Student");
      expect(parseServerMsg(JSON.stringify({ t:"say", name, id:1, text:"hi" }))).toMatchObject({name:"Student"});
    }
  });
  it("imports no engine, so the server can use it", () => {
    for (const f of ["src/net/protocol.ts", "src/net/interp.ts"]) expect(readFileSync(f, "utf8")).not.toMatch(/@babylonjs/);
  });

  it("round-trips a pose in 20 bytes", () => {
    const buf = encodePose(pose);
    expect(buf.byteLength).toBe(POSE_BYTES);
    expect(decodePose(buf)).toEqual(pose);
  });

  it("clamps speeds that do not fit and keeps flags apart", () => {
    const p = decodePose(encodePose({ ...pose, speed: 99, vy: -99, grounded: false, slide: true, squirrel: true, ride: 2 }))!;
    expect(p.speed).toBeCloseTo(31.875);
    expect(p.vy).toBe(-31);
    expect(p).toMatchObject({ grounded: false, slide: true, glide: true, squirrel: true, ride: 2 });
  });

  it("sends a onewheel as a scooter with the slide bit, so the relay and older clients see a scooter", () => {
    const one: NetPose = { ...pose, glide: false, ride: 4 }, buf = encodePose(one);
    expect(buf.byteLength).toBe(POSE_BYTES);
    expect(new Uint8Array(buf)[19]! >> 4 & 3).toBe(1); // what the relay reads
    expect(decodeRelayed(relayPose(buf, 5)!)!.pose).toEqual(one);
    expect(decodePose(encodePose({ ...one, ride: 1, slide: true }))).toMatchObject({ ride: 1, slide: false }); // a scooter never turns into one
  });

  it("sends which bike it is in the action byte, and nothing extra for the city bike", () => {
    for (const model of [1, 2, 3, 4]) {
      const bike: NetPose = { ...pose, model }, buf = encodePose(bike);
      expect(decodeRelayed(relayPose(buf, 5)!)!.pose).toEqual(bike);
      expect(decodeRelayed(legacyRelayedPose(relayPose(buf, 5)!))!.pose).toEqual(pose);
    }
    expect(encodePose({ ...pose, model: 0 }).byteLength).toBe(POSE_BYTES);
    expect(decodePose(encodePose({ ...pose, model: 2, mountedStrike: "kickLeft" }))).toEqual({ ...pose, mountedStrike: "kickLeft" }); // the strike wins for its moment
    expect(decodePose(encodePose({ ...pose, ride: 0, model: 2 }))!.model).toBeUndefined();
  });

  it("sends which scooter it is the same way, and a onewheel is still a onewheel", () => {
    const { glide: _, ...rest } = pose;
    for (const model of [1, 2]) {
      const s: NetPose = { ...rest, glide: false, ride: 1, model };
      expect(decodeRelayed(relayPose(encodePose(s), 5)!)!.pose).toEqual(s);
    }
    expect(decodePose(encodePose({ ...pose, ride: 1, model: 4 }))!.model).toBeUndefined(); // a bike's number on a scooter
    expect(decodePose(encodePose({ ...pose, glide: false, ride: 4, model: 0 }))).toMatchObject({ ride: 4 });
  });

  it("sends a squirrel's build and climbing in the action byte, through the relay, leaving the ride bits alone", () => {
    const sq: NetPose = { ...pose, ride: 0, glide: false, squirrel: true, squirrelBuild: 5, climb: true };
    const buf = encodePose(sq);
    expect(buf.byteLength).toBe(POSE_BYTES + 2);
    expect(new Uint8Array(buf)[19]! >> 4 & 3).toBe(0); // the relay reads the ride from here
    expect(decodePose(buf)).toMatchObject({ squirrel: true, squirrelBuild: 5, climb: true, ride: 0 });
    const relayed = decodeRelayed(relayPose(encodePose({ ...sq, squirrelBuild: 0, climb: false }), 9)!)!;
    expect(relayed.pose).toMatchObject({ squirrel: true, squirrelBuild: 0, climb: false });
    expect(decodePose(encodePose({ ...pose, squirrel: false, squirrelBuild: 3 }))!.squirrelBuild).toBeUndefined(); // only a squirrel carries one
  });

  it("sends a go-kart's number, through the relay, never as the FSAE car or an emote", () => {
    const car = { ...pose, ride: 3 as const, squirrel: false };
    for (const kart of [1, 12]) {
      const got = decodeRelayed(relayPose(encodePose({ ...car, kart, fsae: true, emote: "wave" }), 4)!)!.pose;
      expect(got.kart).toBe(kart);
      expect(got.fsae).toBeUndefined();
      expect(got.emote).toBeUndefined();
    }
    for (const emote of EMOTES) expect(decodePose(encodePose({ ...car, emote }))!.kart).toBeUndefined();
    expect(decodePose(encodePose({ ...car, fsae: true }))!.kart).toBeUndefined();
  });

  it("says when the car is the FSAE car, through the relay", () => {
    const car: NetPose = { ...pose, ride: 3, glide: false, skid: { front: false, rear: false }, fsae: true };
    expect(decodeRelayed(relayPose(encodePose(car), 4)!)!.pose).toEqual(car);
    expect(encodePose({ ...car, fsae: false }).byteLength).toBe(POSE_BYTES);
    expect(decodePose(encodePose({ ...pose, ride: 2, fsae: true }))!.fsae).toBeUndefined(); // only a car can be it
    expect(parseServerMsg('{"t":"fsae","at":null}')).toEqual({ t: "fsae", at: null });
    expect(parseServerMsg('{"t":"fsae","at":{"x":1,"z":2,"yaw":3}}')).toEqual({ t: "fsae", at: { x: 1, z: 2, yaw: 3 } });
    expect(parseServerMsg('{"t":"fsae","at":{"x":1}}')).toBeNull();
  });

  it("accepts a squirrel bite as a hit move", () => {
    expect(parseHitOut(`{"t":"hit","to":3,"yaw":0,"move":${BITE_HIT}}`)).toMatchObject({ move: BITE_HIT });
    expect(parseServerMsg(`{"t":"hit","from":3,"yaw":0,"move":${BITE_HIT}}`)).toMatchObject({ move: BITE_HIT });
  });

  it("sends a car's skids in the slide and glide bits, with no new bytes, so the server needs no change", () => {
    const car: NetPose = { ...pose, ride: 3, slide: false, glide: false, skid: { front: false, rear: true } };
    const buf = encodePose(car);
    expect(buf.byteLength).toBe(POSE_BYTES);
    expect(decodePose(buf)).toEqual(car);
    expect(decodeRelayed(relayPose(encodePose({ ...car, skid: { front: true, rear: false } }), 4)!)!.pose.skid).toEqual({ front: true, rear: false });
    // On foot the bits keep their meaning and there is no skid.
    expect(decodePose(encodePose({ ...pose, ride: 0, slide: true }))).toMatchObject({ slide: true });
    expect(decodePose(encodePose({ ...pose, ride: 0, slide: true }))!.skid).toBeUndefined();
  });

  it("sends a flying drone in the web pose's spare bits, so the relay and older clients need no change", () => {
    const drone = { x: -812.375, y: 57.25, z: 1204.5, yaw: 2.5 };
    const buf = encodePose({ ...pose, ride: 0, glide: false, drone });
    expect(buf.byteLength).toBe(WEB_BYTES); // a size the deployed relay already passes along
    expect(new Uint8Array(buf)[20]).toBe(DRONE_FLAG); // no web mode, no roll: an older client reads a plain pose
    const back = decodePose(buf)!;
    expect(back.drone).toEqual({ x: drone.x, y: drone.y, z: drone.z, yaw: expect.closeTo(drone.yaw, 3) });
    expect(back.web).toBeUndefined();
    expect(back.roll).toBeUndefined();
    const relayed = decodeRelayed(relayPose(buf, 6)!)!;
    expect(relayed.id).toBe(6);
    expect(relayed.pose.drone).toEqual(back.drone);
    expect(relayed.pose).toMatchObject({ x: pose.x, y: pose.y, z: pose.z, yaw: pose.yaw, speed: pose.speed }); // the body fields are the pilot's, untouched
    expect(relayPose(buf, 6)!.byteLength).toBe(RELAYED_WEB_BYTES);
  });

  it("quantizes the drone to a centimeter in height and a hundredth of a degree in heading, and clamps what does not fit", () => {
    const at = (d: Partial<NonNullable<NetPose["drone"]>>) => decodePose(encodePose({ ...pose, drone: { x: 1, y: 10, z: 2, yaw: 0, ...d } }))!.drone!;
    expect(Math.abs(at({ y: 57.256 }).y - 57.256)).toBeLessThanOrEqual(DRONE_Y_STEP / 2 + 1e-9);
    expect(at({ y: -1000 }).y).toBeCloseTo(DRONE_Y_MIN);
    expect(at({ y: 1e6 }).y).toBeCloseTo(DRONE_Y_MIN + 0xffff * DRONE_Y_STEP);
    const turn = Math.PI * 2 / 65536;
    for (const yaw of [0, 0.3, Math.PI, 4.7, -1, 7, -7]) {
      const d = at({ yaw }).yaw, diff = Math.abs(Math.atan2(Math.sin(d - yaw), Math.cos(d - yaw)));
      expect(diff).toBeLessThanOrEqual(turn / 2 + 1e-9);
      expect(d).toBeGreaterThanOrEqual(0);
      expect(d).toBeLessThan(Math.PI * 2);
    }
    expect(at({ x: 1e5, z: -1e5 })).toMatchObject({ x: 1e5, z: -1e5 }); // positions keep float precision
  });

  it("leaves the drone out for normal players, and never lets it clash with a web or a flip", () => {
    expect(decodePose(encodePose(pose))!.drone).toBeUndefined();
    expect("drone" in decodePose(encodePose(pose))!).toBe(false);
    expect(encodePose(pose).byteLength).toBe(POSE_BYTES);
    const drone = { x: 1, y: 2, z: 3, yaw: 0 };
    const web = { mode: 1 as const, hand: 1 as const, tilt: 1 as const, ax: 4, ay: 5, az: 6 };
    expect(decodePose(encodePose({ ...pose, web, drone }))).toMatchObject({ web });
    expect(decodePose(encodePose({ ...pose, web, drone }))!.drone).toBeUndefined();
    expect(decodePose(encodePose({ ...pose, roll: 2, drone }))).toMatchObject({ roll: 2 });
    expect(decodePose(encodePose({ ...pose, roll: 2, drone }))!.drone).toBeUndefined();
    expect(decodePose(encodePose({ ...pose, web: { ...web, mode: 3 } }))!.drone).toBeUndefined();
    expect(decodePose(encodePose({ ...pose, drone: { ...drone, y: NaN } }))!.drone).toBeUndefined(); // unusable: the pose still goes out as a plain one
    expect(encodePose({ ...pose, drone: { ...drone, x: Infinity } }).byteLength).toBe(POSE_BYTES);
  });

  it("drops a drone with a garbage position and keeps the pose", () => {
    const buf = encodePose({ ...pose, drone: { x: 1, y: 2, z: 3, yaw: 0 } });
    new DataView(buf).setFloat32(21, NaN);
    const p = decodePose(buf)!;
    expect(p.drone).toBeUndefined();
    expect(p.x).toBe(pose.x);
  });

  it("keeps a drone beside seat and emote bytes, and the legacy strip leaves the base pose intact", () => {
    const flying = { ...pose, ride: 0 as const, glide: false, emote: "wave" as const, drone: { x: 5, y: 6, z: 7, yaw: 1 } };
    const out = relayPose(encodePose(flying), 3)!;
    expect(out.byteLength).toBe(RELAYED_WEB_BYTES + 2);
    expect(decodeRelayed(out)!.pose).toMatchObject({ emote: "wave", drone: { x: 5, y: 6, z: 7 } });
    const legacy = legacyRelayedPose(out);
    expect(legacy.byteLength).toBe(RELAYED_WEB_BYTES);
    expect(decodeRelayed(legacy)!.pose.drone).toMatchObject({ x: 5, z: 7 });
  });

  it("relays with the sender's id and rejects anything the wrong size or kind", () => {
    const out = relayPose(encodePose(pose), 7)!;
    expect(out.byteLength).toBe(RELAYED_BYTES);
    expect(decodeRelayed(out)).toEqual({ id: 7, pose });
    expect(relayPose(new ArrayBuffer(5), 1)).toBeNull();
    const wrongKind = new Uint8Array(encodePose(pose)); wrongKind[0] = 9;
    expect(relayPose(wrongKind.buffer, 1)).toBeNull();
    expect(decodeRelayed(new ArrayBuffer(3))).toBeNull();
  });

  it("relays a furniture sitting pose at its seat height", () => {
    const sitting = { ...pose, seatHeight: 0.48 };
    expect(decodeRelayed(relayPose(encodePose(sitting), 7)!)).toEqual({ id: 7, pose: sitting });
  });

  it("relays emotes with or without a seat and ignores unknown emote codes", () => {
    const emoting = { ...pose, emote: "wave" as const };
    const sitting = { ...emoting, seatHeight: 0.47 };
    expect(decodeRelayed(relayPose(encodePose(emoting), 7)!)).toEqual({ id: 7, pose: emoting });
    expect(decodeRelayed(relayPose(encodePose(sitting), 7)!)).toEqual({ id: 7, pose: sitting });
    const invalid = new Uint8Array(encodePose(sitting));
    invalid[invalid.length - 1] = 255;
    expect(decodePose(invalid.buffer)).toEqual({ ...pose, seatHeight: sitting.seatHeight });
  });

  it("relays the mounted attack and side only on two-wheeler poses", () => {
    const attacking = { ...pose, mountedStrike: "kickLeft" as const };
    expect(decodeRelayed(relayPose(encodePose(attacking), 7)!)).toEqual({ id: 7, pose: attacking });
    expect(decodePose(encodePose({ ...attacking, ride: 3 }))?.mountedStrike).toBeUndefined();
  });

  it("accepts a snowball direction and strips client-provided sender IDs", () => {
    const shot = { t: "snow", origin: { x: 1, y: 2, z: 3 }, direction: { x: 0, y: 0, z: 1 } };
    expect(parseSnowThrow(JSON.stringify({ ...shot, id: 999 }))).toEqual(shot);
    expect(parseServerMsg(JSON.stringify({ ...shot, id: 2 }))).toEqual({ ...shot, id: 2 });
    expect(parseSnowThrow(JSON.stringify({ ...shot, direction: { x: 0, y: 0, z: 10 } }))).toBeNull();
  });

  it("rejects a pose with a non-finite position", () => {
    expect(decodePose(encodePose({ ...pose, x: NaN }))).toBeNull();
  });

  it("relays a look with extra keys, so newer clients can add appearance choices", () => {
    const look = { hair: 2, faceShape: 1 };
    expect(cleanLook(look)).toBe(look);
    expect(cleanLook({ pad: "x".repeat(LOOK_MAX_CHARS) })).toBeNull();
  });

  it("cleans names and looks before they are relayed", () => {
    expect(cleanName("  <b>Vince</b>  ")).toBe("bVinceb");
    expect(cleanName("x".repeat(100))).toHaveLength(NAME_MAX);
    expect(cleanName(42)).toBe("Student");
    expect(tidyName("  <>  ")).toBe(""); // nothing usable: the join form keeps its button off
    expect(tidyName("  Ann Lee ")).toBe("Ann Lee");
    expect(cleanLook({ hair: 3 })).toEqual({ hair: 3 });
    expect(cleanLook([1])).toBeNull();
    expect(cleanLook({ big: "x".repeat(LOOK_MAX_CHARS) })).toBeNull();
  });

  it("parses messages and ignores junk", () => {
    expect(parseHi(JSON.stringify({ t: "hi", name: "Ann", look: { a: 1 } }))).toEqual({ t: "hi", name: "Ann", look: { a: 1 } });
    expect(parseHi("not json")).toBeNull();
    expect(parseHi(JSON.stringify({ t: "other" }))).toBeNull();
    expect(parseServerMsg(JSON.stringify({ t: "hello", id: 3 }))).toEqual({ t: "hello", id: 3 });
    expect(parseServerMsg(JSON.stringify({ t: "leave", id: 3 }))).toEqual({ t: "leave", id: 3 });
    expect(parseServerMsg(JSON.stringify({ t: "join", id: 4, name: "Bo", look: null }))).toEqual({ t: "join", id: 4, name: "Bo", look: null });
    expect(parseServerMsg(JSON.stringify({ t: "hello" }))).toBeNull();
  });
});

describe("interpolation", () => {
  const withDrone = (t: number, x: number, d?: { x: number; y: number; z: number; yaw: number }) => snap(t, 0, d ? { drone: { ...d, x } } : {});

  it("flies a remote drone smoothly between snapshots and turns it the short way", () => {
    const d = { x: 0, y: 10, z: 0, yaw: 6.2 };
    const buf = [withDrone(0, 0, d), snap(100, 0, { drone: { x: 8, y: 20, z: 4, yaw: 0.1 } })];
    const s = sample(buf, 50)!.drone!;
    expect(s).toMatchObject({ x: 4, y: 15, z: 2 });
    expect(Math.abs(lerpYaw(6.2, 0.1, 0.5) - s.yaw)).toBeLessThan(1e-9);
    expect(Math.abs(Math.atan2(Math.sin(s.yaw), Math.cos(s.yaw)))).toBeLessThan(0.2); // near zero, not the long way round
  });

  it("shows the drone from its first snapshot to its last and no longer", () => {
    const d = { x: 0, y: 10, z: 0, yaw: 0 };
    const up = [snap(0, 0), withDrone(100, 0, d)], down = [withDrone(0, 0, d), snap(100, 0)];
    expect(sample(up, 50)!.drone).toBeUndefined();
    expect(sample(up, 100)!.drone).toEqual(d);
    expect(sample(down, 50)!.drone).toEqual(d);
    expect(sample(down, 100)!.drone).toBeUndefined();
  });

  it("does not drag a drone across a teleport", () => {
    const buf = [withDrone(0, 0, { x: 0, y: 10, z: 0, yaw: 0 }), withDrone(100, 500, { x: 0, y: 10, z: 0, yaw: 0 })];
    expect(sample(buf, 50)!.drone!.x).toBe(0);
    expect(sample(buf, 100)!.drone!.x).toBe(500);
  });

  it("blends between the two snapshots around the time", () => {
    const buf = [snap(0, 0), snap(100, 10)];
    expect(sample(buf, 50)!.x).toBeCloseTo(5);
    expect(sample(buf, 25)!.x).toBeCloseTo(2.5);
  });

  it("holds the ends instead of guessing", () => {
    const buf = [snap(100, 4), snap(200, 8)];
    expect(sample(buf, 0)!.x).toBe(4);
    expect(sample(buf, 999)!.x).toBe(8);
    expect(sample([], 5)).toBeNull();
  });

  it("does not slide across a teleport", () => {
    const buf = [snap(0, 0), snap(100, 500)];
    expect(sample(buf, 50)!.x).toBe(0);
    expect(sample(buf, 100)!.x).toBe(500);
  });

  it("turns the short way round", () => {
    expect(lerpYaw(3, -3, 0.5)).toBeCloseTo(Math.PI, 5);
    expect(Math.abs(lerpYaw(0.1, 6.2, 0.5))).toBeLessThan(0.1);
  });

  it("keeps only the newest snapshots", () => {
    const buf: Snap[] = [];
    for (let i = 0; i < 40; i++) push(buf, snap(i, i), 10);
    expect(buf).toHaveLength(10);
    expect(buf[0]!.t).toBe(30);
  });
});

describe("web in a pose", () => {
  const web = { mode: 1 as const, hand: 1 as const, tilt: -1 as const, ax: 12.5, ay: 30.25, az: -8 };
  it("round trips, and costs bytes only while webbing", () => {
    expect(encodePose({ ...pose }).byteLength).toBe(20);
    const buf = encodePose({ ...pose, web });
    expect(buf.byteLength).toBe(WEB_BYTES);
    expect(decodePose(buf)?.web).toEqual(web);
    expect(decodePose(encodePose({ ...pose }))?.web).toBeUndefined();
  });
  it("is relayed with the sender's id", () => {
    const out = relayPose(encodePose({ ...pose, web }), 7)!;
    expect(out.byteLength).toBe(RELAYED_WEB_BYTES);
    const m = decodeRelayed(out)!;
    expect(m.id).toBe(7); expect(m.pose.web).toEqual(web); expect(m.pose.x).toBe(pose.x);
  });
  it("carries the zip fling, its flip, and a flip in progress with or without a web", () => {
    for (const zip of ["fling", "flip"] as const) expect(decodePose(encodePose({ ...pose, web: { ...web, mode: 3, zip } }))?.web).toEqual({ ...web, mode: 3, zip });
    for (const roll of [0, 1, 2, 3] as const) {
      const alone = decodePose(encodePose({ ...pose, roll }))!;
      expect(alone.roll).toBe(roll); expect(alone.web).toBeUndefined();
      const both = decodePose(encodePose({ ...pose, roll, web: { ...web, mode: 3, zip: "flip" } }))!;
      expect(both.roll).toBe(roll); expect(both.web?.mode).toBe(3);
    }
    expect(decodePose(encodePose({ ...pose, web }))?.roll).toBeUndefined();
  });
  it("drops a web with a nonsense anchor, keeping the pose", () => {
    const b = new DataView(encodePose({ ...pose, web })); b.setFloat32(25, NaN);
    const p = decodePose(b.buffer);
    expect(p).not.toBeNull(); expect(p?.web).toBeUndefined();
  });
});

it("relays all Broadway seat IDs without growing the seated pose or changing ordinary chairs", () => {
  const chair = { ...pose, ride: 0 as const, seatHeight: 0.51 };
  for (let i = 0; i < 12; i++) {
    const packet = encodePose({ ...chair, tourSeat: i });
    expect(packet.byteLength).toBe(encodePose(chair).byteLength);
    expect(decodeRelayed(relayPose(packet, 2)!)?.pose.tourSeat).toBe(i);
  }
  expect(decodePose(encodePose(chair))?.tourSeat).toBeUndefined();
  expect(decodePose(encodePose({ ...chair, tourSeat: 12 }))?.tourSeat).toBeUndefined();
});
