import { CONFIG } from "../../src/core/config";
import { aldeanPoint, levels } from "../../src/world/aldeanInterior";
import type { Walker } from "../../src/player/walker";
import type { BuildingAccess } from "../../src/systems/buildingAccess";
import { openGame } from "./openGame";

const { page, errors, close } = await openGame();
try {
  await page.evaluate(async id => {
    const w = window as unknown as { buildingAccess: BuildingAccess; walker: Walker };
    await w.buildingAccess.preload(id);
    if (!w.buildingAccess.visit(id)) throw Error("No Aldean interior");
    document.getElementById("ui")!.style.display = "none";
    w.walker.avatarView.setVisible(false);
    w.walker.avatarView.setVisible = () => {};
  }, CONFIG.aldean.buildingId);
  for (const [name, floor, x, b, tx, tb] of [
    ["street",0,9,19,7,30],["tractor",1,7.4,4,7.2,10],["loft",2,10,11,1,16],
    ["deck",3,10,10,6,0],["stage",3,8,21,8,31],
  ] as const) {
    const y = CONFIG.aldean.elevation + levels[floor]!, [a,c] = aldeanPoint(x,b), [d,e] = aldeanPoint(tx,tb);
    await page.evaluate(({a,c,d,e,y}) => {
      const { walker } = window as unknown as { walker: Walker };
      walker.placeAt(a,y,c,Math.atan2(d-a,e-c));
      walker.setFixedView({pos:[a,y+1.7,c],target:[d,y+1.85,e]});
    }, {a,c,d,e,y});
    await page.waitForTimeout(600);
    await page.locator("#game").screenshot({path:"tests/e2e/out/aldean-"+name+".png"});
  }
  if (errors.length) throw Error(errors.join("\n"));
} finally { await close(); }
