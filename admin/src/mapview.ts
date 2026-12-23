export type View = { x: number; y: number; w: number; h: number };
export const HOME: View = { x: -1750, y: -1210, w: 3050, h: 2750 };
export const MAX_ZOOM = 12;

// The view can't leave the home rectangle, so the campus is never lost off screen.
export function pan(v: View, dx: number, dy: number): View {
  const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
  return {
    ...v,
    x: clamp(v.x + dx, HOME.x, HOME.x + HOME.w - v.w),
    y: clamp(v.y + dy, HOME.y, HOME.y + HOME.h - v.h),
  };
}

// factor above 1 zooms in; (cx, cy) is the map point that stays put.
export function zoom(v: View, factor: number, cx = v.x + v.w / 2, cy = v.y + v.h / 2): View {
  const w = Math.min(HOME.w, Math.max(HOME.w / MAX_ZOOM, v.w / factor));
  const k = w / v.w;
  return pan({ x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k, w, h: v.h * k }, 0, 0);
}

// Golden angle spacing keeps consecutive player slots far apart in hue.
export function playerColor(room: string, id: number) {
  const offset = [...room].reduce((n, c) => n + c.charCodeAt(0) * 31, 0);
  return `hsl(${Math.round(offset + id * 137.508) % 360} 85% 62%)`;
}
