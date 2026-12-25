import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { EventBus } from "../../src/core/events";
import { defaultSave } from "../../src/core/save";
import { Wallet } from "../../src/systems/wallet";

describe("Commodore Cash", () => {
  it("pays what is earned, and the daily bonus once a day while playing", () => {
    const events = new EventBus(), save = defaultSave(), pay = CONFIG.cash.pay;
    let playing = false, now = new Date("2026-12-25T18:00Z");
    const shown: number[] = [];
    events.on("cash", ({ balance }) => shown.push(balance));
    const wallet = new Wallet(events, save, () => playing, () => {}, () => now);
    wallet.update(CONFIG.cash.minuteSec);
    expect(save.cash).toBeUndefined();
    playing = true;
    wallet.update(0);
    wallet.update(0);
    expect(save.cash).toBe(pay.daily);
    events.emit("earn", { kind: "quest" });
    now = new Date("2026-12-26T18:00Z");
    wallet.update(0);
    expect(save.cash).toBe(2 * pay.daily + pay.quest);
    expect(shown).toEqual([0, pay.daily, pay.daily + pay.quest, 2 * pay.daily + pay.quest]);
  });

  it("pays for each minute played, and spends only what there is", () => {
    const save = defaultSave(), pay = CONFIG.cash.pay;
    const wallet = new Wallet(new EventBus(), save, () => true, () => {});
    wallet.update(CONFIG.cash.minuteSec - 1);
    expect(save.cash).toBe(pay.daily);
    wallet.update(1);
    expect(save.cash).toBe(pay.daily + pay.minute);
    expect(wallet.spend(wallet.balance + 1)).toBe(false);
    expect(wallet.spend(wallet.balance)).toBe(true);
    expect(save.cash).toBe(0);
  });
});
