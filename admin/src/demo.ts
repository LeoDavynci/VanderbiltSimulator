import type { Pair, PlayerRow, Report } from "../../shared/admin";
const names = [
  "Magnolia",
  "AnchorDown",
  "QuadRunner",
  "OakLeaf",
  "Cumberland",
  "LawnWalker",
  "GoldFinch",
  "Commodore",
  "Starling",
  "Maple",
  "Sycamore",
  "Blackbird",
];
const locations = [
  "Commons Center",
  "Furman Hall",
  "Kirkland Hall",
  "Stevenson Center Complex",
  "Rand Hall",
  "Sarratt Student Center",
  "Kissam Center",
  "Alumni Hall",
];
const iso = (minutes: number) => new Date(Date.now() - 60000 * minutes).toISOString();
const id = (i: number) => i.toString(16).padStart(8, "0") + "-1234-4abc-abcd-123456789000";
export function demo(days: number, room: string): Report {
  const n = days === 1 ? 86 : days === 7 ? 208 : 372;
  const count = room === "commons" ? Math.round(n * 0.28) : room === "lobby" ? Math.round(n * 0.92) : n;
  const live = room === "commons" ? 3 : room === "lobby" ? 9 : 12;
  const players: PlayerRow[] = Array.from({ length: 392 }, (_, i) => {
    const name = names[i % 12] + (i < 12 ? "" : " " + (i + 1));
    const active =
      i < count ? ([2772, 1264, 756, 548][i] ?? 103 + ((i * 7919) % 3202)) * Math.ceil(days ** 0.43) : 0;
    return {
      id: id(i + 1),
      name,
      email: name.replace(" ", "") + "@example.invalid",
      saved: i < 384 ? iso(i * 20) : undefined,
      last: i < 372 ? iso(i < live ? 0 : i < count ? i * 2 : i * 1440) : null,
      login: iso(i * 34 + 126),
      active,
      sessions: active ? Math.ceil(active / 1250) : 0,
      idle: Math.floor(active * 0.14),
      paused: Math.floor(active * 0.07),
      lifetime: i < 384 ? active + Math.max(0, 27000 - i * 100) + (i % 4) * 1300 : 0,
      discoveries: i < 384 ? 31 + (i % 25) : 0,
      webs: i < 384 ? (i * 23) % 588 : 0,
    };
  });
  const pairs = (labels: string[], vals: number[]): Pair[] =>
    labels.map((l, i) => [l, Math.round((vals[i] * count) / 86)]);
  const hourly = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago", month: "short", day: "2-digit", hour: "numeric",
  });
  const trend: Pair[] =
    days === 1
      ? [8, 6, 5, 4, 2, 2, 3, 5, 8, 12, 10, 11, 17, 23, 19, 32, 28, 22, 17].map((v, i) => [
          i === 0 ? "12 AM" : i < 12 ? i + " AM" : (i % 12 || 12) + " PM",
          Math.round((v * live) / 12),
        ])
      : days === 7
      ? Array.from({ length: 168 }, (_, i): Pair => [
          hourly.format(new Date(iso((167 - i) * 60))),
          Math.round(((18 + ((i * 17) % 22)) * live) / 12),
        ])
      : Array.from({ length: days }, (_, i) => [
          iso((days - i - 1) * 1440).slice(5, 10),
          Math.round(((18 + ((i * 17) % 22)) * live) / 12),
        ]);
  return {
    at: new Date().toISOString(),
    rooms: ["lobby", "commons"],
    counts: { lobby: 12, commons: 5 },
    players,
    online: players.slice(0, live).map((p) => p.id),
    guests: Array.from(
      { length: room === "commons" ? 2 : room === "lobby" ? 3 : 5 },
      (_, i) => "guest:" + (room || "lobby") + ":" + id(i + 601),
    ),
    log: players.slice(0, live).map((p, i) => ({
      sid: p.id.slice(4, 8),
      name: i % 4 === 3 ? "Commodore" + (2000 + i) : p.name,
      guest: i % 4 === 3,
      joined: iso(5 + i * 7),
      left: i % 3 ? iso(1 + i * 2) : null,
    })),
    chat: [
      { at: iso(3), name: "", text: "AnchorDown set a new 100 m dash record: 11.84 s", guest: true },
      { at: iso(2), name: "Magnolia", text: "meet at Rand?", guest: false },
      { at: iso(1), name: "Commodore0417", text: "omw", guest: true },
    ],
    live: [
      { id: 1, name: "Magnolia", x: 18, z: -22, room: "lobby", guest: false, ride: 0 as const },
      { id: 2, name: "AnchorDown", x: -120, z: -180, room: "lobby", guest: false, ride: 2 as const },
      { id: 3, name: "Commodore0417", x: 210, z: -310, room: "lobby", guest: true, ride: 1 as const },
      { id: 4, name: "QuadRunner", x: 485, z: -700, room: "commons", guest: false, ride: 0 as const },
      { id: 5, name: "Commodore8812", x: 525, z: -745, room: "commons", guest: true, ride: 0 as const },
      { id: 6, name: "OakLeaf", x: 460, z: -680, room: "commons", guest: false, ride: 1 as const },
      { id: 7, name: "Cumberland", x: -240, z: 45, room: "lobby", guest: false, ride: 0 as const },
      { id: 8, name: "Commodore2290", x: -95, z: -420, room: "lobby", guest: true, ride: 2 as const },
      { id: 9, name: "LawnWalker", x: 90, z: -145, room: "lobby", guest: false, ride: 3 as const },
      { id: 10, name: "GoldFinch", x: 315, z: -510, room: "lobby", guest: false, ride: 0 as const },
      { id: 11, name: "Commodore5031", x: -340, z: -290, room: "lobby", guest: true, ride: 0 as const },
      { id: 12, name: "Starling", x: 45, z: 95, room: "lobby", guest: false, ride: 0 as const },
    ].filter((d) => !room || d.room === room),
    audience: {
      accounts: 382,
      guests: 154,
      windows: [
        { days: 1, accounts: 86, guests: 32, fresh: 30, returning: 88, average: 1224, guestStats: { fresh: 19, returning: 13, sessions: 48, seconds: 36960, average: 770 } },
        { days: 7, accounts: 208, guests: 83, fresh: 106, returning: 185, average: 1160, guestStats: { fresh: 62, returning: 21, sessions: 152, seconds: 140600, average: 925 } },
        { days: 30, accounts: 372, guests: 148, fresh: 355, returning: 165, average: 1105, guestStats: { fresh: 103, returning: 45, sessions: 387, seconds: 340560, average: 880 } },
      ],
    },
    totals: {
      unique: count,
      first: Math.round(count * 0.28),
      guestSessions: Math.round(count * 0.44),
      median: 1122,
      day: 86,
      week: 208,
      month: 372,
    },
    trend,
    visits: pairs(locations, [74, 56, 42, 39, 29, 25, 16, 9]),
    usage: [
      ...pairs(
        [
          "Transport · Walk",
          "Transport · Bike",
          "Transport · Scooter",
          "Transport · Car",
          "Ability · Web swing",
          "Ability · Meteor",
          "Ability · Snowballs",
          "Discovery · Commons Center",
          "Discovery · Furman Hall",
          "Browser · Safari",
          "Browser · Chrome",
          "Device · Desktop",
          "Device · Mobile",
          "Exit · Central",
          "Exit · Commons",
        ],
        [218, 106, 81, 19, 120, 82, 55, 31, 18, 54, 70, 95, 29, 56, 18],
      ),
      ...pairs(
        [
          "Cell · 0,0",
          "Cell · 1,-2",
          "Cell · 2,-4",
          "Cell · 4,-8",
          "Cell · 8,-14",
          "Cell · 12,-19",
          "Cell · 16,-24",
          "Cell · 20,-29",
          "Cell · 21,-28",
          "Cell · 19,-30",
          "Cell · -2,-4",
          "Cell · -5,-7",
          "Cell · -8,-10",
          "Cell · -3,-1",
          "Cell · -1,2",
          "Cell · 3,-1",
          "Cell · 5,-2",
          "Cell · 1,1",
        ],
        [46, 38, 29, 24, 18, 22, 31, 58, 41, 27, 34, 28, 19, 32, 16, 26, 15, 29],
      ),
      ["Median FPS", 57],
    ],
    cohorts: Array.from({ length: 12 }, (_, i) => ({
      date: iso((i + 1) * 1440).slice(0, 10),
      size: 20 + i,
      d1: 10 + (i % 4),
      d7: i < 6 ? null : 5 + (i % 3),
    })),
  };
}
