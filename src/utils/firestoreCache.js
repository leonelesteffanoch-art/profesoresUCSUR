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

export async function fetchCollectionCached(key, queryRef, ttlMs = CACHE_TTL_MS) {
  const meta = readMeta(key);
  if (meta && typeof meta.ts === "number" && Date.now() - meta.ts < ttlMs) {
    try {
      const cachedSnap = await getDocsFromCache(queryRef);
      if (!cachedSnap.empty || meta.empty === true) {
        return cachedSnap;
      }
    } catch (err) {
      console.warn(`Caché IndexedDB no disponible para ${key}:`, err);
    }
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

    try {
      const cachedSnap = await getDocsFromCache(queryRef);
      if (!cachedSnap.empty) {
        writeMeta(key, { ts: Date.now() - ttlMs + 60_000, empty: false });
        return cachedSnap;
      }
    } catch (cacheErr) {
      console.warn(`No se pudo leer respaldo en caché para ${key}:`, cacheErr);
    }

    return await serverPromise;
  } catch (err) {
    clearTimeout(timerId);
    try {
      const cachedSnap = await getDocsFromCache(queryRef);
      if (!cachedSnap.empty || err?.code === "resource-exhausted") {
        console.warn(`Usando respaldo local para ${key}:`, err?.code || err);
        return cachedSnap;
      }
    } catch (cacheErr) {
      console.warn(`Fallo respaldo en caché para ${key}:`, cacheErr);
    }
    throw err;
  }
}

export async function fetchDocCached(key, docRef, ttlMs = CACHE_TTL_MS) {
  const meta = readMeta(key);
  if (meta && typeof meta.ts === "number" && Date.now() - meta.ts < ttlMs) {
    try {
      const cachedSnap = await getDocFromCache(docRef);
      if (cachedSnap.exists()) {
        return cachedSnap;
      }
    } catch (err) {
      console.warn(`Caché IndexedDB no disponible para doc ${key}:`, err);
    }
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

    try {
      const cachedSnap = await getDocFromCache(docRef);
      if (cachedSnap.exists()) {
        writeMeta(key, { ts: Date.now() - ttlMs + 60_000 });
        return cachedSnap;
      }
    } catch (cacheErr) {
      console.warn(`No se pudo leer respaldo en caché para doc ${key}:`, cacheErr);
    }

    return await serverPromise;
  } catch (err) {
    clearTimeout(timerId);
    try {
      const cachedSnap = await getDocFromCache(docRef);
      if (cachedSnap.exists() || err?.code === "resource-exhausted") {
        console.warn(`Usando respaldo local para doc ${key}:`, err?.code || err);
        return cachedSnap;
      }
    } catch (cacheErr) {
      console.warn(`Fallo respaldo en caché para doc ${key}:`, cacheErr);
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
