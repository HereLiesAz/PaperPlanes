// Run: node --test worker.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.js";

const env = { GH_REPO: "o/r", GH_TOKEN: "t", ACCESS_KEY: "k" };
const call = (url, init = {}, withEnv = env) => worker.fetch(new Request("https://w" + url, init), withEnv, {});
const auth = { Authorization: "Bearer k" };

test("refuses requests without the right key, and everything when none is set", async () => {
  assert.equal((await call("/api")).status, 401);
  assert.equal((await call("/api", { headers: { Authorization: "Bearer x" } })).status, 401);
  assert.equal((await call("/api", { headers: auth }, { GH_REPO: "o/r", GH_TOKEN: "t" })).status, 401);
});

test("reads only artifacts and writes only into inbox/", async (t) => {
  // GitHub would answer, so a 404 or 400 here can only be the Worker refusing.
  const upstream = t.mock.method(globalThis, "fetch", async () => Response.json({ content: "" }));
  assert.equal((await call("/api?file=worker.js", { headers: auth })).status, 404);
  for (const path of ["worker.js", "inbox/../worker.js", "inbox/a/b", "inbox/.."]) {
    const res = await call("/api", { method: "POST", headers: auth, body: JSON.stringify({ path }) });
    assert.equal(res.status, 400, path);
  }
  assert.equal(upstream.mock.callCount(), 0);
});
