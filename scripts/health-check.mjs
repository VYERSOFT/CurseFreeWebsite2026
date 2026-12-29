import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";

const origin = "https://www.cursefreestudios.com";

async function check(name, url, validate) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await fetch(url, {
        redirect: "manual",
        signal: AbortSignal.timeout(12000),
        headers: { "User-Agent": "CurseFreeStudiosHealthCheck/1.0" },
      });
      await validate(response);
      console.log(`PASS ${name}`);
      return;
    } catch (error) {
      if (attempt === 3) throw new Error(`${name}: ${error.message}`);
      await delay(5000);
    }
  }
}

function permanentRedirect(destination) {
  return async (response) => {
    await response.arrayBuffer();
    assert.equal(response.status, 308, "expected a permanent 308 redirect");
    assert.equal(new URL(response.headers.get("location"), response.url).href, destination);
  };
}

const results = await Promise.allSettled([
  check("Homepage and security headers", `${origin}/`, async (response) => {
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type") || "", /text\/html/);
    const html = await response.text();
    assert.match(html, /<title>Curse Free Studios/);
    assert.match(html, /rel="canonical"\s+href="https:\/\/www\.cursefreestudios\.com\/"/);
    const csp = response.headers.get("content-security-policy") || "";
    assert.ok(csp.includes("default-src 'none'"));
    assert.ok(csp.includes("frame-ancestors 'none'"));
    assert.ok(!csp.includes("'unsafe-inline'") && !csp.includes("'unsafe-eval'"));
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    assert.equal(response.headers.get("x-frame-options"), "DENY");
    assert.match(response.headers.get("strict-transport-security") || "", /max-age=\d+/);
  }),
  check("Roblox statistics", `${origin}/api/roblox-stats`, async (response) => {
    assert.equal(response.status, 200);
    const { games } = await response.json();
    assert.ok(games && typeof games === "object" && !Array.isArray(games));
    const available = Object.values(games).filter((game) => game !== null);
    assert.ok(available.length > 0, "no game statistics available");
    for (const game of available) {
      assert.ok(Number.isSafeInteger(game.playing) && game.playing >= 0);
      assert.ok(Number.isSafeInteger(game.visits) && game.visits >= 0);
    }
  }),
  check("Apex domain redirect", "https://cursefreestudios.com/games/drain-simulator/?source=health-check",
    permanentRedirect(`${origin}/games/drain-simulator/?source=health-check`)),
  check("Vercel alias redirect", "https://curse-free-website2026.vercel.app/games/drain-simulator/?source=health-check",
    permanentRedirect(`${origin}/games/drain-simulator/?source=health-check`)),
  check("Homepage index redirect", `${origin}/index.html?source=health-check`,
    permanentRedirect(`${origin}/?source=health-check`)),
  check("Nested index redirect", `${origin}/games/drain-simulator/index.html?source=health-check`,
    permanentRedirect(`${origin}/games/drain-simulator/?source=health-check`)),
]);

for (const result of results) {
  if (result.status === "rejected") {
    console.error(`FAIL ${result.reason.message}`);
    process.exitCode = 1;
  }
}
