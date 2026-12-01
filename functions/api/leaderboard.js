export async function onRequestGet({ env, request }) {
  if (!env.DB) return Response.json({ error: "Banco D1 não configurado." }, { status: 503 });
  try {
    const game = new URL(request.url).searchParams.get("game") === "tetris" ? "tetris" : "snake";
    const query = game === "tetris"
      ? "SELECT SUBSTR(player_name, 9) AS name, MAX(score) AS score FROM scores WHERE player_name LIKE 'TETRIS: %' GROUP BY LOWER(player_name) ORDER BY score DESC, MIN(created_at) ASC"
      : "SELECT player_name AS name, MAX(score) AS score FROM scores WHERE player_name NOT LIKE 'TETRIS: %' GROUP BY LOWER(player_name) ORDER BY score DESC, MIN(created_at) ASC";
    const { results } = await env.DB.prepare(query).all();
    return Response.json({ scores: results || [] }, {
      headers: { "Cache-Control": "public, max-age=30" }
    });
  } catch (error) {
    return Response.json({ error: "Não foi possível carregar o ranking." }, { status: 500 });
  }
}
