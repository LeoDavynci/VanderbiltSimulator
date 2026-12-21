import { test } from "node:test";
import assert from "node:assert/strict";
import { readSaves } from "../local-saves";

test("local dashboard separates missing saves, protects metadata and isolates relay credentials", async () => {
  const result = await readSaves("sb_secret_fixture", async (input, init) => {
    const url = new URL(String(input));
    const headers = new Headers(init?.headers);
    if (url.pathname === "/status") {
      assert.equal(headers.has("apikey"), false);
      assert.equal(headers.has("authorization"), false);
      return new Response(null, { status: 503 });
    }
    assert.equal(headers.get("apikey"), "sb_secret_fixture");
    if (url.pathname === "/auth/v1/admin/users")
      return Response.json({
        users: [
          { id: "12345678-private", email: "private@example.invalid", user_metadata: { name: "Student" } },
          { id: "87654321-private", user_metadata: { name: "Student" } },
        ],
      });
    return Response.json([
      {
        user_id: "12345678-private",
        time_played_sec: 60,
        discovered: ["private"],
        golden_squirrels: [],
        webs_swung: 2,
        distance_m: 100,
      },
    ]);
  });
  assert.equal(result.lobby, null);
  assert.deepEqual(
    result.players.map((p) => p.lifetime),
    [60, null],
  );
  assert.equal(result.players[0].discoveries, 1);
  assert.ok(!JSON.stringify(result).includes("private"));
});

test("failed Supabase reads never fall back to sample data", async () => {
  await assert.rejects(
    readSaves("sb_secret_fixture", async () => new Response(null, { status: 401 })),
    /Read failed/,
  );
});
