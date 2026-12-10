import fs from "node:fs";
import path from "node:path";
import { SEO_ROUTES, SITE_URL, STATIC_PRERENDER_KEYS } from "../src/data/seoRoutes.js";

function escapeHtml(str = "") {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function escapeAttr(str = "") {
  return escapeHtml(str).replaceAll('"', "&quot;");
}

function replaceTag(html, regex, replacement) {
  if (!regex.test(html)) return html;
  return html.replace(regex, replacement);
}

function buildFallbackRootHtml(route) {
  const sections = Array.isArray(route.fallbackSections) ? route.fallbackSections : [];
  if (!sections.length) return "";

  const isAcerca = route.path === "/acerca";
  const wrapStyle = isAcerca
    ? "min-height:100vh;background:#060a14;color:#e2e8f0;padding:56px 20px;font-family:'DM Sans',system-ui,-apple-system,sans-serif"
    : "max-width:900px;margin:0 auto;padding:56px 20px;font-family:'DM Sans',system-ui,-apple-system,sans-serif;line-height:1.65";

  const blocksHtml = sections
    .map((sec, idx) => {
      const Tag = idx === 0 ? "h1" : "h2";
      const headingStyle =
        idx === 0
          ? "font-size:2rem;line-height:1.2;margin:0 0 16px;font-weight:700"
          : "font-size:1.35rem;line-height:1.3;margin:28px 0 10px;font-weight:700";
      const paras = (sec.paragraphs || [])
        .map((p) => `<p style="margin:0 0 12px;line-height:1.7">${escapeHtml(p)}</p>`)
        .join("");
      return `<section><${Tag} style="${headingStyle}">${escapeHtml(sec.heading)}</${Tag}>${paras}</section>`;
    })
    .join("");

  return (
    `<main style="${wrapStyle}">` +
    `<div style="max-width:820px;margin:0 auto">` +
    blocksHtml +
    `<nav aria-label="Navegación principal" style="margin-top:32px;padding-top:16px;border-top:1px solid rgba(148,163,184,0.25);display:flex;gap:14px;flex-wrap:wrap;font-size:0.9rem">` +
    `<a href="/">Inicio</a>` +
    `<a href="/ranking">Ranking</a>` +
    `<a href="/acerca">Acerca de</a>` +
    `<a href="/solicitudes">Secciones Adicionales</a>` +
    `<a href="/feedback">Sugerencias</a>` +
    `<a href="/noticias">Publicaciones</a>` +
    `<a href="/agregar">Agregar Profesor</a>` +
    `</nav>` +
    `</div>` +
    `</main>`
  );
}

function run() {
  const distDir = path.join(process.cwd(), "dist");
  const baseHtmlPath = path.join(distDir, "index.html");
  if (!fs.existsSync(baseHtmlPath)) {
    throw new Error("No existe dist/index.html. Ejecuta `vite build` primero.");
  }

  const baseHtml = fs.readFileSync(baseHtmlPath, "utf8");
  let generatedCount = 0;

  for (const key of STATIC_PRERENDER_KEYS) {
    const route = SEO_ROUTES[key];
    if (!route || !route.file) continue;

    const canonicalUrl = `${SITE_URL}${route.path}`;
    const ogTitle = route.ogTitle || route.title;
    const ogDescription = route.ogDescription || route.description;

    let pageHtml = baseHtml;
    pageHtml = replaceTag(pageHtml, /<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(route.title)}</title>`);
    pageHtml = replaceTag(
      pageHtml,
      /<meta\s+name="description"[^>]*>/i,
      `<meta name="description" content="${escapeAttr(route.description)}" data-rh="true" />`
    );
    pageHtml = replaceTag(
      pageHtml,
      /<link\s+rel="canonical"[^>]*>/i,
      `<link rel="canonical" href="${escapeAttr(canonicalUrl)}" data-rh="true" />`
    );
    pageHtml = replaceTag(
      pageHtml,
      /<meta\s+property="og:title"[^>]*>/i,
      `<meta property="og:title" content="${escapeAttr(ogTitle)}" data-rh="true" />`
    );
    pageHtml = replaceTag(
      pageHtml,
      /<meta\s+property="og:description"[^>]*>/i,
      `<meta property="og:description" content="${escapeAttr(ogDescription)}" data-rh="true" />`
    );
    pageHtml = replaceTag(
      pageHtml,
      /<meta\s+property="og:url"[^>]*>/i,
      `<meta property="og:url" content="${escapeAttr(canonicalUrl)}" data-rh="true" />`
    );
    pageHtml = replaceTag(
      pageHtml,
      /<meta\s+name="twitter:title"[^>]*>/i,
      `<meta name="twitter:title" content="${escapeAttr(ogTitle)}" data-rh="true" />`
    );
    pageHtml = replaceTag(
      pageHtml,
      /<meta\s+name="twitter:description"[^>]*>/i,
      `<meta name="twitter:description" content="${escapeAttr(ogDescription)}" data-rh="true" />`
    );

    const fallback = buildFallbackRootHtml(route);
    if (fallback) {
      pageHtml = replaceTag(pageHtml, /<div id="root"><\/div>/i, `<div id="root">${fallback}</div>`);
    }

    const outPath = path.join(distDir, route.file);
    fs.writeFileSync(outPath, pageHtml, "utf8");
    generatedCount += 1;
  }

  console.log(`✅ SEO prerender completado: ${generatedCount} páginas HTML estáticas generadas en dist/`);
}

run();
