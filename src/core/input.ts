import { safeRequestPointerLock } from "../ui/touch";
import { installShiftClick } from "./shiftClick";

const LABELS: Record<string, string> = {
  ShiftLeft: "L Shift", ShiftRight: "R Shift", ControlLeft: "L Ctrl", ControlRight: "R Ctrl", AltLeft: "L Alt", AltRight: "R Alt",
  Mouse0: "Left click", Mouse2: "Right click", Space: "Space", ArrowUp: "Up", ArrowDown: "Down", ArrowLeft: "Left", ArrowRight: "Right",
};

/** Human label for a key code, e.g. KeyR gives R. Unknown codes return themselves. */
export function keyLabel(code: string): string {
  return LABELS[code] ?? code.match(/^Key(.)$/)?.[1] ?? code.match(/^Digit(\d)$/)?.[1] ?? code.replace(/^Numpad(\d)$/, "Num $1");
}

const ARROWS: Record<string, string> = { KeyW: "ArrowUp", KeyS: "ArrowDown", KeyA: "ArrowLeft", KeyD: "ArrowRight" };

// Keyboard state (by physical key code) and accumulated mouse look. Mouse only counts while pointer-locked.
export class Input {
  private enabled = true;
  private down = new Set<string>();
  private taps = new Set<string>();
  private spaceTap: number | undefined;
  private spaceInterval = Infinity;
  private wheelY = 0;
  private dx = 0;
  private dy = 0;

  constructor(canvas: HTMLCanvasElement) {
    installShiftClick();
    window.addEventListener("keydown", (e) => {
      if (!this.enabled || e.repeat || this.down.has(e.code)) return;
      if (e.code === "Backspace" && e.target instanceof HTMLInputElement) return; // erasing a typed name must not queue a flight toggle
      if (e.code === "KeyO") {
        const target = e.target as HTMLElement | null;
        if (e.ctrlKey || e.metaKey || e.altKey || target?.isContentEditable || target?.matches?.("input, textarea, select")) return;
      }
      this.down.add(e.code);
      this.taps.add(e.code);
      if (e.code === "Space") {
        this.spaceInterval = e.timeStamp - (this.spaceTap ?? -Infinity);
        this.spaceTap = e.timeStamp;
      }
    });
    window.addEventListener("mousedown", (e) => { if (this.enabled && (e.button === 0 || e.button === 2) && document.pointerLockElement === canvas) {
      const code = `Mouse${e.button}`; this.taps.add(code); this.down.add(code);
    } });
    window.addEventListener("mouseup", (e) => { this.down.delete(`Mouse${e.button}`); });
    window.addEventListener("keyup", (e) => this.down.delete(e.code));
    window.addEventListener("blur", () => this.reset());
    canvas.addEventListener("contextmenu", (e) => { if (document.pointerLockElement === canvas) e.preventDefault(); });
    canvas.addEventListener("click", () => { if (this.enabled && document.pointerLockElement !== canvas) safeRequestPointerLock(canvas); });
    window.addEventListener("wheel", (e) => { if (this.enabled && document.pointerLockElement === canvas) this.wheelY += e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1); }, { capture: true, passive: true }); // lines and pages from a notched wheel count as pixels
    window.addEventListener("mousemove", (e) => {
      if (this.enabled && document.pointerLockElement === canvas) { this.dx += e.movementX; this.dy += e.movementY; }
    });
  }

  get active(): boolean { return this.enabled; }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) this.reset();
  }

  private reset(): void {
    this.down.clear();
    this.taps.clear();
    this.spaceTap = undefined;
    this.spaceInterval = Infinity;
    this.dx = this.dy = this.wheelY = 0;
  }

  /** Drops pending taps so a press consumed elsewhere cannot fire twice. */
  clearTaps(): void { this.taps.clear(); }

  /** Trigger a virtual mouse button from touch controls without requiring pointer lock. */
  setButton(code: "Mouse0" | "Mouse2", down: boolean): void {
    if (!this.enabled) return;
    if (down) {
      if (!this.down.has(code)) this.taps.add(code);
      this.down.add(code);
    } else {
      this.down.delete(code);
    }
  }

  held(code: string): boolean { return this.down.has(code) || this.down.has(ARROWS[code] ?? ""); }

  /** True once per key press (not while held). Call at most once per code per frame. */
  pressed(code: string): boolean { return this.taps.delete(code); }

  /** One attack per tap, even if both bindings arrive together. Leave mouse holds independent for web swinging. */
  attackPressed(): boolean {
    const key = this.pressed("KeyO");
    return this.pressed("Mouse0") || key;
  }

  doubleSpace(maxMs: number): boolean {
    if (!this.taps.has("Space") || this.spaceInterval > maxMs) return false;
    this.spaceTap = undefined;
    this.spaceInterval = Infinity;
    return true;
  }

  /** Mouse wheel scroll (positive is toward you) since the last call. */
  scroll(): number { const w = this.wheelY; this.wheelY = 0; return w; }

  /** Finger drag from the touch look zone, counted like mouse movement (there is no pointer lock on phones). */
  addLook(dx: number, dy: number): void { if (this.enabled) { this.dx += dx; this.dy += dy; } }

  /** Mouse movement since the last call. */
  look(): { dx: number; dy: number } {
    const r = { dx: this.dx, dy: this.dy };
    this.dx = this.dy = 0;
    return r;
  }
}
