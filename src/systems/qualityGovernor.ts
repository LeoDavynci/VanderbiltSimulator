// Runtime adaptive quality system. Feeds real frame times into QualityGovernor and scales resolution/post-process
// down from the player's chosen baseline when sustained frame times exceed target. Disable via ?govern=0.
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import type { Quality } from "./quality";
import { type GovernorRung, governorLadder, QualityGovernor } from "./qualityGovernorMath";
import type { Style } from "./realismMath";

export interface GovernorHost {
  readonly frameMs: number;
  readonly paused: boolean;
  readonly idle: boolean;
  readonly resting?: boolean;
  readonly effectiveFpsCap?: number;
  preparing(): boolean;
  covered(): boolean;
}

export class QualityGovernorSystem implements System {
  readonly enabled: boolean;
  readonly runWhenPaused = true;
  readonly runWhilePreparing = true;
  private ladder: GovernorRung[] = [{ scaling: 1, post: false }];
  private style: Style = "storybook";
  private basePixelated = false;
  private governor: QualityGovernor;

  constructor(private readonly host: GovernorHost, private readonly quality: Quality, urlSearch = location.search) {
    const param = new URLSearchParams(urlSearch).get("govern");
    this.enabled = CONFIG.quality.governor.enabled && param !== "0";
    this.governor = this.makeGovernor();
  }

  get level(): number { return this.governor.level; }
  get lastPaceMs(): number { return this.governor.lastPaceMs; }
  get rungs(): readonly GovernorRung[] { return this.ladder; }

  /** Rebuild the rung ladder from the player's current baseline settings and return to rung 0. Caller should apply rung 0 first. */
  setBase(baseScaling: number, basePost: boolean, style: Style): void {
    this.style = style;
    this.basePixelated = style === "storybook" && CONFIG.pixel.enabled && baseScaling > 1;
    this.ladder = governorLadder(baseScaling, basePost);
    this.governor = this.makeGovernor();
  }

  update(_dt: number): void {
    if (!this.enabled) return;
    const cap = this.host.effectiveFpsCap ?? 0;
    const cappedBelowTarget = cap > 0 && cap < 1000 / CONFIG.quality.governor.goalMs;
    if (this.host.paused || this.host.idle || this.host.resting || cappedBelowTarget || this.host.preparing() || this.host.covered()) {
      this.governor.pause(CONFIG.quality.governor.hitchPauseMs, true);
      return;
    }
    this.governor.frame(this.host.frameMs);
  }

  private makeGovernor(): QualityGovernor {
    return new QualityGovernor({
      rungs: this.ladder.length,
      start: 0,
      apply: (level) => {
        const rung = this.ladder[level];
        if (!rung) return;
        this.quality.applyScale(rung.scaling, rung.post, this.style, this.basePixelated);
      },
    });
  }
}
