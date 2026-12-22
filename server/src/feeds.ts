// Holds the day's digest for every player. The cron trigger in wrangler.toml calls /refresh.
import { EMPTY_DIGEST, type Digest } from "../../src/net/news";
import { gather } from "./news";

const STALE_MS = 36 * 3600_000, RETRY_MS = 3600_000;

/** One object holds the digest. /refresh is for the cron trigger; anything else reads, gathering first if there is nothing recent. */
export class Feeds implements DurableObject {
  private tried = 0;
  constructor(private state: DurableObjectState) {}

  async fetch(req: Request): Promise<Response> {
    let digest = await this.state.storage.get<Digest>("digest");
    const stale = !digest || !(Date.now() - Date.parse(digest.updated) < STALE_MS) || !digest.hustler.length || !digest.vunews.length; // a source that has never answered is tried again
    // A player's request never hammers the sites: one try an hour while they are failing.
    if (new URL(req.url).pathname === "/refresh" || (stale && Date.now() - this.tried > RETRY_MS)) {
      this.tried = Date.now();
      digest = await gather(digest);
      await this.state.storage.put("digest", digest);
    }
    return Response.json(digest ?? EMPTY_DIGEST);
  }
}
