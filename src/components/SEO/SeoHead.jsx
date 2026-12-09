import { useEffect } from "react";
import { SEO_ROUTES, SITE_URL } from "../../data/seoRoutes.js";

function upsertMetaTag(attrName, attrValue, content) {
  const selector = `meta[${attrName}="${attrValue}"]`;
  const matches = document.head.querySelectorAll(selector);
  let el = matches[0];
  for (let i = 1; i < matches.length; i += 1) {
    matches[i].remove();
  }
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function upsertCanonical(href, shouldExist) {
  const matches = document.head.querySelectorAll('link[rel="canonical"]');
  if (!shouldExist) {
    matches.forEach((node) => node.remove());
    return;
  }
  let el = matches[0];
  for (let i = 1; i < matches.length; i += 1) {
    matches[i].remove();
  }
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", "canonical");
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

export function SeoHead({
  routeKey,
  title,
  description,
  path,
  ogTitle,
  ogDescription,
  ogType = "website",
  noindex = false,
}) {
  const preset = (routeKey && SEO_ROUTES[routeKey]) || {};
  const finalTitle = title || preset.title || SEO_ROUTES.home.title;
  const finalDescription = description || preset.description || SEO_ROUTES.home.description;
  const finalPath = path || preset.path || "/";
  const normalizedPath = finalPath.startsWith("/") ? finalPath : `/${finalPath}`;
  const canonicalUrl = `${SITE_URL}${normalizedPath}`;
  const finalOgTitle = ogTitle || preset.ogTitle || finalTitle;
  const finalOgDescription = ogDescription || preset.ogDescription || finalDescription;

  useEffect(() => {
    document.title = finalTitle;
    upsertMetaTag("name", "description", finalDescription);
    upsertMetaTag("name", "robots", noindex ? "noindex, nofollow" : "index, follow");
    upsertCanonical(canonicalUrl, !noindex);
    upsertMetaTag("property", "og:title", finalOgTitle);
    upsertMetaTag("property", "og:description", finalOgDescription);
    upsertMetaTag("property", "og:type", ogType);
    upsertMetaTag("property", "og:url", canonicalUrl);
    upsertMetaTag("name", "twitter:title", finalOgTitle);
    upsertMetaTag("name", "twitter:description", finalOgDescription);
  }, [
    finalTitle,
    finalDescription,
    noindex,
    canonicalUrl,
    finalOgTitle,
    finalOgDescription,
    ogType,
  ]);

  return null;
}
