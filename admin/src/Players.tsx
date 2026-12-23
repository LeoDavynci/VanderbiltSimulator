import { useState, useLayoutEffect, useRef } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Search, X, ChevronLeft, ChevronRight } from "lucide-react";
import type { PlayerRow, Report } from "../../shared/admin";
import { duration, when } from "./Reports";
const clock = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Chicago",
  month: "short",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});
function Console({ log, chat }: { log: Report["log"]; chat: Report["chat"] }) {
  const box = useRef<HTMLDivElement>(null);
  const follow = useRef(true); // stay on the newest line unless the reader scrolled up
  const events = [
    ...(log ?? []).flatMap((v) =>
      [v.joined, v.left].map((at, i) =>
        at === null
          ? null
          : {
              key: v.sid + i,
              at,
              head: i ? "- left  " : "+ joined",
              body: v.name,
              tail: i ? " after " + duration((Date.parse(at) - Date.parse(v.joined)) / 1000) : "",
            },
      ),
    ),
    ...(chat ?? []).map((c, i) => ({ key: "chat" + c.at + i, at: c.at, head: c.name ? c.name + ":" : "* record", body: c.text, tail: "" })),
  ]
    .filter((e) => e !== null)
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  useLayoutEffect(() => {
    if (follow.current && box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [log, chat]);
  return (
    <section className="terminal-panel">
      <div className="line pad">
        <h2>Console</h2>
        <small>Joins, leaves, chat and records · Nashville time · latest entries, up to 30 days</small>
      </div>
      <div
        ref={box}
        className="terminal"
        role="log"
        tabIndex={0}
        aria-label="Console"
        onScroll={(e) => {
          const el = e.currentTarget;
          follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24;
        }}
      >
        {events.map((e) => (
          <div key={e.key}>
            <span>[{clock.format(new Date(e.at))}]</span> <b>{e.head}</b> {e.body}
            <span>{e.tail}</span>
          </div>
        ))}
        {(!log || !chat) && <div>Some entries are unavailable. Apply the console migrations.</div>}
        {log && chat && !events.length && <div>Nothing in this period.</div>}
      </div>
    </section>
  );
}
export function Players({
  r,
  overview,
  days,
  open,
}: {
  r: Report;
  overview: boolean;
  days: number;
  open: () => void;
}) {
  const [q, query] = useState(""),
    [page, setPage] = useState(0),
    [detail, select] = useState("");
  const [order, sort] = useState<keyof PlayerRow>("last"),
    [dir, setDir] = useState(-1);
  const online = (id: string) => r.online.includes(id);
  const rows = r.players
    .filter(
      (p) =>
        (p.name + " " + p.id).toLowerCase().includes(q.toLowerCase()) && (!overview || p.active || online(p.id)),
    )
    .sort((a, b) => {
      if (order === "last" && online(a.id) !== online(b.id)) return online(a.id) ? dir : -dir;
      const x = a[order] ?? "",
        y = b[order] ?? "";
      return dir * (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y)));
    });
  const p = r.players.find((v) => v.id === detail);
  const size = overview ? 4 : 12,
    end = Math.max(0, Math.ceil(rows.length / size) - 1),
    index = Math.min(page, end);
  const columns: [keyof PlayerRow, string][] = [
    ["name", "Display name"],
    ["last", "Last played"],
    ["active", days === 1 ? "Active today" : "Active · " + days + "d"],
    ["sessions", days === 1 ? "Sessions today" : "Sessions · " + days + "d"],
    ["lifetime", "Lifetime playtime"],
  ];
  if (!overview) columns.splice(2, 0, ["login", "Last sign-in"]);
  return (
    <>
    <section>
      <div className="line pad">
        <h2>{overview ? "Recently active accounts" : rows.length + " accounts"}</h2>
        {overview ? (
          <button onClick={open}>
            <Search size={14} /> Search players <kbd>⌘ K</kbd>
          </button>
        ) : (
          <input
            id="search"
            placeholder="Display name or account ID"
            aria-label="Search accounts"
            value={q}
            onChange={(e) => {
              query(e.target.value);
              setPage(0);
            }}
          />
        )}
      </div>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {columns.map(([k, label]) => (
                <th key={k} aria-sort={order !== k ? undefined : dir === -1 ? "descending" : "ascending"}>
                  <button
                    className="bare"
                    onClick={() => {
                      setDir(k === order ? -dir : -1);
                      sort(k);
                      setPage(0);
                    }}
                  >
                    {label}
                    {order === k ? (dir === -1 ? " ↓" : " ↑") : ""}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(index * size, index * size + size).map((v) => (
              <tr key={v.id} onClick={() => select(v.id)} className="selectable">
                <td>
                  <button className="bare">
                    <i>{v.name.slice(0, 1).toUpperCase()}</i>
                    <span className="truncate max-w-44">{v.name}</span>
                  </button>
                </td>
                <td>{online(v.id) ? <b className="green">● Online</b> : when(v.last)}</td>
                {!overview && <td>{when(v.login)}</td>}
                <td>{duration(v.active)}</td>
                <td>{v.sessions}</td>
                <td>{duration(v.lifetime)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!rows.length && <p className="pad">No matching accounts.</p>}
      {!overview && (
        <div className="line pad">
          <small>
            Page {index + 1} of {end + 1} · Times in Nashville
          </small>
          <div className="flex gap-2">
            <button disabled={!index} aria-label="Previous" onClick={() => setPage(index - 1)}>
              <ChevronLeft size={16} />
            </button>
            <button disabled={index === end} aria-label="Next" onClick={() => setPage(index + 1)}>
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
      <Dialog.Root
        open={!!p}
        onOpenChange={(v) => {
          if (!v) select("");
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="overlay" />
          {p && (
            <Dialog.Content className="modal">
              <div className="line">
                <Dialog.Title>{p.name}</Dialog.Title>
                <Dialog.Close aria-label="Close">
                  <X size={15} />
                </Dialog.Close>
              </div>
              <Dialog.Description>
                {p.id}{" "}
                {p.email && (
                  <>
                    <br />
                    {p.email}
                  </>
                )}
              </Dialog.Description>
              <div className="numbers">
                {[
                  ["Active", duration(p.active)],
                  ["Idle", duration(p.idle)],
                  ["Paused", duration(p.paused)],
                ].map(([s, n]) => (
                  <div key={s}>
                    <small>{s}</small>
                    <strong>{n}</strong>
                  </div>
                ))}
              </div>
              <p>
                {duration(p.active + p.paused + p.idle)} tracked · {p.sessions} sessions ·{" "}
                {days === 1 ? "Today" : "Last " + days + " days"}
              </p>
              <div className="line">
                Last sign-in <span>{when(p.login)}</span>
              </div>
              <div className="line">
                Last played <span>{when(p.last)}</span>
              </div>
              <div className="line">
                Last save <span>{when(p.saved ?? null)}</span>
              </div>
              {!p.last && (
                <p>{p.saved ? "Legacy save only. Session history unavailable." : "No recorded play yet."}</p>
              )}
              <div className="line">
                Lifetime estimate <span>{duration(p.lifetime)}</span>
              </div>
              <div className="line">
                Buildings discovered <span>{p.discoveries}</span>
              </div>
              <div className="line">
                Web swings <span>{p.webs}</span>
              </div>
            </Dialog.Content>
          )}
        </Dialog.Portal>
      </Dialog.Root>
    </section>
    {!overview && <Console log={r.log} chat={r.chat} />}
    </>
  );
}
