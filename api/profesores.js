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
    const endpoint = `${supabaseUrl.replace(/\/$/, "")}/rest/v1/profesores?select=*&order=created_at.desc,id.asc`;
    const baseHeaders = {
      apikey: supabaseKey,
      Accept: "application/json",
    };
    if (supabaseKey.startsWith("eyJ")) {
      baseHeaders.Authorization = `Bearer ${supabaseKey}`;
    }

    const pageSize = 1000;
    const allRows = [];
    let from = 0;

    while (true) {
      const response = await fetch(endpoint, {
        headers: {
          ...baseHeaders,
          "Range-Unit": "items",
          Range: `${from}-${from + pageSize - 1}`,
        },
      });

      if (!response.ok) {
        const text = await response.text();
        return res.status(response.status).json({ error: text || "Upstream Supabase error" });
      }

      const chunk = await response.json();
      const list = Array.isArray(chunk) ? chunk : [];
      allRows.push(...list);
      if (list.length < pageSize) break;
      from += pageSize;
    }

    res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600");
    return res.status(200).json(allRows);
  } catch (err) {
    console.error("Error en /api/profesores:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
}
