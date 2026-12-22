import { describe, expect, it, vi } from "vitest";
import { suggestionInput } from "../../shared/suggestionInput";
import { sendSuggestion } from "../../src/core/suggestions";
import { CONFIG } from "../../src/core/config";

const good = { email: " Me@Example.com ", building: " Rand ", message: " More benches please " };

describe("suggestion form", () => {
  it("cleans a good entry", () => {
    expect(suggestionInput(good, CONFIG.suggestion)).toEqual({ ok: true, value: { email: "me@example.com", building: "Rand", message: "More benches please" } });
  });
  it("rejects a bad email, an empty message and long text", () => {
    for (const bad of [{ ...good, email: "nope" }, { ...good, message: "  " }, { ...good, message: "x".repeat(CONFIG.suggestion.messageMax + 1) }, { ...good, building: "x".repeat(CONFIG.suggestion.buildingMax + 1) }])
      expect(suggestionInput(bad, CONFIG.suggestion).ok).toBe(false);
  });
  it("posts the cleaned entry and reports failures", async () => {
    const post = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    expect(await sendSuggestion(good, post)).toEqual({ ok: true });
    expect(JSON.parse(post.mock.calls[0]![1].body)).toEqual({ email: "me@example.com", building: "Rand", message: "More benches please" });
    expect((await sendSuggestion(good, vi.fn().mockResolvedValue(new Response("too many suggestions", { status: 400 })))).ok).toBe(false);
    expect((await sendSuggestion(good, vi.fn().mockRejectedValue(new Error("offline")))).ok).toBe(false);
    expect((await sendSuggestion({ ...good, email: "x" }, post)).ok).toBe(false);
    expect(post).toHaveBeenCalledTimes(1);
  });
});
