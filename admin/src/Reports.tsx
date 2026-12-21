import { useState, useEffect } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowUpRight, Activity, Users, Timer, UserRoundPlus } from "lucide-react";
import { can, type Report, type Pair, type Audience } from "../../shared/admin";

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
          <p>
            Opted-in multiplayer only. A returning browser first played before the selected period.
            Clearing storage, changing browsers or signing in can count one person more than once.
            Visits without storage count toward sessions only.
          </p>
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
      <AudiencePanel data={r.audience} />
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
                      <stop stopColor="#e7bf79" stopOpacity={0.29} />
                      <stop offset="1" stopColor="#e7bf79" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="#303136" />
                  <XAxis
                    dataKey="label"
                    minTickGap={32}
                    axisLine={false}
                    tickLine={false}
                    fontSize={11}
                    tick={{ fill: "#aaa" }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    fontSize={11}
                    tick={{ fill: "#aaa" }}
                  />
                  <Tooltip
                    contentStyle={{ background: "#1b1c20", border: "1px solid #464748", borderRadius: 8 }}
                  />
                  <Area
                    type="linear"
                    dataKey="players"
                    isAnimationActive={false}
                    strokeWidth={2}
                    stroke="#e8c587"
                    fill="url(#gold)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
          <small>{days === 1 ? "Hourly" : "Daily"} peaks · Nashville time</small>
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
      {!can(r.role, "profiles") && <Retention r={r} />}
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
export function CampusMap({ r }: { r: Report }) {
  const [map, setMap] = useState<Campus>(),
    [focus, setFocus] = useState(""),
    [error, setError] = useState(false);
  const [search, setSearch] = useState("");
  const load = () => import("./campus.json").then((m) => setMap(m.default as Campus)).catch(() => setError(true));
  useEffect(() => {
    void load();
  }, []);
  const selected = r.visits.find(([n]) => n === focus) ?? r.visits[0];
  const peak = r.visits[0]?.[1] || 1;
  return (
    <div className="split map">
      <section className="panel">
        <div className="line">
          <h2>Visits by building</h2>
          <span className="gold">{selected?.join(" · ")}</span>
        </div>
        <svg viewBox="-1750 -1540 3050 2750" aria-label="Vanderbilt building visit heatmap" className="campus">
          <defs>
            <radialGradient id="heat">
              <stop stopColor="#ffcf74" />
              <stop offset="1" stopColor="#ffad38" stopOpacity="0" />
            </radialGradient>
          </defs>
          <path d={map?.roads} fill="none" stroke="#42454a" strokeWidth="8" />
          <path d={map?.buildings} fill="#55575e" />
          {r.visits.map(([label, n]) => {
            const xy = map?.locations[label];
            return (
              xy && (
                <circle
                  key={label}
                  cx={xy[0]}
                  cy={xy[1]}
                  fill="url(#heat)"
                  stroke={label === selected?.[0] ? "#fff" : "none"}
                  strokeWidth="5"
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
        </svg>
        {error && <p>Map unavailable. Counts are still listed.</p>}
        <small>© OpenStreetMap contributors · Daily counts below five are hidden.</small>
      </section>
      <section className="panel">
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
            <button className="rank" key={s} onClick={() => setFocus(s)}>
              {s}
              <b>{n}</b>
            </button>
          ))}
        {!r.visits.length && <p>No reportable visits.</p>}
      </section>
    </div>
  );
}
