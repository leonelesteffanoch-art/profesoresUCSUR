import {
  getDocs,
  getDocsFromCache,
  getDoc,
  getDocFromCache,
} from "firebase/firestore";

export const CACHE_TTL_MS = 5 * 60 * 1000;
const CACHE_PREFIX = "rmp_cache_";
const SERVER_RACE_TIMEOUT_MS = 3000;
const TIMEOUT_SENTINEL = Symbol("timeout");

function readMeta(key) {
  try {
    const raw = localStorage.getItem(`${CACHE_PREFIX}${key}`);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    console.warn(`No se pudo leer caché (${key}):`, err);
    return null;
  }
}

function writeMeta(key, value) {
  try {
    localStorage.setItem(`${CACHE_PREFIX}${key}`, JSON.stringify(value));
  } catch (err) {
    console.warn(`No se pudo guardar caché (${key}):`, err);
  }
}

export async function fetchCollectionCached(key, queryRef, ttlMs = CACHE_TTL_MS, options = {}) {
  const meta = readMeta(key);
  const isFresh = Boolean(meta && typeof meta.ts === "number" && Date.now() - meta.ts < ttlMs);

  let cachedSnap = null;
  try {
    cachedSnap = await getDocsFromCache(queryRef);
  } catch (err) {
    console.warn(`Caché IndexedDB no disponible para ${key}:`, err);
  }

  if (isFresh && cachedSnap && (!cachedSnap.empty || meta.empty === true)) {
    return cachedSnap;
  }

  if (cachedSnap && !cachedSnap.empty && typeof options.onRevalidate === "function") {
    getDocs(queryRef)
      .then((freshSnap) => {
        writeMeta(key, { ts: Date.now(), empty: freshSnap.empty });
        options.onRevalidate(freshSnap);
      })
      .catch((err) => {
        console.warn(`Revalidación en segundo plano omitida para ${key}:`, err?.code || err);
        writeMeta(key, { ts: Date.now() - ttlMs + 60_000, empty: false });
      });
    return cachedSnap;
  }

  let timerId;
  const serverPromise = getDocs(queryRef)
    .then(snap => {
      writeMeta(key, { ts: Date.now(), empty: snap.empty });
      return snap;
    });
  // Evita rechazos no manejados si el timeout gana la carrera y serverPromise falla después
  serverPromise.catch(() => {});

  try {
    const timeoutPromise = new Promise(resolve => {
      timerId = setTimeout(() => resolve(TIMEOUT_SENTINEL), SERVER_RACE_TIMEOUT_MS);
    });

    const raceResult = await Promise.race([serverPromise, timeoutPromise]);
    clearTimeout(timerId);

    if (raceResult !== TIMEOUT_SENTINEL) {
      return raceResult;
    }

    if (cachedSnap && !cachedSnap.empty) {
      writeMeta(key, { ts: Date.now() - ttlMs + 60_000, empty: false });
      return cachedSnap;
    }

    return await serverPromise;
  } catch (err) {
    clearTimeout(timerId);
    if (cachedSnap && (!cachedSnap.empty || err?.code === "resource-exhausted")) {
      console.warn(`Usando respaldo local para ${key}:`, err?.code || err);
      return cachedSnap;
    }
    throw err;
  }
}

export async function fetchDocCached(key, docRef, ttlMs = CACHE_TTL_MS, options = {}) {
  const meta = readMeta(key);
  const isFresh = Boolean(meta && typeof meta.ts === "number" && Date.now() - meta.ts < ttlMs);

  let cachedSnap = null;
  try {
    cachedSnap = await getDocFromCache(docRef);
  } catch (err) {
    console.warn(`Caché IndexedDB no disponible para doc ${key}:`, err);
  }

  if (isFresh && cachedSnap && cachedSnap.exists()) {
    return cachedSnap;
  }

  if (cachedSnap && cachedSnap.exists() && typeof options.onRevalidate === "function") {
    getDoc(docRef)
      .then((freshSnap) => {
        if (freshSnap.exists()) {
          writeMeta(key, { ts: Date.now() });
          options.onRevalidate(freshSnap);
        }
      })
      .catch((err) => {
        console.warn(`Revalidación en segundo plano omitida para doc ${key}:`, err?.code || err);
        writeMeta(key, { ts: Date.now() - ttlMs + 60_000 });
      });
    return cachedSnap;
  }

  let timerId;
  const serverPromise = getDoc(docRef)
    .then(snap => {
      if (snap.exists()) {
        writeMeta(key, { ts: Date.now() });
      }
      return snap;
    });
  serverPromise.catch(() => {});

  try {
    const timeoutPromise = new Promise(resolve => {
      timerId = setTimeout(() => resolve(TIMEOUT_SENTINEL), SERVER_RACE_TIMEOUT_MS);
    });

    const raceResult = await Promise.race([serverPromise, timeoutPromise]);
    clearTimeout(timerId);

    if (raceResult !== TIMEOUT_SENTINEL) {
      return raceResult;
    }

    if (cachedSnap && cachedSnap.exists()) {
      writeMeta(key, { ts: Date.now() - ttlMs + 60_000 });
      return cachedSnap;
    }

    return await serverPromise;
  } catch (err) {
    clearTimeout(timerId);
    if (cachedSnap && (cachedSnap.exists() || err?.code === "resource-exhausted")) {
      console.warn(`Usando respaldo local para doc ${key}:`, err?.code || err);
      return cachedSnap;
    }
    throw err;
  }
}

export function invalidateCache(...keys) {
  for (const k of keys) {
    if (!k) continue;
    try {
      localStorage.removeItem(`${CACHE_PREFIX}${k}`);
    } catch (err) {
      console.warn(`No se pudo invalidar caché (${k}):`, err);
    }
  }
}
