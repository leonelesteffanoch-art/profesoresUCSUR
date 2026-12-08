export const CACHE_TTL_MS = 5 * 60 * 1000;
const CACHE_PREFIX = "rmp_swr_";
const memoryFallback = new Map();

function readEntry(key) {
  try {
    const raw = localStorage.getItem(`${CACHE_PREFIX}${key}`);
    if (raw) return JSON.parse(raw);
  } catch (err) {
    console.warn(`No se pudo leer caché local (${key}):`, err);
  }
  return memoryFallback.get(key) || null;
}

function writeEntry(key, value) {
  memoryFallback.set(key, value);
  try {
    localStorage.setItem(`${CACHE_PREFIX}${key}`, JSON.stringify(value));
  } catch (err) {
    console.warn(`No se pudo persistir caché local (${key}):`, err);
  }
}

export async function fetchCached(key, fetcher, ttlMs = CACHE_TTL_MS, options = {}) {
  const entry = readEntry(key);
  const isFresh = Boolean(entry && typeof entry.ts === "number" && Date.now() - entry.ts < ttlMs);

  if (isFresh && entry.data !== undefined) {
    return entry.data;
  }

  if (entry && entry.data !== undefined && typeof options.onRevalidate === "function") {
    Promise.resolve()
      .then(fetcher)
      .then((fresh) => {
        writeEntry(key, { ts: Date.now(), data: fresh });
        options.onRevalidate(fresh);
      })
      .catch((err) => {
        console.warn(`Revalidación en segundo plano omitida para ${key}:`, err?.message || err);
        writeEntry(key, { ts: Date.now() - ttlMs + 60_000, data: entry.data });
      });
    return entry.data;
  }

  const fresh = await fetcher();
  writeEntry(key, { ts: Date.now(), data: fresh });
  return fresh;
}

export function invalidateCache(...keys) {
  for (const k of keys) {
    if (!k) continue;
    memoryFallback.delete(k);
    try {
      localStorage.removeItem(`${CACHE_PREFIX}${k}`);
    } catch (err) {
      console.warn(`No se pudo invalidar caché (${k}):`, err);
    }
  }
}
