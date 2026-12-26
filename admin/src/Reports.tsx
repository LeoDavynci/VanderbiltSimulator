import { useState, useEffect, useRef } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowUpRight, Activity, Users, Timer, UserRoundPlus } from "lucide-react";
import type { Report, Pair, Audience } from "../../shared/admin";
import { HOME, pan, playerColor, zoom } from "./mapview";

export function duration(sec: number | null) {
  if (sec === null) return "—";
  const n = Math.round(sec);
  return n >= 3600
    ? Math.floor(n / 3600) + "h " + Math.floor((n % 3600) / 60) + "m"
    : n >= 60
      ? Math.floor(n / 60) + "m " + (n % 60) + "s"
      : n + "s";
}
export const when = (s: string | null) =>
  s
    ? new Date(s).toLocaleString("en-US", {
        timeZone: "America/Chicago",
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : "Unknown";
export function Bars({ items }: { items: Pair[] }) {
  const max = Math.max(...items.map((i) => i[1]), 1);
  return items.length ? (
    <div className="bars">
      {items.map(([label, n]) => (
        <div key={label}>
          <div className="line">
            <span>{label}</span>
            <b>{n.toLocaleString()}</b>
          </div>
          <div className="track">
            <div style={{ width: (n * 100) / max + "%" }} />
          </div>
        </div>
      ))}
    </div>
  ) : (
    <p>No reportable samples yet.</p>
  );
}
export function AudiencePanel({ data }: { data?: Audience | null | "unavailable" }) {
  const [days, setDays] = useState(7);
  const audience = data && data !== "unavailable" ? data : null;
  const period = audience?.windows.find((w) => w.days === days);
  const stats = period?.guestStats;
  const total = period && period.accounts + period.guests;
  const share = period && total ? (period.guests / total) * 100 : null;
  const cards = [
    ["Guest browsers", period?.guests.toLocaleString(), share === null ? "Share unavailable" : share.toFixed(1) + "% of tracked audience"],
    ["Guest sessions", stats?.sessions.toLocaleString(), "Visits with active play"],
    ["Active playtime", duration(stats?.seconds ?? null), "Across guest sessions"],
    ["Avg. active time", duration(stats?.average ?? null), "Per completed guest session"],
  ];
  return (
    <section className="panel audience">
      <div className="line">
        <h2>Guest activity</h2>
        <div className="line">
          <small>Campus-wide · Nashville time</small>
          <select aria-label="Guest activity period" value={days} onChange={(e) => setDays(Number(e.target.value))}>
            <option value={1}>Today</option>
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
          </select>
        </div>
      </div>
      {!period && <p role="status" className="gold">
        {data === "unavailable"
          ? "Guest analytics could not be loaded. Try refreshing."
          : "Guest tracking is not connected yet. The lobby total includes everyone. Earlier guest visits cannot be recovered from account saves."}
      </p>}
      <section className="cards">
        {cards.map(([title, value, detail]) => (
          <div key={title}>{title}<strong>{value ?? "—"}</strong><small>{detail}</small></div>
        ))}
      </section>
      {audience && period && (
        <>
          <div className="line mt-4">
            <b>{period.guests.toLocaleString()} guest browsers</b>
            <span>{period.accounts.toLocaleString()} signed-in accounts</span>
          </div>
          {share !== null && <div className="track"><div style={{ width: share + "%" }} /></div>}
          <div className="line mt-3">
            <span>{stats ? stats.fresh.toLocaleString() + " new · " + stats.returning.toLocaleString() + " returning guest browsers" : "Guest session breakdown unavailable"}</span>
            <small>{audience.guests.toLocaleString()} guest browsers since tracking began</small>
          </div>
          <details>
            <summary>How guests are counted</summary>
            <p>
              Multiplayer sessions only. A returning browser first played before the selected period.
              Clearing storage, changing browsers or signing in can count one person more than once.
              Visits without storage count toward sessions only.
            </p>
          </details>
          <details>
            <summary>All players · {(audience.accounts + audience.guests).toLocaleString()} tracked accounts and browsers since tracking began</summary>
            <div className="scroll">
              <table>
                <thead><tr>
                  {["Period", "Active", "Accounts", "Guest browsers", "New", "Returning", "Avg. active time / completed session"].map((s) => <th key={s}>{s}</th>)}
                </tr></thead>
                <tbody>{audience.windows.map((w) => (
                  <tr key={w.days}>
                    <td>{w.days === 1 ? "Today" : "Last " + w.days + " days"}</td>
                    <td>{w.accounts + w.guests}</td><td>{w.accounts}</td><td className="gold">{w.guests}</td>
                    <td>{w.fresh}</td><td>{w.returning}</td><td>{duration(w.average)}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </section>
  );
}
export function Overview({ r, days, go }: { r: Report; days: number; go: (s: string) => void }) {
  const t = r.totals,
    peak = r.trend.reduce<Pair>((p, x) => (p[1] >= x[1] ? p : x), ["", -1]);
  const cards = [
    [
      "Online now",
      r.online.length + r.guests.length,
      r.online.length + " signed in · " + r.guests.length + " guests",
      Activity,
    ],
    ["Unique accounts", t.unique, t.first + " first-time · " + (t.unique - t.first) + " returning", Users],
    ["Guest sessions", t.guestSessions, "Anonymous visits", UserRoundPlus],
    ["Median active time", duration(t.median), "Per completed session", Timer],
  ] as const;
  return (
    <>
      <section className="cards">
        {cards.map(([key, value, detail, Icon]) => (
          <div key={key}>
            <div className="line">
              {key}
              <Icon size={16} />
            </div>
            <strong>{value}</strong>
            <small>{detail}</small>
          </div>
        ))}
      </section>
      <div className="split">
        <section className="panel">
          <div className="line">
            <h2>Players online</h2>
            <small>{peak[1] >= 0 ? "Peak  " + peak[1] + " · " + peak[0] : ""}</small>
          </div>
          <div className="chart">
            {!r.trend.length ? (
              <p>No samples in this period.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={r.trend.map(([label, players]) => ({ label, players }))}
                  margin={{ top: 12, left: -24, right: 10 }}
                >
                  <defs>
                    <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
                      <stop stopColor="#ffffff" stopOpacity={0.29} />
                      <stop offset="1" stopColor="#ffffff" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="#2e2e2e" />
                  <XAxis
                    dataKey="label"
                    minTickGap={32}
                    axisLine={false}
                    tickLine={false}
                    fontSize={11}
                    tick={{ fill: "#9e9e9e" }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    fontSize={11}
                    tick={{ fill: "#9e9e9e" }}
                  />
                  <Tooltip
                    contentStyle={{ background: "#1a1a1a", border: "1px solid #707070", borderRadius: 8 }}
                  />
                  <Area
                    type="linear"
                    dataKey="players"
                    isAnimationActive={false}
                    strokeWidth={2}
                    stroke="#ffffff"
                    fill="url(#gold)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
          <small>{(days === 1 || days === 7) ? "Hourly" : "Daily"} peaks · Nashville time</small>
        </section>
        <section className="panel">
          <div className="line">
            <h2>Campus visits</h2>
            <button className="link" onClick={() => go("Campus heatmap")}>
              Heatmap <ArrowUpRight size={14} />
            </button>
          </div>
          <Bars items={r.visits.slice(0, 4)} />
        </section>
      </div>
      <AudiencePanel data={r.audience} />
    </>
  );
}

export function Retention({ r }: { r: Report }) {
  const t = r.totals;
  return (
    <section>
      <div className="pad">
        <h2>Campus-wide retention</h2>
        <p>Signed-in accounts with active play · All rooms</p>
        <div className="numbers">
          {[
            ["Today", t.day],
            ["Last 7 days", t.week],
            ["Last 30 days", t.month],
          ].map(([k, v]) => (
            <div key={k}>
              <small>{k}</small>
              <strong>{v}</strong>
            </div>
          ))}
        </div>
        <p>
          Each row groups players by their first day of recorded play. A dash means that return window is still
          open.
        </p>
      </div>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>First played</th>
              <th>Accounts</th>
              <th>Day 1 return</th>
              <th>Day 7 return</th>
            </tr>
          </thead>
          <tbody>
            {r.cohorts.map((c) => (
              <tr key={c.date}>
                <td>{c.date}</td>
                <td>{c.size}</td>
                {[c.d1, c.d7].map((n, i) => (
                  <td key={i}>{n === null ? "—" : Math.round((100 * n) / c.size) + "% (" + n + ")"}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!r.cohorts.length && <p className="pad">No cohorts yet.</p>}
    </section>
  );
}
export function Gameplay({ r }: { r: Report }) {
  return (
    <>
      <p>Campus totals for the selected dates · Minimum five contributions per daily bucket</p>
      <div className="grid md:grid-cols-2 gap-4">
        {["Transport", "Ability", "Discovery", "Browser", "Device", "Exit"].map((category, i) => (
          <section key={category} className="panel">
            <h2>
              {
                [
                  "Travel mode starts",
                  "Ability uses",
                  "First discoveries",
                  "Browser sessions",
                  "Device sessions",
                  "Last zone at exit",
                ][i]
              }
            </h2>
            <Bars
              items={r.usage
                .filter(([label]) => label.startsWith(category + " · "))
                .map(([label, n]) => [label.split(" · ")[1], n])}
            />
          </section>
        ))}
      </div>
    </>
  );
}
type Campus = { roads: string; buildings: string; locations: Record<string, number[]> };
type MapMode = "buildings" | "movement" | "live";
const RIDE_NAMES = ["Walking", "Scooter", "Bike", "Car"] as const;
function parseCells(usage: Pair[]): { gx: number; gz: number; n: number }[] {
  const out: { gx: number; gz: number; n: number }[] = [];
  for (const [label, n] of usage) {
    const m = label.match(/^Cell · (-?\d{1,3}),(-?\d{1,3})$/);
    if (m) out.push({ gx: Number(m[1]), gz: Number(m[2]), n });
  }
  return out.sort((a, b) => b.n - a.n);
}
export function CampusMap({ r }: { r: Report }) {
  const [map, setMap] = useState<Campus>(),
    [focus, setFocus] = useState(""),
    [error, setError] = useState(false);
  const [search, setSearch] = useState("");
  const [mode, setMode] = useState<MapMode>("buildings");
  const [showLive, setShowLive] = useState(true);
  const load = () => import("./campus.json").then((m) => setMap(m.default as Campus)).catch(() => setError(true));
  useEffect(() => {
    void load();
  }, []);
  const [view, setView] = useState(HOME);
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const k = view.w / HOME.w; // shrinks dots as you zoom so they keep their screen size
  const toMap = (x: number, y: number) => new DOMPoint(x, y).matrixTransform(svg.current!.getScreenCTM()!.inverse());
  useEffect(() => {
    const el = svg.current!;
    // Native listener: React's wheel handler is passive and cannot stop the page scrolling.
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const at = toMap(e.clientX, e.clientY);
      setView((v) => zoom(v, Math.exp(-e.deltaY * 0.002), at.x, at.y));
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, []);
  const selected = r.visits.find(([n]) => n === focus) ?? r.visits[0];
  const peak = r.visits[0]?.[1] || 1;
  const cells = parseCells(r.usage);
  const cellPeak = cells[0]?.n || 1;
  const dots = r.live ?? [];
  const liveAccounts = dots.filter((d) => !d.guest).length;
  const liveGuests = dots.length - liveAccounts;
  const renderLive = mode === "live" || showLive;
  const heading =
    mode === "buildings"
      ? "Visits by building"
      : mode === "movement"
        ? "Movement density (25 m grid)"
        : "Live positions";
  return (
    <div className="split map">
      <section className="panel">
        <div className="line">
          <h2>{heading}</h2>
          <div className="map-controls">
            <div className="map-tabs" role="tablist" aria-label="Map layer">
              {(
                [
                  ["buildings", "Buildings"],
                  ["movement", "Movement"],
                  ["live", "Live"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  role="tab"
                  aria-selected={mode === id}
                  onClick={() => setMode(id)}
                >
                  {label}
                  {id === "live" && dots.length > 0 ? " (" + dots.length + ")" : ""}
                </button>
              ))}
            </div>
            {mode !== "live" && (
              <label className="map-check">
                <input
                  type="checkbox"
                  checked={showLive}
                  onChange={(e) => setShowLive(e.target.checked)}
                />
                Show live
              </label>
            )}
          </div>
        </div>
        {mode === "buildings" && selected && (
          <small className="gold">{selected.join(" · ")}</small>
        )}
        <div className="map-frame">
        <div className="map-zoom" role="group" aria-label="Map zoom">
          <button aria-label="Zoom in" onClick={() => setView((v) => zoom(v, 1.5))}>+</button>
          <button aria-label="Zoom out" onClick={() => setView((v) => zoom(v, 1 / 1.5))}>−</button>
          <button onClick={() => setView(HOME)}>Reset</button>
        </div>
        <svg
          ref={svg}
          viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
          aria-label="Vanderbilt campus map. Scroll or press plus and minus to zoom, drag or use arrow keys to move."
          className="campus"
          tabIndex={0}
          onPointerDown={(e) => (drag.current = { x: e.clientX, y: e.clientY, moved: false })}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d || (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 4)) return;
            // Capture only once it is a drag, so a plain click still reaches the building circles.
            e.currentTarget.setPointerCapture(e.pointerId);
            const a = toMap(d.x, d.y),
              b = toMap(e.clientX, e.clientY);
            drag.current = { x: e.clientX, y: e.clientY, moved: true };
            setView((v) => pan(v, a.x - b.x, a.y - b.y));
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
          onPointerLeave={() => (drag.current = null)}
          onKeyDown={(e) => {
            const step: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
            const move = step[e.key];
            const factor = e.key === "+" || e.key === "=" ? 1.5 : e.key === "-" ? 1 / 1.5 : 0;
            if (!move && !factor) return;
            e.preventDefault();
            setView((v) => (move ? pan(v, (move[0] * v.w) / 8, (move[1] * v.h) / 8) : zoom(v, factor)));
          }}
        >
          <defs>
            <radialGradient id="heat">
              <stop stopColor="#ffffff" />
              <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
            </radialGradient>
          </defs>
          {/* World +z is north, while SVG +y is south. Flip map geometry vertically. */}
          <g transform="scale(1,-1)">
            <path d={map?.roads} fill="none" stroke="#444444" strokeWidth="8" />
            <path d={map?.buildings} fill="#555555" />
          </g>
          {mode === "buildings" &&
            r.visits.map(([label, n]) => {
              const xy = map?.locations[label];
              return (
                xy && (
                  <circle
                    key={label}
                    cx={xy[0]}
                    cy={-xy[1]}
                    fill="url(#heat)"
                    stroke={label === selected?.[0] ? "#fff" : "none"}
                    strokeWidth={5 * k}
                    r={34 + 140 * Math.sqrt(n / peak)}
                    onClick={() => setFocus(label)}
                  >
                    <title>
                      {label} · {n}
                    </title>
                  </circle>
                )
              );
            })}
          {mode === "movement" &&
            cells.map(({ gx, gz, n }) => {
              const t = Math.sqrt(n / cellPeak);
              return (
                <rect
                  key={gx + "," + gz}
                  x={gx * 25 - 12.5}
                  y={-gz * 25 - 12.5}
                  width={25}
                  height={25}
                  rx={4}
                  fill="#ffffff"
                  fillOpacity={0.18 + 0.72 * t}
                >
                  <title>{n} samples near ({gx * 25} m, {gz * 25} m)</title>
                </rect>
              );
            })}
          {renderLive &&
            dots.map((d) => {
              const color = playerColor(d.room, d.id);
              return (
                <g key={d.room + ":" + d.id} className="live-dot">
                  <circle cx={d.x} cy={-d.z} r={(mode === "live" ? 52 : 40) * k} fill={color} fillOpacity={0.25} />
                  <circle
                    cx={d.x}
                    cy={-d.z}
                    r={(mode === "live" ? 28 : 22) * k}
                    fill={d.guest ? "#000" : color}
                    stroke={d.guest ? color : "#000"}
                    strokeWidth={(d.guest ? 8 : 4) * k}
                  >
                    <title>{d.name + " · " + (d.guest ? "Guest" : "Signed-in") + " · " + d.room + " · " + RIDE_NAMES[d.ride]}</title>
                  </circle>
                  <text className="dot-name" x={d.x} y={-d.z - 36 * k} fontSize={40 * k} strokeWidth={8 * k}>
                    {d.name}
                  </text>
                </g>
              );
            })}
        </svg>
        </div>
        <div className="line map-legend">
          <small>
            North is up · © OpenStreetMap contributors ·{" "}
            {mode === "live"
              ? "Refreshes every 15 seconds. Live positions are never saved."
              : "Daily counts below five are hidden."}
          </small>
          {renderLive && (
            <small className="legend-dots">
              <span><i className="dot account" />Signed in ({liveAccounts})</span>
              <span><i className="dot guest" />Guests ({liveGuests})</span>
            </small>
          )}
        </div>
        {error && <p>Map unavailable. Counts are still listed.</p>}
      </section>
      <section className="panel">
        {mode === "buildings" && (
          <>
            <h2>Campus rankings</h2>
            <input
              className="my-4 w-full"
              placeholder="Find a building"
              aria-label="Find a building"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {r.visits
              .filter(([s]) => s.toLowerCase().includes(search.toLowerCase()))
              .map(([s, n]) => (
                <button className="rank" key={s} aria-pressed={s === selected?.[0]} onClick={() => setFocus(s)}>
                  {s}
                  <b>{n}</b>
                </button>
              ))}
            {!r.visits.length && <p>No reportable visits.</p>}
          </>
        )}
        {mode === "movement" && (
          <>
            <h2>Movement summary</h2>
            <p>Sampled outdoors every 15 seconds while active. Shows paths, lawns and roads between buildings.</p>
            <div className="numbers movement-stats">
              <div>
                <small>Active squares</small>
                <strong>{cells.length}</strong>
              </div>
              <div>
                <small>Total samples</small>
                <strong>{cells.reduce((sum, c) => sum + c.n, 0).toLocaleString()}</strong>
              </div>
            </div>
            {cells.length > 0 ? (
              <>
                <small>Busiest 25 m squares</small>
                {cells.slice(0, 8).map(({ gx, gz, n }) => (
                  <div className="rank" key={gx + "," + gz}>
                    <span>({gx * 25} m, {gz * 25} m)</span>
                    <b>{n}</b>
                  </div>
                ))}
              </>
            ) : (
              <p>No movement squares with 5+ daily samples yet.</p>
            )}
          </>
        )}
        {mode === "live" && (
          <>
            <h2>Moving right now</h2>
            <p>Players currently connected to multiplayer rooms.</p>
            <div className="numbers movement-stats">
              <div>
                <small>Signed in</small>
                <strong>{liveAccounts}</strong>
              </div>
              <div>
                <small>Guests</small>
                <strong>{liveGuests}</strong>
              </div>
            </div>
            {dots.map((d) => (
              <div className="rank" key={d.room + ":" + d.id}>
                <span>
                  <i
                    className="dot"
                    style={d.guest ? { border: "2px solid " + playerColor(d.room, d.id) } : { background: playerColor(d.room, d.id) }}
                  />{" "}
                  {d.name}
                </span>
                <small>
                  {RIDE_NAMES[d.ride]} · {d.room}
                </small>
              </div>
            ))}
            {!dots.length && <p>No live player positions reported yet.</p>}
          </>
        )}
      </section>
    </div>
  );
}
