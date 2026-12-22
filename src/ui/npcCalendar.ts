// The planner's day calendar: classes as blocks you drag to move, pull the top or bottom edge to resize, or drag across empty time to add one.
import { CONFIG } from "../core/config";
import { el } from "./dom";
import { columns, gridHours, moveBlock, newBlock, resizeBlock, shortTime, type DraftClass } from "./planMath";

const K = CONFIG.myNpc.calendar;

export interface CalendarHost {
  /** The classes on the day being shown. */
  classes(): DraftClass[];
  selected(): number | null;
  select(id: number | null): void;
  /** A drag moved or resized a class. Called as the pointer moves; `done` is true on release. */
  change(id: number, range: { start: number; end: number }, done: boolean): void;
  create(range: { start: number; end: number }): void;
}

export function buildCalendar(host: CalendarHost): { root: HTMLElement; refresh(toFirst?: boolean): void } {
  const root = el("div", "u-cal");
  const body = el("div", "u-cal-body", "", root);
  const blocks = new Map<number, HTMLElement>();
  let lo = 7, hi = 21, scrolled = false, ghost: HTMLElement | null = null;

  const minToPx = (m: number): number => ((m - lo * 60) / 60) * K.hourPx;
  const pxToMin = (y: number): number => lo * 60 + (y / K.hourPx) * 60;
  const yIn = (e: PointerEvent): number => e.clientY - body.getBoundingClientRect().top;

  const drawGrid = (): void => {
    body.querySelectorAll(".u-cal-hour").forEach((n) => n.remove());
    body.style.height = `${(hi - lo) * K.hourPx}px`;
    for (let h = lo; h <= hi; h++) {
      const line = el("div", "u-cal-hour", "", body);
      line.style.top = `${(h - lo) * K.hourPx}px`;
      el("span", "", `${h % 12 || 12}${h < 12 || h === 24 ? "a" : "p"}`, line);
    }
  };

  const place = (div: HTMLElement, c: DraftClass, pos: { col: number; cols: number }): void => {
    div.style.top = `${minToPx(c.start)}px`;
    div.style.height = `${Math.max(14, minToPx(c.end) - minToPx(c.start))}px`;
    div.style.left = `calc(34px + (100% - 38px) * ${pos.col / pos.cols})`;
    div.style.width = `calc((100% - 38px) / ${pos.cols} - 2px)`;
    div.style.setProperty("--hue", String((c.id * 67) % 360));
    div.classList.toggle("sel", host.selected() === c.id);
    div.classList.toggle("bad", !c.building);
    const [name, when, where] = div.querySelectorAll<HTMLElement>(".u-cal-name, .u-cal-when, .u-cal-where");
    name!.textContent = c.course || "Class"; when!.textContent = `${shortTime(c.start)} to ${shortTime(c.end)}`; where!.textContent = c.building ?? "Pick a building";
  };

  /** Dragging a block's body moves it; its top and bottom edges resize it. The block stays in the page, so the pointer stays captured. */
  const makeBlock = (id: number): HTMLElement => {
    const div = el("div", "u-cal-block", "", body);
    el("div", "u-cal-handle top", "", div); el("div", "u-cal-name", "", div); el("div", "u-cal-when", "", div); el("div", "u-cal-where", "", div); el("div", "u-cal-handle bottom", "", div);
    div.onpointerdown = (e) => {
      const c = host.classes().find((x) => x.id === id);
      if (!c || e.button !== 0) return;
      if (e.pointerType !== "mouse" && host.selected() !== id) { e.stopPropagation(); return; } // a finger scrolls the day here; a tap selects (onclick), and the selected block drags
      e.stopPropagation(); e.preventDefault();
      host.select(id);
      const mode = (e.target as HTMLElement).classList.contains("top") ? "start" : (e.target as HTMLElement).classList.contains("bottom") ? "end" : "move";
      const y0 = yIn(e), orig = { start: c.start, end: c.end };
      let moved = false;
      div.setPointerCapture(e.pointerId);
      div.onpointermove = (m) => {
        const dy = yIn(m) - y0;
        if (!moved && Math.abs(dy) < 3) return;
        moved = true;
        const d = (dy / K.hourPx) * 60;
        host.change(id, mode === "move" ? moveBlock(orig, d) : resizeBlock(orig, mode, (mode === "start" ? orig.start : orig.end) + d), false);
      };
      div.onpointerup = div.onpointercancel = () => { div.onpointermove = div.onpointerup = div.onpointercancel = null; const now = host.classes().find((x) => x.id === id); if (moved && now) host.change(id, { start: now.start, end: now.end }, true); };
    };
    div.onclick = () => { if (host.selected() !== id) host.select(id); };
    blocks.set(id, div);
    return div;
  };

  // Drag across empty time to add a class. A plain click selects nothing.
  body.onpointerdown = (e) => {
    if (e.button !== 0 || e.target !== body && !(e.target as HTMLElement).classList.contains("u-cal-hour")) return;
    const a = pxToMin(yIn(e));
    if (e.pointerType !== "mouse") { // a finger scrolls (the browser then cancels the pointer), so only a tap adds a class
      body.onpointerup = () => { body.onpointerup = body.onpointercancel = null; host.create(newBlock(a, a, lo * 60, hi * 60)); };
      body.onpointercancel = () => { body.onpointerup = body.onpointercancel = null; };
      return;
    }
    host.select(null);
    ghost = el("div", "u-cal-ghost", "", body);
    body.setPointerCapture(e.pointerId);
    const show = (b: number): void => { const r = newBlock(a, b, lo * 60, hi * 60); ghost!.style.top = `${minToPx(r.start)}px`; ghost!.style.height = `${minToPx(r.end) - minToPx(r.start)}px`; };
    show(a);
    body.onpointermove = (m) => show(pxToMin(yIn(m)));
    body.onpointerup = (u) => {
      body.onpointermove = body.onpointerup = body.onpointercancel = null;
      const r = newBlock(a, pxToMin(yIn(u)), lo * 60, hi * 60);
      ghost?.remove(); ghost = null;
      host.create(r);
    };
    body.onpointercancel = () => { body.onpointermove = body.onpointerup = body.onpointercancel = null; ghost?.remove(); ghost = null; };
  };

  /** `toFirst` scrolls to the first class again, for a new day. */
  const refresh = (toFirst = false): void => {
    if (toFirst) scrolled = false;
    const cs = host.classes(), [l, h] = gridHours(cs);
    if (l !== lo || h !== hi) { lo = l; hi = h; drawGrid(); }
    const cols = columns(cs), keep = new Set(cs.map((c) => c.id));
    for (const [id, div] of blocks) if (!keep.has(id)) { div.remove(); blocks.delete(id); }
    for (const c of cs) place(blocks.get(c.id) ?? makeBlock(c.id), c, cols.get(c.id) ?? { col: 0, cols: 1 });
    if (!scrolled && cs.length) { scrolled = true; requestAnimationFrame(() => { root.scrollTop = Math.max(0, minToPx(Math.min(...cs.map((c) => c.start))) - 12); }); } // next frame: the first call comes before the planner is on the page
  };
  drawGrid();
  return { root, refresh };
}
