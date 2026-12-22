export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K, cls = "", text = "", parent?: HTMLElement,
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text; // textContent only, never innerHTML
  parent?.appendChild(e);
  return e;
}

/** A top level overlay box: the one index.html already shows, moved on top, or a new one. */
export function uiBox(cls: string): HTMLElement {
  const box = uiRoot().querySelector<HTMLElement>(`:scope > .${cls}`) ?? el("div", cls);
  uiRoot().appendChild(box);
  return box;
}

// One overlay root shared by every UI system.
export function uiRoot(): HTMLElement {
  let root = document.getElementById("ui");
  if (!root) { root = el("div"); root.id = "ui"; document.body.appendChild(root); }
  return root;
}
