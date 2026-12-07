import { lazy } from "react";

const RELOAD_KEY = "rmp_chunk_reload_ts";
const RELOAD_WINDOW_MS = 10_000;

export function reloadOnceForChunkError() {
  try {
    const raw = sessionStorage.getItem(RELOAD_KEY);
    const lastTs = raw ? Number(raw) : 0;
    if (!lastTs || Date.now() - lastTs > RELOAD_WINDOW_MS) {
      sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
      window.location.reload();
      return true;
    }
  } catch (err) {
    console.warn("No se pudo registrar recarga por chunk:", err);
  }
  return false;
}

export function lazyWithRetry(importer) {
  return lazy(async () => {
    try {
      return await importer();
    } catch (firstErr) {
      await new Promise((resolve) => setTimeout(resolve, 300));
      try {
        return await importer();
      } catch (secondErr) {
        if (reloadOnceForChunkError()) {
          // Mantener Suspense activo mientras el navegador recarga los assets nuevos
          return new Promise(() => {});
        }
        throw secondErr || firstErr;
      }
    }
  });
}
