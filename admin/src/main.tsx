import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  BarChart3,
  ClipboardList,
  LayoutGrid,
  LogOut,
  Map,
  Menu,
  Megaphone,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  X,
} from "lucide-react";
import { twMerge } from "tailwind-merge";
import { roles, can, type Role, type Report } from "../../shared/admin";
import { login, logout, preview, report } from "./api";
import { Overview, Gameplay, Retention, CampusMap, when } from "./Reports";
import { Players } from "./Players";
import { Operations } from "./Operations";
import "./style.css";

const pages = [
  ["Overview", LayoutGrid],
  ["Players", Users, "profiles"],
  ["Campus heatmap", Map],
  ["Gameplay", BarChart3],
  ["Retention", RotateCcw],
  ["Moderation", ShieldCheck, "moderate"],
  ["Announcements", Megaphone, "controls"],
  ["Game controls", SlidersHorizontal, "controls"],
  ["Server health", Activity],
  ["Audit log", ClipboardList, "audit"],
] as const;

function App() {
  const [tab, setTab] = useState("Overview"),
    [role, setRole] = useState<Role>("Owner"),
    [days, range] = useState(1),
    [room, filter] = useState(""),
    [mobile, toggle] = useState(false);
  const [r, update] = useState<Report>(),
    [error, fail] = useState(""),
    [rev, bump] = useState(0),
    [target, pick] = useState("");
  function go(page: string, id = "") {
    setTab(page);
    pick(id);
    toggle(false);
  }
  const refresh = () => bump((x) => x + 1);
  useEffect(() => {
    let stale = false,
      running = false;
    async function load() {
      if (running) return;
      running = true;
      try {
        const data = await report(role, days, room);
        if (!stale) {
          update(data);
          fail("");
        }
      } catch (e) {
        if (!stale) {
          update(undefined);
          fail((e as Error).message);
        }
      } finally {
        running = false;
      }
    }
    void load();
    const interval = setInterval(() => {
      if (!document.hidden && !preview) void load();
    }, 15000);
    return () => {
      stale = true;
      clearInterval(interval);
    };
  }, [role, days, room, rev]);
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (e.key === "Escape") toggle(false);
      if (r && can(r.role, "profiles") && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        go("Players");
        requestAnimationFrame(() => document.getElementById("search")?.focus());
      }
    }
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, [r]);
  if (!r)
    return (
      <main className="login">
        <section className="panel">
          <h2>Vanderbilt Simulator · Admin</h2>
          <p role="status">{error || "Loading workspace…"}</p>
          {error && (
            <>
              {!preview && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const form = new FormData(e.currentTarget);
                    try {
                      await login(String(form.get("email")), String(form.get("password")));
                      go("Overview");
                      refresh();
                    } catch (e) {
                      fail((e as Error).message);
                    }
                  }}
                >
                  <label>
                    Email
                    <input name="email" required type="email" />
                  </label>
                  <label>
                    Password
                    <input name="password" required type="password" />
                  </label>
                  <button className="primary">Sign in</button>
                </form>
              )}
              <button className="mt-4" onClick={refresh}>
                Retry
              </button>
            </>
          )}
        </section>
      </main>
    );
  const nav = pages.filter((p) => p.length === 2 || can(r.role, p[2]));
  const screen = nav.some((p) => p[0] === tab) ? tab : "Overview";
  const home = screen === "Overview";
  const group = (ops: boolean) =>
    nav
      .filter((p) => pages.indexOf(p) >= 5 === ops)
      .map(([page, Icon]) => (
        <button key={page} aria-current={screen === page ? "page" : undefined} onClick={() => go(page)}>
          <Icon size={16} />
          {page}
        </button>
      ));
  const scoped = home || screen === "Players";
  return (
    <div className="shell">
      {mobile && <button className="overlay" aria-label="Close navigation" onClick={() => toggle(false)} />}
      <aside className={twMerge("sidebar", mobile && "visible")}>
        <div className="brand">
          <b>V</b>Vanderbilt
          <br />
          Simulator
          {mobile && (
            <button aria-label="Close" className="bare" onClick={() => toggle(false)}>
              <X />
            </button>
          )}
        </div>
        <nav>
          <small>Workspace</small>
          {group(false)}
          <small>Operations</small>
          {group(true)}
        </nav>
      </aside>
      <main>
        <header className="line">
          <div className="flex items-center gap-2">
            <button className="mobile" aria-label="Open navigation" onClick={() => toggle(true)}>
              <Menu size={16} />
            </button>
            <b>
              Admin <span className="mx-2 text-zinc-500">/</span> {screen}
            </b>
          </div>
          {preview ? <em>Demo data · Controls off</em> : <small>Updated {when(r.at)}</small>}
          {preview ? (
            <select
              aria-label="Demo role"
              value={role}
              onChange={(e) => {
                go("Overview");
                update(undefined);
                setRole(e.target.value as Role);
              }}
            >
              {roles.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          ) : (
            <div className="flex items-center gap-2">
              <small>{r.role}</small>
              <button
                aria-label="Sign out"
                onClick={async () => {
                  await logout();
                  location.reload();
                }}
              >
                <LogOut size={15} />
              </button>
            </div>
          )}
        </header>
        <div className="line title">
          <h1>{home ? "Player activity" : screen}</h1>
          <div className="flex flex-wrap gap-2">
            {scoped && (
              <select
                aria-label="Activity room"
                value={room}
                onChange={(e) => {
                  update(undefined);
                  filter(e.target.value);
                }}
              >
                <option value="">All rooms</option>
                {r.rooms.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            )}
            {(scoped || ["Gameplay", "Campus heatmap"].includes(screen)) && (
              <select
                aria-label="Date range"
                value={days}
                onChange={(e) => {
                  update(undefined);
                  range(+e.target.value);
                }}
              >
                {[1, 7, 30].map((d) => (
                  <option value={d} key={d}>
                    {d === 1 ? "Today" : "Last " + d + " days"} · Nashville time
                  </option>
                ))}
              </select>
            )}
            <button aria-label="Refresh data" onClick={refresh}>
              <RefreshCw size={14} />
            </button>
          </div>
        </div>
        {home && <Overview r={r} days={days} go={go} />}
        {scoped && can(r.role, "profiles") && (
          <Players
            key={screen}
            r={r}
            overview={home}
            days={days}
            moderate={(id) => go("Moderation", id)}
            open={() => go("Players")}
          />
        )}
        {screen === "Campus heatmap" && <CampusMap r={r} />}
        {screen === "Gameplay" && <Gameplay r={r} />}
        {screen === "Retention" && <Retention r={r} />}
        {["Moderation", "Announcements", "Game controls"].includes(screen) && (
          <Operations key={screen} tab={screen} r={r} initial={target} refresh={refresh} />
        )}
        {screen === "Server health" && (
          <section className="panel">
            <h2>{preview ? "Simulated relay" : "Relay responding"}</h2>
            <p>Report received {when(r.at)} CT · Active rooms checked every 15 seconds</p>
            <div className="numbers">
              <div>
                Rooms<strong>{r.rooms.length}</strong>
              </div>
              <div>
                Median FPS<strong>{r.usage.find((x) => x[0] === "Median FPS")?.[1] ?? "—"}</strong>
              </div>
              {can(r.role, "audit") && (
                <div>
                  Failed in recent log
                  <strong>{r.audit.filter((a) => ["rejected", "timed out"].includes(a.status)).length}</strong>
                </div>
              )}
            </div>
            <p>Rooms · {r.rooms.map((k) => k + " (" + (r.counts?.[k] ?? "—") + ")").join(", ") || "None"}</p>
          </section>
        )}
        {screen === "Audit log" && (
          <section className="scroll">
            <table>
              <thead>
                <tr>
                  {["Time (CT)", "Operator", "Action", "Target", "Status", "Reason"].map((n) => (
                    <th key={n}>{n}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {r.audit.map((a) => (
                  <tr key={a.id}>
                    <td>{when(a.created_at)}</td>
                    <td>{a.actor}</td>
                    <td>{a.action}</td>
                    <td>{a.target}</td>
                    <td>{a.status}</td>
                    <td>{a.reason || "Redacted"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!r.audit.length && <p className="pad">No recent actions.</p>}
          </section>
        )}
        <footer>
          {preview ? "Sample data · No live connection" : "Nashville time · Refreshes every 15 seconds"}
          {scoped ? " · Lifetime totals include older saves that may contain idle time." : ""}
          {!preview && scoped && room && room !== "lobby" ? " Historical totals combine interior rooms." : ""}
          {home && room ? " · Campus visits include all rooms." : ""}
        </footer>
      </main>
    </div>
  );
}
const root = createRoot(document.getElementById("root")!);
if (import.meta.env.LOCAL_SAVES) {
  void import("./SavedDashboard").then(({ default: SavedDashboard }) => root.render(<SavedDashboard />));
} else root.render(<App />);
