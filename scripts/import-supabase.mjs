import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

const rootDir = process.cwd();
loadEnvFile(path.join(rootDir, ".env"));
loadEnvFile(path.join(rootDir, ".env.migration"));

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceKey) {
  console.error("❌ Faltan VITE_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env / .env.migration");
  process.exit(1);
}

const backupPath = path.join(rootDir, "scripts", "backup_firestore.json");
if (!fs.existsSync(backupPath)) {
  console.error("❌ No existe scripts/backup_firestore.json. Ejecuta primero node scripts/export-firestore.mjs");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function upsertInBatches(table, rows, batchSize = 200) {
  if (!rows.length) return;
  for (let i = 0; i < rows.length; i += batchSize) {
    const chunk = rows.slice(i, i + batchSize);
    const { error } = await supabase.from(table).upsert(chunk, { onConflict: "id" });
    if (error) {
      throw new Error(`Error importando ${table} (lote ${i}): ${error.message}`);
    }
  }
}

async function run() {
  const backup = JSON.parse(fs.readFileSync(backupPath, "utf8"));

  console.log("📤 Importando app_config (carreras)...");
  const { error: cfgErr } = await supabase
    .from("app_config")
    .upsert({ key: "carreras", value: backup.carreras || {}, updated_at: new Date().toISOString() }, { onConflict: "key" });
  if (cfgErr) throw new Error(`Error importando app_config: ${cfgErr.message}`);

  console.log("📤 Importando profesores...");
  const profRows = (backup.profesores || []).map(p => {
    const facultades = Array.isArray(p.facultades)
      ? p.facultades.filter(Boolean)
      : Array.isArray(p.facultad)
        ? p.facultad.filter(Boolean)
        : [p.facultad].filter(Boolean);
    const sedes = Array.isArray(p.sedes)
      ? p.sedes.filter(Boolean)
      : [p.sede].filter(Boolean);
    return {
      id: p.id,
      nombre: p.nombre || "",
      facultad: facultades[0] || "",
      facultades,
      sede: sedes[0] || "",
      sedes,
      cursos: Array.isArray(p.cursos) ? p.cursos.filter(Boolean) : [],
      bio: p.bio || "",
      alerta: p.alerta || "",
      rating: Number(p.rating || 0),
      total_resenas: Number(p["totalReseñas"] ?? p.totalResenas ?? 0),
      en_memoria: Boolean(p.enMemoria),
      mensaje_homenaje: p.mensajeHomenaje || "",
      fechas_homenaje: p.fechasHomenaje || "",
      velas: Number(p.velas || 0),
      recomendaciones_facultad: p.recomendacionesFacultad && typeof p.recomendacionesFacultad === "object"
        ? p.recomendacionesFacultad
        : {},
      created_at: p.createdAt || new Date().toISOString(),
    };
  });
  await upsertInBatches("profesores", profRows);

  console.log("📤 Importando reseñas y homenajes...");
  const resenaRows = (backup.resenas || []).map(r => ({
    id: r.id,
    prof_id: r.profId,
    tipo: r.tipo || null,
    texto: r.texto || "",
    criterios: r.criterios && typeof r.criterios === "object" ? r.criterios : null,
    facultad_alumno: r.facultadAlumno || "",
    carrera: r.carrera || "",
    ciclo: r.ciclo ? String(r.ciclo) : "",
    semestre: r.semestre || "",
    curso: typeof r.curso === "string" ? r.curso : "",
    util: Number(r.util || 0),
    no_util: Number(r.noUtil || 0),
    prof_nombre: r.profNombre || null,
    prof_fac: r.profFac || null,
    created_at: r.createdAt || new Date().toISOString(),
  }));
  await upsertInBatches("resenas", resenaRows);

  console.log("📤 Importando solicitudes, noticias, feedbacks y reportes...");
  const solRows = (backup.solicitudes || []).map(s => ({
    id: s.id,
    curso: s.curso || "",
    sede: s.sede || "",
    votos: Number(s.votos || 1),
    contactos: Array.isArray(s.contactos) ? s.contactos : [],
    ultimo_voto: s.ultimoVoto || s.createdAt || new Date().toISOString(),
    created_at: s.createdAt || new Date().toISOString(),
  }));
  await upsertInBatches("solicitudes", solRows);

  const notiRows = (backup.noticias || []).map(n => ({
    id: n.id,
    titulo: n.titulo || "",
    contenido: n.contenido || "",
    imagen_url: n.imagenUrl || "",
    link: n.link || "",
    created_at: n.createdAt || new Date().toISOString(),
  }));
  await upsertInBatches("noticias", notiRows);

  const fbRows = (backup.feedbacks || []).map(f => ({
    id: f.id,
    mensaje: f.mensaje || "",
    contacto: f.contacto || "",
    estado: f.estado || "pendiente",
    respuesta: f.respuesta || "",
    es_publico: Boolean(f.esPublico),
    respondido_at: f.respondidoAt || null,
    created_at: f.createdAt || new Date().toISOString(),
  }));
  await upsertInBatches("feedbacks", fbRows);

  const repRows = (backup.reportes || []).map(r => ({
    id: r.id,
    prof_id: r.profId || "",
    res_id: r.resId || "",
    texto: r.texto || "",
    prof_nombre: r.profNombre || "",
    estado: r.estado || "pendiente",
    fecha: r.fecha || new Date().toISOString(),
  }));
  await upsertInBatches("reportes", repRows);

  console.log("\n🔎 Verificando conteos en Supabase...");
  const tables = ["profesores", "resenas", "solicitudes", "noticias", "feedbacks", "reportes"];
  const report = {};
  for (const t of tables) {
    const { count, error } = await supabase.from(t).select("*", { count: "exact", head: true });
    if (error) throw error;
    report[t] = {
      firestore_json: (backup[t] || []).length,
      supabase: count,
      ok: count === (backup[t] || []).length,
    };
  }
  console.table(report);
  console.log("✅ Migración completada sin errores.");
}

run().catch(err => {
  console.error("❌ Error durante la importación:", err);
  process.exit(1);
});
