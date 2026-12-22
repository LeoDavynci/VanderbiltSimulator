// The My NPC screen: drop in a schedule PDF, then see each day's route on the campus map and fix any class the reader got wrong
// (names, days, times by dragging, buildings by clicking the map). Changes save to the account as you go.
import { CONFIG } from "../core/config";
import type { Account } from "../core/account";
import { pdfText } from "../core/pdfText";
import { parseSchedule } from "../../shared/scheduleImport";
import { strokeRoute } from "./routeDraw";
import { el } from "./dom";
import { isTouchDevice } from "./touch";
import stepMenu from "./assets/yes-step-1.png";
import stepTab from "./assets/yes-step-2.png";
import type { MapPlan } from "./worldMap";
import { buildCalendar } from "./npcCalendar";
import { placeWeight } from "../props/campusPlaces";
import { fromInput, fromParsed, fromSlots, MIN_LEN, onDay, shortTime, stops, TABS, toggleDay, toInput, toSlots, type DraftClass } from "./planMath";

const K = CONFIG.mySchedule, U = CONFIG.ui;
type Pt = readonly [number, number];

export interface PlannerHost {
  account: Account;
  /** OSM names of the buildings a class can be in. */
  names: readonly string[];
  /** The campus map for the day's route, or null while the world is still loading. */
  makeMap(plan: MapPlan): HTMLElement | null;
  stand(building: string): { x: number; z: number } | null;
  route(a: string, b: string): readonly Pt[] | null;
  /** Today's weekday in Nashville, 0 is Sunday. */
  today(): number;
  back(): void;
}

