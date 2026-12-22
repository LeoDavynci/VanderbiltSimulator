// Run: npx tsx moderation.test.mjs  (or node --experimental-strip-types)
import { censor, strike } from "./src/moderation.ts";
import assert from "node:assert";
assert.equal(censor("hello friend, go Commodores").flagged, false);
assert.equal(censor("Scunthorpe and class assignment").flagged, false); // no Scunthorpe problem
const r = censor("you are a f.u.c.k.i.n.g idiot"); assert.ok(r.flagged && !r.text.includes("f.u.c")); 
assert.ok(censor("sh1t").flagged && censor("fuuuuck").flagged);
const rec = { strikes: [], mutedUntil: 0 };
assert.ok(!strike(rec, 0) && !strike(rec, 1000) && strike(rec, 2000)); // third strike mutes
assert.ok(strike(rec, 3000)); // still muted
console.log("ok");
