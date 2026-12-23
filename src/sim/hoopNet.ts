import { CONFIG } from "../core/config";
import type { V3 } from "../modes/snow";
import { FixedStep } from "../player/fixedStep";

// A hoop's net as a small cloth: knots joined by cords, hung from the ring, pushed aside by a ball. Pure. Points are in the hoop's own frame, origin mid ring, +y up.
const N = CONFIG.basketball.net, H = CONFIG.basketball.hoop, R = CONFIG.basketball.ball.r;

/** Knots at rest, three numbers each, row by row down from the ring. Odd rows sit half a step round, which makes the diamonds. */
export function netKnots(): Float32Array {
  const out = new Float32Array(N.cols * N.rows * 3);
  for (let row = 0, o = 0; row < N.rows; row++) for (let col = 0; col < N.cols; col++) {
    const k = row / (N.rows - 1), a = ((col + (row % 2) / 2) / N.cols) * Math.PI * 2, r = H.ringR + (N.bottomR - H.ringR) * Math.sqrt(k);
    out[o++] = Math.sin(a) * r; out[o++] = -N.drop * k; out[o++] = Math.cos(a) * r;
  }
  return out;
}

/** Pairs of knots with a cord between them. */
export function netCords(): number[] {
  const out: number[] = [];
  for (let row = 0; row + 1 < N.rows; row++) for (let col = 0; col < N.cols; col++) {
    const a = row * N.cols + col, side = row % 2 ? 1 : N.cols - 1; // the two knots below on either side
    out.push(a, (row + 1) * N.cols + col, a, (row + 1) * N.cols + (col + side) % N.cols);
  }
  return out;
}

export class HoopNet {
  readonly knots = netKnots();
  readonly cords = netCords();
  private readonly rest = netKnots();
  private readonly last = netKnots();
  private readonly lengths = this.cords.flatMap((a, i) => (i % 2 ? [] : [this.gap(a, this.cords[i + 1]!)]));
  private readonly clock = new FixedStep(N.hz, N.maxSteps);
  /** Still hanging as it was: nothing to redraw. */
  still = true;

  private gap(a: number, b: number): number {
    const k = this.knots;
    return Math.hypot(k[a * 3]! - k[b * 3]!, k[a * 3 + 1]! - k[b * 3 + 1]!, k[a * 3 + 2]! - k[b * 3 + 2]!);
  }

  /** ball: its middle in the hoop's frame, or null when it is nowhere near. */
  update(dt: number, ball: V3 | null): void {
    const near = !!ball && Math.hypot(ball.x, ball.z) < H.ringR + R * 2 && ball.y < R * 2 && ball.y > -N.drop - R * 2;
    if (this.still && !near) return;
    this.still = false;
    const steps = this.clock.advance(dt);
    for (let i = 0; i < steps; i++) this.step(this.clock.h, near ? ball : null);
    if (near) return;
    let moved = 0;
    for (let i = 0; i < this.knots.length; i++) moved = Math.max(moved, Math.abs(this.knots[i]! - this.rest[i]!), Math.abs(this.knots[i]! - this.last[i]!) * 8);
    if (moved < N.restM * 8) { this.knots.set(this.rest); this.last.set(this.rest); this.still = true; }
  }

  private step(h: number, ball: V3 | null): void {
    const k = this.knots, keep = Math.exp(-N.damp * h), pull = N.stiffen * h * h;
    for (let i = N.cols * 3; i < k.length; i++) { // the top row is tied to the ring
      const v = (k[i]! - this.last[i]!) * keep;
      this.last[i] = k[i]!;
      k[i] = k[i]! + v + (this.rest[i]! - k[i]!) * pull;
    }
    for (let pass = 0; pass < N.passes; pass++) {
      if (ball) for (let i = N.cols * 3; i < k.length; i += 3) {
        const x = k[i]! - ball.x, y = k[i + 1]! - ball.y, z = k[i + 2]! - ball.z, d = Math.hypot(x, y, z);
        if (d >= R || d < 1e-6) continue;
        const s = R / d;
        k[i] = ball.x + x * s; k[i + 1] = ball.y + y * s; k[i + 2] = ball.z + z * s;
      }
      for (let c = 0; c < this.cords.length; c += 2) {
        const a = this.cords[c]! * 3, b = this.cords[c + 1]! * 3, d = this.gap(a / 3, b / 3), over = d - this.lengths[c / 2]!;
        if (over <= 0 || d < 1e-6) continue; // cord only pulls
        const tied = a < N.cols * 3, s = over / d / (tied ? 1 : 2);
        for (let j = 0; j < 3; j++) { const e = (k[b + j]! - k[a + j]!) * s; if (!tied) k[a + j]! += e; k[b + j]! -= e; }
      }
    }
  }
}
