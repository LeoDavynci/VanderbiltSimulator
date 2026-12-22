// The relay's one message a second about the fake players: where each will be over the next second, and the punches they throw at real ones.
// Binary: BOTS, the relay's clock at the first pose (f64 ms), then per bot its id, how many poses, and the poses sampleMs apart; then the punches.
import { CONFIG } from "../core/config";
import type { BotPose } from "../npc/botBody";
import { EMOTES } from "../player/emotes";

export const BOTS = 2; // first byte, where a pose has POSE
const POSE_SIZE = 16, SWING_SIZE = 9, HEAD = 10, H = 100, YAW = 10_000, SPEED = 8, VY = 4;
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

export interface BotTrack { id: number; poses: BotPose[] }
/** at: ms after the first pose. to: the player it is meant for, who decides whether it landed. */
export interface BotSwing { from: number; to: number; at: number; yaw: number; move: number }
export interface BotNews { t: number; tracks: BotTrack[]; swings: BotSwing[] }

export function encodeBots({ t, tracks, swings }: BotNews): ArrayBuffer {
  const b = new DataView(new ArrayBuffer(HEAD + tracks.reduce((n, k) => n + 2 + k.poses.length * POSE_SIZE, 0) + swings.length * SWING_SIZE));
  b.setUint8(0, BOTS); b.setFloat64(1, t); b.setUint8(9, tracks.length);
  let o = HEAD;
  for (const { id, poses } of tracks) {
    b.setUint8(o, id); b.setUint8(o + 1, poses.length); o += 2;
    for (const p of poses) {
      b.setFloat32(o, p.x); b.setFloat32(o + 4, p.z);
      b.setUint16(o + 8, Math.round(clamp(p.h, 0, 600) * H));
      b.setInt16(o + 10, Math.round(Math.atan2(Math.sin(p.yaw), Math.cos(p.yaw)) * YAW));
      b.setUint8(o + 12, Math.round(clamp(p.speed, 0, 31.8) * SPEED)); b.setInt8(o + 13, Math.round(clamp(p.vy, -31, 31) * VY));
      b.setUint8(o + 14, +p.grounded | (+p.slide << 1) | (p.ride << 2) | (+p.down << 4) | (+p.punch << 5));
      b.setUint8(o + 15, p.emote ? EMOTES.indexOf(p.emote) + 1 : 0);
      o += POSE_SIZE;
    }
  }
  for (const s of swings) {
    b.setUint8(o, s.from); b.setUint8(o + 1, s.to); b.setUint16(o + 2, s.at); b.setFloat32(o + 4, s.yaw); b.setUint8(o + 8, s.move);
    o += SWING_SIZE;
  }
  return b.buffer;
}

export function decodeBots(buf: ArrayBuffer): BotNews | null {
  const b = new DataView(buf);
  if (b.byteLength < HEAD || b.getUint8(0) !== BOTS) return null;
  const news: BotNews = { t: b.getFloat64(1), tracks: [], swings: [] };
  let o = HEAD;
  for (let i = b.getUint8(9); i > 0; i--) {
    if (o + 2 > b.byteLength) return null;
    const track: BotTrack = { id: b.getUint8(o), poses: [] }, n = b.getUint8(o + 1);
    o += 2;
    if (o + n * POSE_SIZE > b.byteLength) return null;
    for (let k = 0; k < n; k++, o += POSE_SIZE) {
      const f = b.getUint8(o + 14), emote = EMOTES[b.getUint8(o + 15) - 1];
      track.poses.push({ x: b.getFloat32(o), z: b.getFloat32(o + 4), h: b.getUint16(o + 8) / H, yaw: b.getInt16(o + 10) / YAW, speed: b.getUint8(o + 12) / SPEED, vy: b.getInt8(o + 13) / VY,
        grounded: !!(f & 1), slide: !!(f & 2), ride: Math.min(2, (f >> 2) & 3) as BotPose["ride"], down: !!(f & 16), punch: !!(f & 32), ...(emote ? { emote } : {}) });
    }
    news.tracks.push(track);
  }
  for (; o + SWING_SIZE <= b.byteLength; o += SWING_SIZE) news.swings.push({ from: b.getUint8(o), to: b.getUint8(o + 1), at: b.getUint16(o + 2), yaw: b.getFloat32(o + 4), move: b.getUint8(o + 8) });
  return news;
}

/** How many ms the relay's clock is behind ours, judged by the message that got here fastest. It creeps up in case the clocks drift. */
export const clockGap = (gap: number, sentAt: number, now: number): number => Math.min(gap + CONFIG.net.botClockCreepMs, now - sentAt);
