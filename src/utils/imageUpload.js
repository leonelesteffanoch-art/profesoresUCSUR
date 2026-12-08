import { requireSupabase, supabase } from "../services/supabase.js";

export const NOTICIAS_BUCKET = "noticias-img";
const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const MAX_RAW_BYTES = 8 * 1024 * 1024;
const MAX_COMPRESSED_BYTES = 280 * 1024;

function loadImageElement(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("No se pudo leer la imagen seleccionada."));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}

/**
 * Comprime una imagen en el navegador a WebP (con fallback JPEG) para mantener
 * el almacenamiento de Supabase liviano (~40–150 KB por imagen, tope 280 KB).
 */
export async function compressImageForNoticias(file) {
  if (!file) throw new Error("No se seleccionó ningún archivo.");
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error("Formato no compatible. Usa JPG, PNG, WebP o GIF.");
  }
  if (file.size > MAX_RAW_BYTES) {
    throw new Error("La imagen es demasiado pesada (máximo 8 MB antes de comprimir).");
  }

  const img = await loadImageElement(file);
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  if (!srcW || !srcH) throw new Error("Dimensiones de imagen inválidas.");

  const attempts = [
    { maxSide: 1200, quality: 0.78 },
    { maxSide: 1200, quality: 0.62 },
    { maxSide: 900, quality: 0.65 },
  ];

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Tu navegador no soporta procesamiento de imágenes.");

  let finalBlob = null;
  let finalMime = "image/webp";

  for (const { maxSide, quality } of attempts) {
    const scale = Math.min(1, maxSide / Math.max(srcW, srcH));
    canvas.width = Math.max(1, Math.round(srcW * scale));
    canvas.height = Math.max(1, Math.round(srcH * scale));
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    let blob = await canvasToBlob(canvas, "image/webp", quality);
    let mime = "image/webp";
    if (!blob || blob.type !== "image/webp") {
      blob = await canvasToBlob(canvas, "image/jpeg", quality);
      mime = "image/jpeg";
    }
    if (!blob) continue;

    finalBlob = blob;
    finalMime = mime;
    if (blob.size <= MAX_COMPRESSED_BYTES) break;
  }

  if (!finalBlob) throw new Error("No se pudo comprimir la imagen.");
  if (finalBlob.size > MAX_COMPRESSED_BYTES) {
    throw new Error("La imagen sigue superando 280 KB tras comprimir. Prueba con otra más simple.");
  }

  return {
    blob: finalBlob,
    mimeType: finalMime,
    ext: finalMime === "image/webp" ? "webp" : "jpg",
    sizeKB: Math.max(1, Math.round(finalBlob.size / 1024)),
    width: canvas.width,
    height: canvas.height,
  };
}

export async function uploadNoticiaImage(file) {
  const client = requireSupabase();
  const compressed = await compressImageForNoticias(file);
  const rand = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID().slice(0, 12)
    : Math.random().toString(36).slice(2, 12);
  const filePath = `public/${Date.now()}_${rand}.${compressed.ext}`;

  const { error } = await client.storage
    .from(NOTICIAS_BUCKET)
    .upload(filePath, compressed.blob, {
      contentType: compressed.mimeType,
      cacheControl: "31536000",
      upsert: false,
    });

  if (error) throw error;

  const { data } = client.storage.from(NOTICIAS_BUCKET).getPublicUrl(filePath);
  return {
    publicUrl: data?.publicUrl || "",
    sizeKB: compressed.sizeKB,
    width: compressed.width,
    height: compressed.height,
  };
}

export async function deleteNoticiaImageIfManaged(imagenUrl) {
  if (!supabase || !imagenUrl) return;
  const marker = `/storage/v1/object/public/${NOTICIAS_BUCKET}/`;
  const idx = imagenUrl.indexOf(marker);
  if (idx === -1) return;
  const rawPath = imagenUrl.slice(idx + marker.length).split("?")[0];
  if (!rawPath) return;
  try {
    await supabase.storage.from(NOTICIAS_BUCKET).remove([decodeURIComponent(rawPath)]);
  } catch (err) {
    console.warn("No se pudo limpiar la imagen en Storage:", err);
  }
}
