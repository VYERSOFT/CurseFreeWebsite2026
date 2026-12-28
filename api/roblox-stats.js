const GAMES = {
  carpet: "9991421325",
  drain: "10403437074",
  window: "10143340324",
  fitcheck: "5836185226",
  titan: "10768426931",
  dressmaker: "10768378034",
  barber: "10771607144",
};

module.exports = async function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    res.setHeader("Cache-Control", "no-store");
    return res.status(405).json({ error: "Method not allowed" });
  }
  res.setHeader(
    "Cache-Control",
    "public, max-age=0, s-maxage=60, stale-while-revalidate=120",
  );
  if (req.method === "HEAD") return res.status(200).end();

  try {
    const universeIds = Object.values(GAMES).join(",");
    const r = await fetch(
      `https://games.roblox.com/v1/games?universeIds=${universeIds}`,
      {
        signal: AbortSignal.timeout(4500),
        headers: { Accept: "application/json" },
        redirect: "error",
      },
    );
    if (!r.ok) throw new Error(`Roblox API ${r.status}`);
    const json = await r.json();
    if (!Array.isArray(json.data))
      throw new Error("Invalid Roblox API response");

    // Roblox can return an id: 0 placeholder when a single universe is
    // moderated or otherwise unavailable. Keep the other games usable instead
    // of failing the entire response because one requested id is missing.
    const byId = new Map(
      json.data
        .filter((game) => game && Number.isSafeInteger(game.id))
        .map((game) => [String(game.id), game]),
    );
    const games = Object.fromEntries(
      Object.entries(GAMES).map(([key, id]) => {
        const game = byId.get(id);
        const valid =
          game &&
          Number.isSafeInteger(game.playing) &&
          game.playing >= 0 &&
          Number.isSafeInteger(game.visits) &&
          game.visits >= 0;
        return [
          key,
          valid ? { playing: game.playing, visits: game.visits } : null,
        ];
      }),
    );

    // Preserve the original top-level Carpet Cleaning fields for compatibility.
    res
      .status(200)
      .json({ ...(games.carpet || { playing: null, visits: null }), games });
  } catch {
    res.setHeader("Cache-Control", "no-store");
    res
      .status(502)
      .json({ error: "Game statistics are temporarily unavailable." });
  }
};
