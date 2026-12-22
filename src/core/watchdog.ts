import { CONFIG } from "./config";

/**
 * Calls onSilent once when nothing feeds it for limitMs. It counts ticks, not clock time: a phone that was put away or a
 * page that was busy for ten seconds wakes up with one tick due, not with the whole limit used up.
 */
export function watchdog(limitMs: number, onSilent: () => void) {
  const { watchdogTicks } = CONFIG.streaming;
  let timer: ReturnType<typeof setInterval> | undefined, ticks = 0;
  const stop = (): void => { clearInterval(timer); timer = undefined; };
  return {
    feed(): void {
      ticks = 0;
      timer ??= setInterval(() => {
        if (++ticks < watchdogTicks) return;
        stop();
        onSilent();
      }, limitMs / watchdogTicks);
    },
    stop,
  };
}

/** What the work gives, or undefined (after calling onLate) if it takes longer than limitMs. */
export function withLimit<T>(work: Promise<T>, limitMs: number, onLate?: () => void): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    const dog = watchdog(limitMs, () => { onLate?.(); resolve(undefined); });
    dog.feed();
    work.then(resolve, reject).finally(dog.stop);
  });
}
