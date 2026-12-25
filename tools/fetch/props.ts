// Fetch fences, walls, hedges and small street furniture once (Overpass), cache to data/osm/props.json. Delete the file to refetch.
// Run: npm run data:props
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { BBOX } from "./contextBox";

const OUT = "data/osm/props.json", b = `${BBOX.s},${BBOX.w},${BBOX.n},${BBOX.e}`;
const query = `[out:json][timeout:90];
(
  nwr["barrier"](${b});
  nwr["amenity"~"^(bench|bicycle_parking|waste_basket|recycling|drinking_water|bicycle_repair_station|bicycle_rental|clock|fountain|shelter|bbq|table|lounger|vending_machine|charging_station|parking_entrance)$"](${b});
  nwr["leisure"~"^(picnic_table|outdoor_seating|fitness_station|bleachers|firepit)$"](${b});
  nwr["emergency"](${b});
  nwr["man_made"~"^(flagpole|street_cabinet|utility_pole|mast|surveillance|manhole|planter)$"](${b});
  node["highway"~"^(street_lamp|bus_stop)$"](${b});
  nwr["public_transport"](${b});
  nwr["tourism"~"^(artwork|information)$"](${b});
  nwr["historic"~"^(memorial|monument)$"](${b});
  nwr["power"~"^(pole|transformer|substation)$"](${b});
  nwr["natural"~"^(shrub|shrubbery|tree_row|stone|rock)$"](${b});
);
out geom;`;

if (!existsSync(OUT)) {
  const res = await fetch(process.env.OVERPASS_URL ?? "https://overpass-api.de/api/interpreter", {
    method: "POST", body: new URLSearchParams({ data: query }), headers: { "User-Agent": "campus-game-dev/0.1" }, signal: AbortSignal.timeout(100_000),
  });
  if (!res.ok) throw new Error(`Overpass ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const body = await res.text();
  JSON.parse(body); // some mirrors return an HTML error with status 200, never cache that
  mkdirSync("data/osm", { recursive: true });
  writeFileSync(OUT, body);
}
