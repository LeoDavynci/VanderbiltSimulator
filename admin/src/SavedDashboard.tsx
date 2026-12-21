import { useEffect, useState } from "react";
import { Activity, Clock, Lock, RefreshCw, Users, Gamepad2, LayoutGrid, ArrowDown, ArrowUp } from "lucide-react";
import type { SavedReport } from "../local-saves";
import { AudiencePanel, duration, when } from "./Reports";

const storage = "vandy.local.session";
type Row = SavedReport["players"][number];
const columns = [
  ["name", "Display name"],
  ["login", "Last sign-in"],
  ["saved", "Last save"],
  ["lifetime", "Playtime"],
  ["discoveries", "Buildings"],
  ["webs", "Web swings"],
  ["meters", "Distance"],
  ["squirrels", "Golden squirrels"],
] as const;
type Column = (typeof columns)[number][0];

function receiveKey() {
  const token = new URLSearchParams(location.hash.slice(1)).get("local");
  if (token) {
    history.replaceState(null, "", location.pathname);
    sessionStorage.setItem(storage, token);
  }
  return sessionStorage.getItem(storage);
}
export default function SavedDashboard() {
  const [key, unlock] = useState(receiveKey);
  const [report, show] = useState<SavedReport>();
  const [error, fail] = useState("");
  const [busy, loading] = useState(false);
  const [revision, refresh] = useState(0);
  const [directory, setDirectory] = useState(false);
  const [search, query] = useState("");
  const [order, sort] = useState<Column>("lifetime");
  const [dir, direction] = useState(-1);
  const [page, setPage] = useState(0);
  function lock() {
    sessionStorage.removeItem(storage);
    unlock(null);
    show(undefined);
    query("");
    fail("");
  }
  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    let running = false;
    async function load() {
      if (running) return;
      running = true;
      loading(true);
      try {
        const r = await fetch("/local/saves", {
          method: "POST",
          headers: { Authorization: "Bearer " + key },
          signal: controller.signal,
          cache: "no-store",
        });
        if (r.status === 403) {
          lock();
          return;
        }
        if (!r.ok) throw Error();
        const data: SavedReport = await r.json();
        if (!controller.signal.aborted) {
          show(data);
          fail("");
        }
      } catch {
        if (!controller.signal.aborted) fail("Could not refresh Supabase. Check the server connection.");
      } finally {
        running = false;
        if (!controller.signal.aborted) loading(false);
      }
    }
    void load();
    const timer = setInterval(() => {
      if (!document.hidden) void load();
    }, 30000);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [key, revision]);
  const retry = (
    <button aria-label="Refresh data" disabled={busy} onClick={() => refresh((x) => x + 1)}>
      <RefreshCw size={14} className={busy ? "animate-spin" : ""} />
      Refresh
    </button>
  );
  if (!key || !report)
    return (
      <main className="login">
        <section className="panel">
          <div className="brand">
            <b>V</b>Vanderbilt Simulator
          </div>
          {!key ? (
            <>
              <h1>Private dashboard</h1>
              <p>
                Open <b>Open-dashboard.html</b> from your admin-credentials folder to view live records.
              </p>
              <label>
                Or select that file here
                <input
                  type="file"
                  accept=".html"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const token = (await file.text()).match(/#local=([a-f0-9]{64})"/)?.[1];
                    if (!token) {
                      fail("Select the current dashboard launcher.");
                      return;
                    }
                    sessionStorage.setItem(storage, token);
                    unlock(token);
                  }}
                />
              </label>
            </>
          ) : (
            !error && <p>Loading player records…</p>
          )}
          {error && <p role="alert">{error}</p>}
          {key && error && retry}
        </section>
      </main>
    );
  const all = report.players;
  const played = all.filter((p) => (p.lifetime ?? 0) > 0);
  const total = played.reduce((n, p) => n + (p.lifetime ?? 0), 0);
  const cards = [
    [
      "Lobby now",
      report.lobby ?? "—",
      report.lobby === null ? "Production count unavailable" : "Production · includes guests",
      Activity,
    ],
    ["Registered accounts", all.length, "Supabase accounts", Users],
    ["Accounts with playtime", played.length, "Positive saved time", Gamepad2],
    ["Account playtime", played.length ? duration(total) : "—", "Lifetime estimate", Clock],
  ] as const;
  const rows = all
    .filter((p) => (p.name + " " + p.id).toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => {
      const x = a[order],
        y = b[order];
      if (x === null || y === null) return Number(x === null) - Number(y === null);
      return dir * (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y)));
    });
  const last = Math.max(0, Math.ceil(rows.length / 15) - 1),
    index = Math.min(page, last);
  const nav = (
    <nav>
      {["Overview", "Players"].map((label, i) => (
        <button
          key={label}
          aria-current={directory === Boolean(i) ? "page" : undefined}
          onClick={() => {
            setDirectory(Boolean(i));
            setPage(0);
            query("");
          }}
        >
          {i ? <Users size={16} /> : <LayoutGrid size={16} />}
          {label}
        </button>
      ))}
    </nav>
  );
  function cell(p: Row, k: Column) {
    if (k === "name")
      return (
        <>
          <i>{p.name[0].toUpperCase()}</i>
          {p.name} <small> · {p.id}</small>
        </>
      );
    if (k === "saved" || k === "login") return when(p[k]);
    if (k === "lifetime") return duration(p.lifetime);
    if (k === "meters") return p.meters === null ? "—" : (p.meters / 1000).toFixed(2) + " km";
    return p[k] ?? "—";
  }
  return (
    <div className="shell">
      <aside>
        <div className="brand">
          <b>V</b>Vanderbilt
          <br />
          Simulator
        </div>
        <small className="block mt-8 mb-2 ml-3">WORKSPACE</small>
        {nav}
      </aside>
      <main>
        <header className="line">
          <b>
            Admin <span className="mx-2 text-zinc-500">/</span>
            {directory ? "Players" : "Overview"}
          </b>
          <span className={error ? "gold" : "green"}>{error ? "Stale" : "● Live"} · Read only</span>
          <div className="line">
            <small>Updated {when(report.at)} CT</small>
            <button onClick={lock}>
              <Lock size={13} />
              Lock
            </button>
          </div>
        </header>
        <div className="mobile">{nav}</div>
        <div className="line title">
          <h1>{directory ? "Players" : "Player activity"}</h1>
          {retry}
        </div>
        {error && <p role="alert">{error} Showing the last successful update.</p>}
        {!directory && (
          <>
            <AudiencePanel data={report.audience} />
            <section className="cards">
              {cards.map(([title, value, detail, Icon]) => (
                <div key={title}>
                  <div className="line">
                    {title}
                    <Icon size={16} />
                  </div>
                  <strong>{value}</strong>
                  <small>{detail}</small>
                </div>
              ))}
            </section>
            <div className="split">
              {(["lifetime", "discoveries"] as const).map((k) => {
                const ranked = played
                  .filter((p) => p[k] !== null)
                  .sort((a, b) => b[k]! - a[k]!)
                  .slice(0, 6);
                const max = ranked[0]?.[k] || 1;
                return (
                  <section key={k} className="panel">
                    <div className="line">
                      <h2>{k === "lifetime" ? "Saved playtime" : "Buildings discovered"}</h2>
                      <small>Lifetime</small>
                    </div>
                    <div className="bars">
                      {ranked.map((p) => (
                        <div key={p.id}>
                          <div className="line">
                            <span>{p.name}</span>
                            <b>{cell(p, k)}</b>
                          </div>
                          <div className="track">
                            <div style={{ width: (100 * p[k]!) / max + "%" }} />
                          </div>
                        </div>
                      ))}
                      {!ranked.length && <p>No saved playtime yet.</p>}
                    </div>
                  </section>
                );
              })}
            </div>
          </>
        )}
        <section>
          <div className="line pad">
            <h2>{rows.length} accounts</h2>
            <input
              type="search"
              aria-label="Search players"
              placeholder="Display name or short ID"
              value={search}
              onChange={(e) => {
                query(e.target.value);
                setPage(0);
              }}
            />
          </div>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  {columns.slice(0, directory ? 8 : 5).map(([k, label]) => (
                    <th key={k}>
                      <button
                        className="bare"
                        onClick={() => {
                          direction(order === k ? -dir : k === "name" ? 1 : -1);
                          sort(k);
                          setPage(0);
                        }}
                      >
                        {label}
                        {k === order && (dir < 0 ? <ArrowDown size={13} /> : <ArrowUp size={13} />)}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.slice(index * 15, index * 15 + 15).map((p) => (
                  <tr key={p.id}>
                    {columns.slice(0, directory ? 8 : 5).map(([k]) => (
                      <td key={k}>{cell(p, k)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!rows.length && <p className="pad">No matching accounts.</p>}
          <div className="line pad">
            {!directory && (
              <button className="link" onClick={() => setDirectory(true)}>
                View all player stats ↗
              </button>
            )}
            {last > 0 && (
              <>
                <button disabled={!index} onClick={() => setPage(index - 1)}>
                  Previous
                </button>
                {index + 1} / {last + 1}
                <button disabled={index === last} onClick={() => setPage(index + 1)}>
                  Next
                </button>
              </>
            )}
          </div>
        </section>
        <footer>
          Refreshes every 30 seconds · Nashville time · Saved playtime may include idle time. Live controls are
          disabled.
        </footer>
      </main>
    </div>
  );
}
