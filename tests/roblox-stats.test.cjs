const { test, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const handler = require("../api/roblox-stats.js");
const originalFetch = global.fetch;
afterEach(() => {
  global.fetch = originalFetch;
});
function response() {
  return {
    headers: {},
    statusCode: 200,
    body: null,
    ended: false,
    setHeader(key, value) {
      this.headers[key] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
    end() {
      this.ended = true;
      return this;
    },
  };
}
test("maps partial upstream results and preserves the original carpet fields", async () => {
  global.fetch = async (url, options) => {
    assert.equal(new URL(url).hostname, "games.roblox.com");
    assert.ok(options.signal instanceof AbortSignal);
    return {
      ok: true,
      json: async () => ({
        data: [{ id: 9991421325, playing: 82, visits: 45000 }, { id: 0 }, null],
      }),
    };
  };
  const res = response();
  await handler({ method: "GET" }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.playing, 82);
  assert.deepEqual(res.body.games.carpet, { playing: 82, visits: 45000 });
  assert.equal(res.body.games.drain, null);
  assert.equal(res.headers["Access-Control-Allow-Origin"], undefined);
});
test("does not pass invalid upstream numbers to the browser", async () => {
  global.fetch = async () => ({
    ok: true,
    json: async () => ({
      data: [
        { id: 9991421325, playing: -1, visits: 50 },
        { id: 10403437074, playing: 1, visits: "10000" },
        { id: 10143340324, playing: 0, visits: 0 },
      ],
    }),
  });
  const res = response();
  await handler({ method: "GET" }, res);
  assert.equal(res.body.games.carpet, null);
  assert.equal(res.body.games.drain, null);
  assert.deepEqual(res.body.games.window, { playing: 0, visits: 0 });
});
test("rejects unsupported methods without calling upstream", async () => {
  global.fetch = () => {
    throw new Error("Should not fetch");
  };
  const res = response();
  await handler({ method: "POST" }, res);
  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.Allow, "GET, HEAD");
  assert.equal(res.headers["Cache-Control"], "no-store");
});
test("HEAD returns headers without an upstream request or body", async () => {
  global.fetch = () => {
    throw new Error("Should not fetch");
  };
  const res = response();
  await handler({ method: "HEAD" }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body, null);
  assert.equal(res.ended, true);
});
for (const [name, mock] of [
  [
    "network failure",
    async () => {
      throw new Error("internal upstream details");
    },
  ],
  [
    "timeout",
    async () => {
      throw new DOMException("timed out", "TimeoutError");
    },
  ],
  ["upstream error", async () => ({ ok: false, status: 429 })],
  [
    "malformed data",
    async () => ({ ok: true, json: async () => ({ data: "bad" }) }),
  ],
])
  test(`${name} returns a generic, uncached failure`, async () => {
    global.fetch = mock;
    const res = response();
    await handler({ method: "GET" }, res);
    assert.equal(res.statusCode, 502);
    assert.deepEqual(res.body, {
      error: "Game statistics are temporarily unavailable.",
    });
    assert.equal(res.headers["Cache-Control"], "no-store");
  });
