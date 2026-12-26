// npx tsx tools/ready/register.ts <anchors.json>
import { readFileSync } from "node:fs";
import { registerReady } from "./registration";

const file = process.argv[2];
if (!file) throw new Error("usage: register.ts <anchors.json>");
const { fit, check } = JSON.parse(readFileSync(file, "utf8"));
console.log(JSON.stringify(registerReady(fit, check), null, 2));
