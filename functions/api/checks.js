const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "Content-Type": "application/json" } });

export async function onRequest({ request, env }) {
  if ((request.headers.get("Authorization") || "") !== `Bearer ${env.API_KEY}`) return json({ error: "unauthorised" }, 401);
  const url = new URL(request.url);

  if (request.method === "GET") {
    const { results } = await env.DB.prepare("SELECT * FROM checks ORDER BY ts DESC LIMIT 1000").all();
    return json(results);
  }
  if (request.method === "POST") {
    const b = await request.json();
    if (!b.reg || !Array.isArray(b.items)) return json({ error: "bad request" }, 400);
    await env.DB.prepare("INSERT INTO checks (ts, reg, drv, odo, gen, items) VALUES (?,?,?,?,?,?)")
      .bind(Number(b.ts) || Date.now(), String(b.reg).slice(0, 20), String(b.drv || "").slice(0, 80),
            String(b.odo || "").slice(0, 20), String(b.gen || "").slice(0, 1000), JSON.stringify(b.items)).run();
    return json({ ok: true });
  }
  if (request.method === "DELETE") {
    if (url.searchParams.get("all")) await env.DB.prepare("DELETE FROM checks").run();
    else await env.DB.prepare("DELETE FROM checks WHERE id = ?").bind(Number(url.searchParams.get("id"))).run();
    return json({ ok: true });
  }
  return json({ error: "method not allowed" }, 405);
}
