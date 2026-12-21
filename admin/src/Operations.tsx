import { useState } from "react";
import { controls, moderation, type Action, type Command, type Report } from "../../shared/admin";
import { preview, send } from "./api";
import { when } from "./Reports";

export function Operations({
  r,
  tab,
  initial,
  refresh,
}: {
  r: Report;
  tab: string;
  initial: string;
  refresh: () => void;
}) {
  const mod = tab === "Moderation",
    announce = tab === "Announcements";
  const [target, setTarget] = useState(mod ? initial : r.rooms[0] || "");
  const [action, setAction] = useState<Action>(mod ? "Kick" : announce ? "Announcement" : "Weather");
  const [value, setValue] = useState(""),
    [reason, setReason] = useState(""),
    [minutes, setMinutes] = useState(15);
  const [review, confirm] = useState<Command>(),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const choices =
    action === "Weather"
      ? ["clear", "cloudy", "fog", "snow", "rain", "auto"]
      : action === "Time"
        ? Array.from({ length: 24 }, (_, i) => String(i))
        : ["Enabled", "Disabled"];
  const current = r.players.find((p) => p.id === target);
  const guest = target.startsWith("guest:");
  const label = current ? current.name + " · " + current.id.slice(0, 8) : target;
  const timed = !announce && !["Kick", "Unmute", "Unban"].includes(action);
  async function execute() {
    if (!review || busy || preview) return;
    setBusy(true);
    try {
      const result = await send(review);
      setMessage(action + " · " + result.status);
      refresh();
      setReason("");
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      confirm(undefined);
      setBusy(false);
    }
  }
  return (
    <div className="split">
      <section className="panel">
        <h2>{mod ? "Player action" : announce ? "Room announcement" : "Room settings"}</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setMessage("");
            confirm({ id: crypto.randomUUID(), action, target, minutes, reason, value: mod ? "" : value });
          }}
        >
          <fieldset disabled={!!review}>
            <label>
              {mod ? "Account or guest connection" : "Target room"}
              <select
                required
                value={target}
                onChange={(e) => {
                  setTarget(e.target.value);
                  if (mod) setAction("Kick");
                }}
              >
                <option value="">Select a target</option>
                {mod ? (
                  <>
                    {r.guests.map((g) => (
                      <option key={g} value={g}>
                        Guest · {g.split(":")[1]} · {g.slice(-6)}
                      </option>
                    ))}
                    {r.players.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} · {p.id.slice(0, 8)}
                      </option>
                    ))}
                  </>
                ) : (
                  r.rooms.map((s) => <option key={s}>{s}</option>)
                )}
              </select>
            </label>
            {current && (
              <small>
                {current.muted ? "Muted until " + when(current.muted) + " " : ""}
                {current.banned ? "Banned until " + when(current.banned) : ""}
              </small>
            )}
            {!announce && (
              <label>
                Action
                <select
                  value={action}
                  onChange={(e) => {
                    setAction(e.target.value as Action);
                    setValue("");
                  }}
                >
                  {(mod ? moderation : controls.slice(1))
                    .filter((v) => !guest || !["Ban", "Unban"].includes(v))
                    .map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                </select>
              </label>
            )}
            {announce ? (
              <label>
                Message
                <textarea required maxLength={200} value={value} onChange={(e) => setValue(e.target.value)} />
              </label>
            ) : (
              !mod && (
                <label>
                  {action === "Time" ? "Game hour (0–23)" : "Setting"}
                  <select required value={value} onChange={(e) => setValue(e.target.value)}>
                    <option value="">Choose a value</option>
                    {choices.map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
              )
            )}
            {timed && (
              <label>
                Duration
                <select value={minutes} onChange={(e) => setMinutes(+e.target.value)}>
                  {[5, 15, 30, 60, 1440].map((n) => (
                    <option value={n} key={n}>
                      {n < 60 ? n + " minutes" : n / 60 + " hours"}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label>
              Reason for audit log
              <input maxLength={180} required value={reason} onChange={(e) => setReason(e.target.value)} />
            </label>
            <button className="primary" disabled={!reason.trim() || !target}>
              Review action
            </button>
          </fieldset>
        </form>
        {message && <p role="status">{message}</p>}
      </section>
      <section className="panel">
        <h2>Review</h2>
        {!review ? (
          <p>
            {mod
              ? "Account restrictions apply across rooms. Guest actions last only for this connection."
              : "Only the selected room is affected. Temporary settings reset when everyone leaves."}
          </p>
        ) : (
          <>
            <p>
              {action} · {label} {timed ? " · " + minutes + " min" : ""}
            </p>
            <h2>{review.value}</h2>
            <p>{review.reason}</p>
            <p>
              {mod
                ? guest
                  ? "One connection"
                  : "All connections for this account"
                : (r.counts?.[target] ?? 0) + " online in " + target}
            </p>
            <div className="flex gap-3">
              <button disabled={busy} onClick={() => confirm(undefined)}>
                Cancel
              </button>
              <button className="primary" disabled={busy || preview} onClick={execute}>
                {busy ? "Sending…" : "Confirm"}
              </button>
            </div>
          </>
        )}
        {preview && <p className="gold">Demo only. No commands will be sent.</p>}
      </section>
      {mod && (
        <section className="panel md:col-span-2">
          <h2>Recent chat</h2>
          {r.chat.map((c, i) => (
            <div className="line rank" key={i}>
              <div>
                <b>{c.name}</b> · {c.message}
                <br />
                <small>{when(c.sent_at)}</small>
              </div>
              <button
                disabled={!!review || !r.players.some((p) => p.id === c.user_id)}
                onClick={() => {
                  setTarget(c.user_id);
                  setAction("Mute");
                }}
              >
                Select
              </button>
            </div>
          ))}
          {!r.chat.length && <p>No recent messages.</p>}
        </section>
      )}
    </div>
  );
}
