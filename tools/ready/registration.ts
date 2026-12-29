import { gridPoint, toGrid } from "../../shared/grid";
import { toUw, type PlanFrame, type PlanPoint } from "../../shared/interiorPlan";

export interface ReadyAnchor {
  px: PlanPoint;
  uw: PlanPoint;
}

export interface ReadyTransform {
  px: PlanPoint;
  uw: PlanPoint;
  a: number;
  b: number;
}

export function registeredUw({ px, uw, a, b }: ReadyTransform, point: PlanPoint): PlanPoint {
  const x = point[0] - px[0], y = point[1] - px[1];
  return [uw[0] + b * x - a * y, uw[1] + a * x + b * y];
}

export function registerReady(fit: ReadyAnchor[], check: ReadyAnchor[]) {
  if (!Array.isArray(fit) || !Array.isArray(check) || fit.length < 3 || !check.length) throw new Error("Provide three fit anchors and at least one held-out anchor");
  for (const key of ["px", "uw"] as const) {
    const points = [...fit, ...check].map((anchor) => anchor?.[key]);
    if (points.some((point) => !Array.isArray(point) || point.length !== 2 || !point.every(Number.isFinite))) {
      throw new Error(`Invalid ${key} coordinates`);
    }
    if (new Set(points.map((point) => point.join(","))).size !== points.length) {
      throw new Error(`Duplicate ${key} anchors`);
    }
  }
  const center = (key: "px" | "uw"): PlanPoint => [
    fit.reduce((sum, anchor) => sum + anchor[key][0], 0) / fit.length,
    fit.reduce((sum, anchor) => sum + anchor[key][1], 0) / fit.length,
  ];
  const px = center("px"), uw = center("uw");
  for (const [key, origin] of [["px", px], ["uw", uw]] as const) {
    let xx = 0, yy = 0, xy = 0;
    for (const anchor of fit) {
      const x = anchor[key][0] - origin[0], y = anchor[key][1] - origin[1];
      xx += x * x;
      yy += y * y;
      xy += x * y;
    }
    if (!(xx * yy - xy * xy > 0.0001 * (xx + yy) ** 2)) {
      throw new Error(`Fit anchors are collinear or poorly spread in ${key}`);
    }
  }
  let xu = 0, xw = 0, yu = 0, yw = 0, spread = 0;
  for (const anchor of fit) {
    const x = anchor.px[0] - px[0], y = anchor.px[1] - px[1];
    const u = anchor.uw[0] - uw[0], w = anchor.uw[1] - uw[1];
    xu += x * u;
    xw += x * w;
    yu += y * u;
    yw += y * w;
    spread += x * x + y * y;
  }
  if (!(xu * yw - xw * yu > 0)) throw new Error("Anchor correspondence is reflected or degenerate");
  const transform = { px, uw, a: (xw - yu) / spread, b: (xu + yw) / spread };
  const metersPerPixel = Math.hypot(transform.a, transform.b);
  if (!Number.isFinite(metersPerPixel) || metersPerPixel <= 0) throw new Error("Degenerate similarity scale");
  const residuals = (anchors: ReadyAnchor[]) => {
    const meters = anchors.map((anchor) => {
      const [u, w] = registeredUw(transform, anchor.px);
      return Math.hypot(u - anchor.uw[0], w - anchor.uw[1]);
    });
    return { meters, rms: Math.hypot(...meters) / Math.sqrt(meters.length), max: Math.max(...meters) };
  };
  return { transform, metersPerPixel, fit: residuals(fit), heldOut: residuals(check) };
}

export function readyPlanFrame(fit: ReadyAnchor[], check: ReadyAnchor[], maxErrorM: number, wallEndpoints: PlanPoint[] = []) {
  if (!Number.isFinite(maxErrorM) || maxErrorM <= 0) throw new Error("Provide a positive --max-error-m");
  const { transform, metersPerPixel } = registerReady(fit, check);
  const { px, uw, a, b } = transform;
  const top = Math.abs(a) >= Math.abs(b) ? (a >= 0 ? "+u" : "-u") : (b >= 0 ? "-w" : "+w");
  const frame: PlanFrame = { px, uw, pxPerM: 1 / metersPerPixel, top };
  const max = Math.max(...[...fit, ...check].map((anchor) => {
    const [u, w] = toUw(frame, anchor.px);
    return Math.hypot(u - anchor.uw[0], w - anchor.uw[1]);
  }));
  const maxWallDriftM = wallEndpoints.reduce((worst, point) => {
    const [u, w] = toUw(frame, point);
    const [fitU, fitW] = registeredUw(transform, point);
    return Math.max(worst, Math.hypot(u - fitU, w - fitW));
  }, 0);
  if (!(Math.max(max, maxWallDriftM) <= maxErrorM)) {
    throw new Error(`Grid-aligned frame exceeds ${maxErrorM} m (max anchor error ${max.toFixed(3)} m, max wall drift ${maxWallDriftM.toFixed(3)} m)`);
  }
  return { frame, maxAnchorErrorM: max, maxWallDriftM };
}

export function readyInteriorGrid(transform: ReadyTransform, exteriorGrid: number, targetGrid?: number) {
  if (!Number.isFinite(exteriorGrid) || (targetGrid !== undefined && !Number.isFinite(targetGrid))) {
    throw new Error("Exterior and target grids must be finite bearings in degrees");
  }
  const bearing = Math.atan2(-transform.b, transform.a) * 180 / Math.PI;
  const grid = targetGrid ?? exteriorGrid + bearing - Math.round(bearing / 90) * 90;
  const reproject = ({ px, uw }: ReadyAnchor): ReadyAnchor => ({
    px, uw: toGrid(grid, ...gridPoint(exteriorGrid, ...uw)),
  });
  return { grid, reproject };
}
