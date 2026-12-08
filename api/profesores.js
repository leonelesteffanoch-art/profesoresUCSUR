export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return res.status(500).json({ error: "Supabase env vars missing" });
  }

  try {
    const endpoint = `${supabaseUrl.replace(/\/$/, "")}/rest/v1/profesores?select=*&order=created_at.desc`;
    const headers = {
      apikey: supabaseKey,
      Accept: "application/json",
    };
    if (supabaseKey.startsWith("eyJ")) {
      headers.Authorization = `Bearer ${supabaseKey}`;
    }
    const response = await fetch(endpoint, { headers });

    if (!response.ok) {
      const text = await response.text();
      return res.status(response.status).json({ error: text || "Upstream Supabase error" });
    }

    const rows = await response.json();
    res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600");
    return res.status(200).json(rows);
  } catch (err) {
    console.error("Error en /api/profesores:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}
