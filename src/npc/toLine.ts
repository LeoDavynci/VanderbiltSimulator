import type { Reply, Turn } from "./dialogue/types";

/** A credited line comes from a campus feed. An empty replies list ends the topic. */
export interface Line { text: string; replies: readonly Reply[]; credit?: string }

export const toLine = (t: string | Turn): Line => (typeof t === "string" ? { text: t, replies: [] } : { text: t[0], replies: [t[1], t[2]] });
