// Run: npx tsx tools/ready/matchElevators.ts <slug>
// Prints the elevators of shared/interiors/<slug>Floor*.ts joined between floors, to paste into the plan. Check them against the drawings.
import { readdirSync } from "node:fs";
import { resolve } from "node:path";
import { matchElevators, type ElevatorFloor } from "./elevators";

const slug = process.argv[2], folder = resolve("shared/interiors");
if (!slug) throw new Error("usage: matchElevators.ts <slug>");
const floors: ElevatorFloor[] = [];
for (const file of readdirSync(folder)) {
  const id = file.startsWith(`${slug}Floor`) && file.endsWith(".ts") ? file.slice(slug.length + 5, -3) : "";
  if (!id) continue;
  const { FLOOR, ELEVATORS } = await import(resolve(folder, file));
  if (!ELEVATORS) console.log(`floor ${id}: run tools/ready/elevators.py and toPlanFloor.ts again`);
  else if (!FLOOR.frame) console.log(`floor ${id}: not lined up with the building, convert it with --anchors`);
  else floors.push({ id, frame: FLOOR.frame, elevators: ELEVATORS });
}
floors.sort((p, q) => (p.id === "B" ? -1 : q.id === "B" ? 1 : p.id.localeCompare(q.id)));
const { elevators, left } = matchElevators(floors);
console.log(`elevators: ${JSON.stringify(elevators, null, 2)},`);
for (const line of left) console.log("left out:", line);