export function buildPlanner(host: PlannerHost): HTMLElement {
  const account = host.account, root = el("div", "u-plan"), touchscreen = isTouchDevice(), click = touchscreen ? "Tap" : "Click";
  let drafts: DraftClass[] = fromSlots(account.npc?.slots ?? [], 1), nextId = drafts.length + 1;
  let day = "M", selected: number | null = null, picking = false, pickHome = false, rev = 0;
  let home: string | null = account.npc?.home ?? null;
  const residences = host.names.filter((n) => placeWeight("home", n) > 0);
  let save: "saved" | "unsaved" | "saving" | string = "saved", saveTimer: ReturnType<typeof setTimeout> | undefined, saveAgain = false;
  let map: HTMLElement | null = null;
  const todayLetter = TABS[host.today()]![0];
  const dayOf = (list: readonly DraftClass[]): string => (list.some((c) => c.days.includes(todayLetter)) ? todayLetter : TABS.find(([l]) => list.some((c) => c.days.includes(l)))?.[0] ?? todayLetter);
  day = dayOf(drafts);

  // Browsers open a PDF dropped anywhere outside the drop zone, which would throw the planner away.
  root.ondragover = (e) => e.preventDefault();
  root.ondrop = (e) => e.preventDefault();
  root.onkeydown = root.onkeyup = (e) => { if (e.code !== "Escape") e.stopPropagation(); }; // typing M must not open the map

  // ---- saving: every edit schedules a save of the classes that have a building; leaving waits for it
  const touch = (): void => { rev++; save = "unsaved"; clearTimeout(saveTimer); saveTimer = setTimeout(() => void flush(), K.autosaveMs); showStatus(); };
  const flush = async (): Promise<void> => {
    clearTimeout(saveTimer);
    if (save === "saving") { saveAgain = true; return; }
    if (save !== "unsaved") return;
    save = "saving"; showStatus();
    const sent = rev, result = await account.saveSchedule(toSlots(drafts));
    save = result.ok ? "saved" : result.message;
    if (!root.isConnected) return;
    if (rev !== sent || saveAgain) { saveAgain = false; if (result.ok) { save = "unsaved"; void flush(); return; } }
    showStatus();
  };
  let statusEl: HTMLElement | null = null, syncToggle = (): void => {};
  const showStatus = (): void => {
    if (!statusEl) return;
    const open = drafts.filter((c) => !c.building).length;
    statusEl.textContent = save === "saved" ? "Saved" : save === "unsaved" ? "Unsaved changes" : save === "saving" ? "Saving..." : save;
    statusEl.classList.toggle("warn", save !== "saved" && save !== "unsaved" && save !== "saving");
    if (open) statusEl.textContent += ` · ${open} class${open === 1 ? " needs" : "es need"} a building`;
    syncToggle();
  };

  // ---- the first screens: choose a file, then wait while it is read
  const upload = (note = ""): void => {
    root.replaceChildren(); root.classList.remove("planning"); map = null; // a map that has left the page stops drawing, so each visit builds a new one
    const card = el("div", "u-panel u-plan-upload", "", root);
    el("div", "u-lbl u-head", "MY NPC", card);
    el("p", "u-sub", "Get your schedule from YES as a PDF, then add it here. Your NPC will walk to each class on your real schedule, dressed like your character.", card);
    const cols = el("div", "u-plan-cols", "", card), steps = el("ol", "u-plan-steps", "", cols), right = el("div", "u-plan-right", "", cols);
    const step = (words: (string | HTMLElement)[], pic?: { src: string; alt: string }): void => {
      const body = el("div", "", "", el("li", "", "", steps)), p = el("p", "", "", body);
      p.append(...words);
      if (pic) { const img = el("img", "u-plan-pic", "", body); img.src = pic.src; img.alt = pic.alt; img.loading = "lazy"; }
    };
    const key = (text: string): HTMLElement => el("kbd", "", text);
    step(["Sign in to YES, open Courses and Enrollment, then Student Registration."], { src: stepMenu, alt: "The YES Courses and Enrollment menu with Student Registration highlighted" });
    step(["Open the Schedule tab."], { src: stepTab, alt: "The YES top bar with the Schedule tab in gold" });
    if (touchscreen) step(["Share the page, tap Print, then save it as a PDF."]);
    else step(["Print the page with ", key("Ctrl P"), " (", key("\u2318 P"), " on a Mac), then choose Save as PDF."]);
    const zone = el("label", "u-drop", "", right), input = el("input", "", "", zone);
    input.type = "file"; input.accept = ".pdf,.txt,application/pdf,text/plain"; input.hidden = true;
    el("div", "u-drop-big", touchscreen ? "Choose your schedule PDF" : "Drop your schedule PDF here", zone); el("div", "u-sub", touchscreen ? "Tap to open your files" : "or click to choose a file", zone);
    const take = (file: File | undefined): void => { if (file) void read(file); };
    input.onchange = () => take(input.files?.[0]);
    zone.ondragenter = zone.ondragover = (e) => { e.preventDefault(); zone.classList.add("over"); };
    zone.ondragleave = () => zone.classList.remove("over");
    zone.ondrop = (e) => { e.preventDefault(); e.stopPropagation(); zone.classList.remove("over"); take(e.dataTransfer?.files[0]); };
    const paste = el("details", "u-plan-paste", "", right);
    el("summary", "u-sub", "Paste text instead", paste);
    const area = el("textarea", "u-name", "", paste);
    area.rows = 4; area.maxLength = K.maxPasteChars; area.placeholder = "Select the list view on YES, copy and paste here"; area.setAttribute("aria-label", "Schedule text");
    const go = el("button", "u-btn", "READ PASTED TEXT", paste);
    go.type = "button"; go.onclick = () => void read(new File([area.value], "paste.txt", { type: "text/plain" }));
    const msg = el("div", "u-plan-note", note, right);
    msg.setAttribute("role", "status");
    el("div", "u-sub", "The PDF is read on your device. Only your classes are saved.", right);
    if (drafts.length) el("div", "u-sub", `Importing replaces your ${drafts.length} saved class${drafts.length === 1 ? "" : "es"}.`, right);
    const foot = el("div", "u-foot", "", card);
    const back = el("button", "u-btn", drafts.length ? "KEEP MY CLASSES" : "BACK", foot); back.type = "button";
    back.onclick = () => (drafts.length ? plan() : host.back());
    const manual = el("button", "u-btn", "ADD CLASSES BY HAND", foot); manual.type = "button";
    manual.onclick = () => plan();
  };

  const loading = (text: string): void => {
    root.replaceChildren(); root.classList.remove("planning"); map = null;
    const card = el("div", "u-panel u-plan-loading", "", root);
    el("div", "u-spin", "", card).setAttribute("aria-hidden", "true");
    const t = el("div", "u-lbl", text, card);
    t.setAttribute("role", "status");
  };

  const read = async (file: File): Promise<void> => {
    const began = performance.now();
    loading("Reading your schedule...");
    try {
      const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
      if (!isPdf && file.size > K.maxFileBytes) throw new Error("That file is too big for a schedule.");
      const text = isPdf ? await pdfText(file) : await file.text();
      loading("Finding your classes...");
      const found = parseSchedule(text, host.names).slice(0, K.maxClasses);
      await new Promise((r) => setTimeout(r, Math.max(0, K.minLoadMs - (performance.now() - began)))); // long enough to read, not a flash
      if (!root.isConnected) return;
      if (!found.length) { upload("No classes found. Use the schedule's list view, with days and times like \"MW 09:05a - 11:35a\"."); return; }
      drafts = fromParsed(found, nextId); nextId += found.length;
      selected = null; picking = false; day = dayOf(drafts);
      touch();
      plan();
    } catch (e) {
      if (root.isConnected) upload(e instanceof Error && e.message.length < 80 ? e.message : "Could not read that file. Try another PDF, or paste the text.");
    }
  };

  // ---- the planner: map in the middle, tabs on top, the day's classes on the right
  const stand = (b: string): Pt | null => { const p = host.stand(b); return p ? [p.x, p.z] : null; };
  const mapPlan: MapPlan = {
    stamp: () => `${rev}|${day}|${selected}|${picking}|${pickHome}|${home}`,
    focus: () => {
      const target = (pickHome ? home : null) ?? drafts.find((c) => c.id === selected)?.building ?? stops(onDay(drafts, day))[0]?.building;
      const p = target ? stand(target) : null;
      return p && { key: `${day}|${selected}|${pickHome}|${target}`, x: p[0], z: p[1] };
    },
    pick: () => pickHome ? { label: "USE AS MY HOME", use: (name) => { pickHome = false; void setHome(name); } } : (picking && selected !== null ? { label: "USE THIS BUILDING", use: (name) => { const c = drafts.find((d) => d.id === selected); if (c) { c.building = name; picking = false; touch(); list(); calendar?.refresh(); } } } : null),
    draw: (g, at, scale) => {
      const classes = stops(onDay(drafts, day)), homeStop = { building: home ?? "", start: -1, end: -1, ids: [] as number[] };
      const day1 = home && classes.length ? [homeStop, ...classes, homeStop] : classes, spots = day1.map((s) => stand(s.building));
      const width = Math.min(U.route.fullMaxPx, Math.max(U.route.fullMinPx, U.route.fullWidthM * scale));
      for (let i = 1; i < day1.length; i++) {
        const a = spots[i - 1], b = spots[i];
        if (!a || !b || day1[i - 1]!.building === day1[i]!.building) continue;
        strokeRoute(g, host.route(day1[i - 1]!.building, day1[i]!.building) ?? [a, b], at, width, U.route.outlinePx, U.route.color, U.route.outline);
      }
      g.save(); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
      const seen = new Map<string, number>();
      let n = 0;
      day1.forEach((s, i) => {
        const p = spots[i], isHome = s === homeStop;
        if (!p) return;
        if (!isHome) n++;
        const k = seen.get(s.building) ?? 0; seen.set(s.building, k + 1);
        const [x0, y0] = at(p[0], p[1]), x = x0 + k * 22, y = y0 - 18, hot = s.ids.includes(selected ?? -1) || (isHome && pickHome);
        g.beginPath(); g.arc(x, y, hot ? 15 : 12, 0, Math.PI * 2); g.fillStyle = hot ? "#fff" : isHome ? "#7fd1ff" : U.route.color; g.fill(); g.lineWidth = 2.5; g.strokeStyle = "#111"; g.stroke();
        g.fillStyle = "#111"; g.font = "800 13px Barlow, system-ui, sans-serif"; g.fillText(isHome ? "H" : String(n), x, y + 1);
        g.font = "600 11px Barlow, system-ui, sans-serif"; g.lineWidth = 3.5; g.strokeStyle = "rgba(10,12,16,.9)";
        const t = isHome ? "Home" : `${shortTime(s.start)} - ${shortTime(s.end)}`;
        if (!isHome || k === 0) { g.strokeText(t, x, y + 24); g.fillStyle = "#fff"; g.fillText(t, x, y + 24); } // the second home marker (the walk back) needs no second label
      });
      g.restore();
    },
  };

  let calendar: ReturnType<typeof buildCalendar> | null = null, listEl: HTMLElement | null = null;
  const select = (id: number | null): void => {
    if (id !== selected) picking = false; // moving to another class ends picking a building for the last one
    selected = id; pickHome = false;
    rev++; calendar?.refresh(); list();
    if (id !== null) listEl?.querySelector(`[data-id="${id}"]`)?.scrollIntoView({ block: "nearest" });
  };

  const plan = (): void => {
    root.replaceChildren();
    map = host.makeMap(mapPlan);
    if (map) root.appendChild(map); else el("div", "u-plan-nomap", "The campus map is still loading. You can still edit your classes.", root);
    root.classList.add("planning");

    const top = el("div", "u-plan-top u-panel", "", root);
    const back = el("button", "u-btn", "BACK", top); back.type = "button";
    back.onclick = () => { void flush().then(() => host.back()); };
    const tabs = el("div", "u-plan-tabs", "", top);
    tabs.setAttribute("role", "tablist");
    TABS.forEach(([letter, label]) => {
      const t = el("button", "u-plan-tab", label, tabs), n = onDay(drafts, letter).length;
      t.type = "button"; t.setAttribute("role", "tab"); t.setAttribute("aria-selected", String(letter === day));
      if (n) el("span", "u-plan-count", String(n), t);
      if (letter === todayLetter) t.classList.add("today");
      t.onclick = () => { day = letter; selected = null; picking = false; rev++; for (const o of tabs.children) o.setAttribute("aria-selected", String(o === t)); calendar?.refresh(true); list(); };
    });
    statusEl = el("div", "u-plan-status", "", top);
    const toggle = el("button", "u-btn", "", top); toggle.type = "button";
    syncToggle = (): void => {
      const on = !!account.npc?.on, ready = toSlots(drafts).length > 0;
      toggle.textContent = on ? "REMOVE NPC" : "ADD NPC TO CAMPUS"; toggle.classList.toggle("primary", !on); toggle.disabled = !on && !ready;
    };
    syncToggle();
    toggle.onclick = async () => {
      toggle.disabled = true;
      await flush();
      const result = await account.setNpcOn(!account.npc?.on);
      if (!result.ok) { save = result.message; showStatus(); }
      syncToggle();
    };
    showStatus();

    const side = el("div", "u-plan-side u-panel", "", root);
    const head = el("div", "u-plan-head", "", side);
    el("div", "u-lbl u-head", "SCHEDULE", head);
    const links = el("div", "u-plan-links", "", head);
    const addTop = el("button", "u-link", "+ ADD CLASS", links); addTop.type = "button";
    const imp = el("button", "u-link", "IMPORT PDF", links); imp.type = "button";
    imp.onclick = () => { void flush().then(() => upload()); };
    el("div", "u-sub", touchscreen ? "Tap a class to select it, then drag it. Tap empty time to add." : "Drag to move, pull an edge to resize, drag empty time to add.", side);
    calendar = buildCalendar({
      classes: () => onDay(drafts, day), selected: () => selected, select,
      change: (id, range, done) => { Object.assign(drafts.find((d) => d.id === id) ?? {}, range); rev++; calendar?.refresh(); if (done) { touch(); list(); } },
      create: (r) => { const c: DraftClass = { id: nextId++, course: "New class", days: day, start: r.start, end: r.end, building: null, place: "" }; drafts.push(c); selected = c.id; picking = true; pickHome = false; touch(); calendar?.refresh(); list(); },
    });
    side.appendChild(calendar.root);
    addTop.onclick = () => { const last = onDay(drafts, day).at(-1), start = last ? Math.min(last.end + 15, 1440 - 60) : 9 * 60; const c: DraftClass = { id: nextId++, course: "New class", days: day, start, end: start + 50, building: null, place: "" }; drafts.push(c); selected = c.id; picking = true; pickHome = false; touch(); calendar?.refresh(); list(); };
    listEl = el("div", "u-plan-list", "", side);
    const hint = el("div", "u-plan-hint", "", root);
    hint.hidden = true;
    root.append(hint);
    calendar.refresh(); list();
    const watch = setInterval(() => {
      if (!root.isConnected) { clearInterval(watch); return; }
      hint.hidden = !picking && !pickHome;
      hint.textContent = pickHome ? `${click} your residence on the map, then press USE AS MY HOME.` : `${click} a building on the map, then press USE THIS BUILDING.`;
    }, 150);
  };

  /** Where the NPC lives. It is saved at once (not with the classes) and the map redraws. */
  const setHome = async (name: string | null): Promise<void> => {
    home = name; pickHome = false; rev++; calendar?.refresh(); list();
    const result = await account.saveHome(name);
    save = result.ok ? "saved" : result.message; showStatus();
  };

  /** One line: where the NPC lives, as a single choice. "On the map" starts picking. */
  const homeRow = (): void => {
    const row = el("div", "u-plan-home", "", listEl!);
    el("label", "u-lbl", "HOME", row).htmlFor = "npc-home";
    const choose = el("select", "u-name", "", row);
    choose.id = "npc-home";
    const opts: [string, string][] = [["", "None"], ...residences.map((n): [string, string] => [n, n]), ...(home && !residences.includes(home) ? [[home, home] as [string, string]] : []), ["__map", "Pick on the map..."]];
    for (const [value, label] of opts) el("option", "", label, choose).value = value;
    choose.value = pickHome ? "__map" : home ?? "";
    choose.onchange = () => {
      if (choose.value === "__map") { pickHome = true; picking = false; rev++; calendar?.refresh(); list(); } else void setHome(choose.value || null);
    };
  };

  const list = (): void => {
    if (!listEl) return;
    root.dataset.pick = pickHome ? "home" : picking ? "class" : ""; // phones fold the panel away so the map has room
    listEl.replaceChildren();
    homeRow();
    const classes = onDay(drafts, day);
    if (!classes.length) el("div", "u-sub", `No classes on ${TABS.find(([l]) => l === day)![1]}. ${touchscreen ? "Tap" : "Drag on"} the calendar to add one.`, listEl);
    for (const c of classes) {
      const card = el("div", "u-plan-card", "", listEl);
      card.dataset.id = String(c.id);
      card.classList.toggle("sel", c.id === selected); card.classList.toggle("bad", !c.building);
      if (c.id !== selected) { // the others stay one line each: name, time, building
        card.classList.add("small");
        card.style.setProperty("--hue", String((c.id * 67) % 360));
        el("span", "u-plan-dot", "", card);
        el("span", "u-plan-small-name", c.course || "Class", card);
        el("span", "u-sub", `${shortTime(c.start)} - ${shortTime(c.end)}`, card);
        el("span", c.building ? "u-sub u-plan-small-where" : "u-plan-bldg bad u-plan-small-where", c.building ?? "No building", card);
        card.tabIndex = 0; card.setAttribute("role", "button");
        card.onclick = () => select(c.id);
        card.onkeydown = (e) => { if (e.code === "Enter" || e.code === "Space") { e.preventDefault(); select(c.id); } };
        continue;
      }
      const row1 = el("div", "u-plan-row", "", card);
      const name = el("input", "u-name", "", row1);
      name.value = c.course; name.maxLength = 20; name.setAttribute("aria-label", "Class name");
      name.oninput = () => { c.course = name.value; touch(); calendar?.refresh(); };
      const del = el("button", "u-plan-del", "\u2715", row1); del.type = "button"; del.setAttribute("aria-label", `Delete ${c.course}`);
      del.onclick = () => { drafts = drafts.filter((d) => d.id !== c.id); selected = null; picking = false; touch(); calendar?.refresh(); list(); };
      const chips = el("div", "u-plan-days", "", card);
      for (const [letter, label] of TABS) {
        const b = el("button", "u-plan-day", letter === "U" ? "S" : letter, chips); b.type = "button";
        b.setAttribute("aria-label", label[0]! + label.slice(1).toLowerCase()); b.setAttribute("aria-pressed", String(c.days.includes(letter)));
        b.onclick = () => { c.days = toggleDay(c.days, letter); touch(); calendar?.refresh(); list(); };
      }
      const times = el("div", "u-plan-row", "", card);
      const t0 = el("input", "u-plan-time", "", times), t1 = el("input", "u-plan-time", "", times);
      for (const [input, which] of [[t0, "start"], [t1, "end"]] as const) {
        input.type = "time"; input.step = "300"; input.value = toInput(c[which]); input.setAttribute("aria-label", which === "start" ? "Start time" : "End time");
        input.onchange = () => {
          const v = fromInput(input.value), s = which === "start" ? v : c.start, e = which === "end" ? v : c.end;
          if (v === null || s === null || e === null || e - s < MIN_LEN) { input.value = toInput(c[which]); return; }
          c.start = s; c.end = e; touch(); calendar?.refresh();
        };
        if (which === "start") t0.after(el("span", "u-sub", "to"));
      }
      const where = el("div", "u-plan-where", "", card);
      el("div", c.building ? "u-plan-bldg" : "u-plan-bldg bad", c.building ?? "No building yet", where);
      const pick = el("button", picking ? "u-btn primary" : "u-btn", picking ? "CANCEL" : c.building ? "CHANGE" : "PICK ON MAP", where); pick.type = "button";
      pick.onclick = () => { picking = !picking; pickHome = false; rev++; calendar?.refresh(); list(); };
      if (c.place && !c.building) el("div", "u-sub", `Listed as: ${c.place}`, card);
    }
  };

  // ---- start: wait for the saved classes, then show the planner or the upload page
  loading("Loading your classes...");
  void (async () => {
    if (!account.npc) await account.loadNpc();
    drafts = fromSlots(account.npc?.slots ?? [], 1); nextId = drafts.length + 1; day = dayOf(drafts); home = account.npc?.home ?? null;
    if (drafts.length) plan(); else upload();
  })();
  return root;
}
