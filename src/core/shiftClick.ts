// Right Shift acts as the left mouse button, for trackpads that cannot click. So does J, but only inside the game (mouse locked), where it never types.

/** Presses whatever is under the cursor (or the locked canvas) with synthetic mouse events. */
const GAME_KEY = "KeyJ";
export function installShiftClick(): void {
  let x = 0, y = 0, by = "";
  let target: Element | null = null;
  const fire = (el: Element, type: string, buttons: number): void => {
    const init = { bubbles: true, cancelable: true, view: window, clientX: x, clientY: y, button: 0, buttons };
    // pointerId 1 is the real mouse, so handlers can still call setPointerCapture
    el.dispatchEvent(type.startsWith("pointer") ? new PointerEvent(type, { ...init, pointerId: 1, pointerType: "mouse", isPrimary: true }) : new MouseEvent(type, init));
  };
  const release = (click: boolean): void => {
    const el = target;
    if (!el) return;
    target = null;
    fire(el, "pointerup", 0); fire(el, "mouseup", 0);
    if (click) fire(el, "click", 0);
  };
  window.addEventListener("mousemove", (e) => { x = e.clientX; y = e.clientY; }, true);
  window.addEventListener("keydown", (e) => {
    if ((e.code !== "ShiftRight" && e.code !== GAME_KEY) || e.repeat || target) return;
    if (e.code === GAME_KEY && (!document.pointerLockElement || e.ctrlKey || e.metaKey || e.altKey)) return;
    if (e.target instanceof HTMLTextAreaElement || (e.target instanceof HTMLInputElement && e.target.type === "text")) return; // typing a capital
    target = document.pointerLockElement ?? document.elementFromPoint(x, y);
    if (!target) return;
    by = e.code;
    if (target instanceof HTMLInputElement) target.focus();
    fire(target, "pointerdown", 1); fire(target, "mousedown", 1);
  }, true);
  window.addEventListener("keyup", (e) => { if (e.code === by) release(true); }, true);
  window.addEventListener("blur", () => release(false));
}
