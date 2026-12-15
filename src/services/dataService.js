import { requireSupabase, supabase } from "./supabase.js";
import { normalizeText } from "../utils/helpers.js";
import { deleteNoticiaImageIfManaged } from "../utils/imageUpload.js";

export function generateId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().replace(/-/g, "").slice(0, 20);
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
}

export function fromDbProfesor(row, existingRandomOrder) {
  if (!row) return null;
  const facultades = Array.isArray(row.facultades) && row.facultades.length > 0
    ? row.facultades
    : Array.isArray(row.facultad)
      ? row.facultad
      : [row.facultad].filter(Boolean);
  const sedes = Array.isArray(row.sedes) && row.sedes.length > 0
    ? row.sedes
    : [row.sede].filter(Boolean);
  const cursos = Array.isArray(row.cursos) ? row.cursos : [];

  return {
    id: row.id,
    _randomOrder: existingRandomOrder ?? Math.random(),
    nombre: row.nombre || "",
    facultad: facultades[0] || "",
    facultades,
    sede: sedes[0] || "",
    sedes,
    cursos,
    bio: row.bio || "",
    alerta: row.alerta || "",
    rating: Number(row.rating || 0),
    totalReseñas: Number(row.total_resenas ?? row.totalReseñas ?? 0),
    enMemoria: Boolean(row.en_memoria ?? row.enMemoria),
    mensajeHomenaje: row.mensaje_homenaje ?? row.mensajeHomenaje ?? "",
    fechasHomenaje: row.fechas_homenaje ?? row.fechasHomenaje ?? "",
    velas: Number(row.velas || 0),
    recomendacionesFacultad: row.recomendaciones_facultad || row.recomendacionesFacultad || {},
    createdAt: row.created_at || row.createdAt || null,
    _searchText: normalizeText(`${row.nombre || ""} | ${cursos.join(" | ")}`),
  };
}

export function fromDbResena(row) {
  if (!row) return null;
  const out = {
    id: row.id,
    profId: row.prof_id ?? row.profId,
    texto: row.texto || "",
    criterios: row.criterios || null,
    facultadAlumno: row.facultad_alumno ?? row.facultadAlumno ?? "",
    carrera: row.carrera || "",
    ciclo: row.ciclo || "",
    semestre: row.semestre || "",
    curso: row.curso || "",
    util: Number(row.util || 0),
    noUtil: Number(row.no_util ?? row.noUtil ?? 0),
    createdAt: row.created_at || row.createdAt || null,
  };
  if (row.tipo) out.tipo = row.tipo;
  if (row.prof_nombre || row.profNombre) out.profNombre = row.prof_nombre || row.profNombre;
  if (row.prof_fac || row.profFac) out.profFac = row.prof_fac || row.profFac;
  return out;
}

export function fromDbNoticia(row) {
  return {
    id: row.id,
    titulo: row.titulo || "",
    contenido: row.contenido || "",
    imagenUrl: row.imagen_url ?? row.imagenUrl ?? "",
    link: row.link || "",
    autorTipo: row.autor_tipo ?? row.autorTipo ?? "admin",
    createdAt: row.created_at || row.createdAt || null,
  };
}

export function fromDbSolicitud(row) {
  return {
    id: row.id,
    curso: row.curso || "",
    sede: row.sede || "",
    votos: Number(row.votos || 1),
    periodo: row.periodo || "",
    periodos: row.periodos && typeof row.periodos === "object" && !Array.isArray(row.periodos) ? row.periodos : {},
    contactos: Array.isArray(row.contactos) ? row.contactos : [],
    ultimoVoto: row.ultimo_voto || row.ultimoVoto || row.created_at || null,
    createdAt: row.created_at || row.createdAt || null,
  };
}

export function fromDbFeedback(row) {
  return {
    id: row.id,
    mensaje: row.mensaje || "",
    contacto: row.contacto || "",
    estado: row.estado || "pendiente",
    respuesta: row.respuesta || "",
    esPublico: Boolean(row.es_publico ?? row.esPublico),
    respondidoAt: row.respondido_at || row.respondidoAt || null,
    createdAt: row.created_at || row.createdAt || null,
  };
}

export function fromDbReporte(row) {
  return {
    id: row.id,
    profId: row.prof_id ?? row.profId ?? "",
    resId: row.res_id ?? row.resId ?? "",
    texto: row.texto || "",
    profNombre: row.prof_nombre ?? row.profNombre ?? "",
    estado: row.estado || "pendiente",
    fecha: row.fecha || null,
  };
}

// ---------- LECTURAS ----------

const SUPABASE_PAGE_SIZE = 1000;

async function fetchAllPages(buildPageQuery, pageSize = SUPABASE_PAGE_SIZE) {
  const all = [];
  let from = 0;
  while (true) {
    const { data, error } = await buildPageQuery().range(from, from + pageSize - 1);
    if (error) throw error;
    const rows = data || [];
    all.push(...rows);
    if (rows.length < pageSize) break;
    from += pageSize;
  }
  return all;
}

export async function fetchProfesores({ bypassEdge = false } = {}) {
  if (import.meta.env.PROD && !bypassEdge) {
    try {
      const res = await fetch("/api/profesores", { headers: { Accept: "application/json" } });
      if (res.ok) {
        const contentType = res.headers.get("content-type") || "";
        if (contentType.includes("application/json")) {
          const rows = await res.json();
          if (Array.isArray(rows)) return rows;
        }
      }
    } catch (err) {
      console.warn("Fallback directo a Supabase para profesores:", err);
    }
  }

  const client = requireSupabase();
  return await fetchAllPages(() =>
    client
      .from("profesores")
      .select("*")
      .order("created_at", { ascending: false })
      .order("id", { ascending: true })
  );
}

export async function fetchProfesorById(profId) {
  const client = requireSupabase();
  const { data, error } = await client
    .from("profesores")
    .select("*")
    .eq("id", profId)
    .maybeSingle();
  if (error) throw error;
  return data || null;
}

export async function fetchExistingResenaIds(resenaIds) {
  const unique = Array.from(new Set((resenaIds || []).filter(Boolean)));
  if (unique.length === 0) return [];
  const client = requireSupabase();
  const existing = [];
  for (let i = 0; i < unique.length; i += 200) {
    const chunk = unique.slice(i, i + 200);
    const { data, error } = await client
      .from("resenas")
      .select("id, prof_id, texto")
      .in("id", chunk);
    if (error) throw error;
    if (data) existing.push(...data);
  }
  return existing;
}

export async function fetchResenasByProf(profId) {
  const client = requireSupabase();
  const { data, error } = await client
    .from("resenas")
    .select("*")
    .eq("prof_id", profId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data || []).map(fromDbResena);
}

export async function fetchTodasLasResenas() {
  const client = requireSupabase();
  const rows = await fetchAllPages(() =>
    client
      .from("resenas")
      .select("*")
      .order("created_at", { ascending: false })
      .order("id", { ascending: true })
  );
  return rows.map(fromDbResena);
}

export async function fetchCarreras() {
  const client = requireSupabase();
  const { data, error } = await client
    .from("app_config")
    .select("value")
    .eq("key", "carreras")
    .maybeSingle();
  if (error) throw error;
  return data?.value || {};
}

export async function fetchAcercaLecturasCount() {
  const client = requireSupabase();
  const { data, error } = await client
    .from("app_config")
    .select("value")
    .eq("key", "acerca_lecturas")
    .maybeSingle();
  if (error) throw error;
  return Number(data?.value?.count || 0);
}

export async function incrementAcercaLecturasRpc() {
  const client = requireSupabase();
  const { data, error } = await client.rpc("increment_acerca_lecturas");
  if (error) throw error;
  return Number(data || 0);
}

export async function fetchNoticias() {
  const client = requireSupabase();
  const { data, error } = await client
    .from("noticias")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data || []).map(fromDbNoticia);
}

export async function fetchSolicitudes() {
  const client = requireSupabase();
  const { data, error } = await client
    .from("solicitudes")
    .select("*")
    .order("votos", { ascending: false });
  if (error) throw error;
  return (data || []).map(fromDbSolicitud);
}

export function subscribeSolicitudes(onChange) {
  if (!supabase) return () => {};
  const channel = supabase
    .channel("solicitudes-live")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "solicitudes" },
      () => {
        fetchSolicitudes()
          .then(onChange)
          .catch(err => console.warn("Error refrescando solicitudes en vivo:", err));
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

export async function fetchFeedbacks({ isAdmin = false } = {}) {
  const client = requireSupabase();
  const rows = await fetchAllPages(() => {
    let query = client.from("feedbacks").select("*");
    if (!isAdmin) {
      query = query.eq("es_publico", true).order("respondido_at", { ascending: false }).order("id", { ascending: true });
    } else {
      query = query.order("created_at", { ascending: false }).order("id", { ascending: true });
    }
    return query;
  });
  return rows.map(fromDbFeedback);
}

export async function fetchReportes() {
  const client = requireSupabase();
  const rows = await fetchAllPages(() =>
    client
      .from("reportes")
      .select("*")
      .order("fecha", { ascending: false })
      .order("id", { ascending: true })
  );
  return rows.map(fromDbReporte);
}

// ---------- MUTACIONES ALUMNOS ----------

export async function insertProfesor({ id, nombre, facultades, sedes, cursos, bio }) {
  const client = requireSupabase();
  const profId = id || generateId();
  const payload = {
    id: profId,
    nombre,
    facultad: facultades[0] || "",
    facultades,
    sede: sedes[0] || "",
    sedes,
    cursos,
    bio,
    alerta: "",
    rating: 0,
    total_resenas: 0,
    en_memoria: false,
    velas: 0,
  };
  const { error } = await client.from("profesores").insert(payload);
  if (error) throw error;
  return { ...payload, created_at: new Date().toISOString() };
}

export async function insertResena(profId, r) {
  const client = requireSupabase();
  const resId = generateId();
  const payload = {
    id: resId,
    prof_id: profId,
    tipo: r.tipo || null,
    texto: r.texto,
    criterios: r.criterios || null,
    facultad_alumno: r.facultadAlumno || "",
    carrera: r.carrera || "",
    ciclo: r.ciclo || "",
    semestre: r.semestre || "",
    curso: r.curso || "",
    util: 0,
    no_util: 0,
  };
  const { error } = await client.from("resenas").insert(payload);
  if (error) throw error;
  return fromDbResena({ ...payload, created_at: new Date().toISOString() });
}

export async function voteResenaRpc(resenaId, tipo) {
  const client = requireSupabase();
  const dbTipo = tipo === "noUtil" ? "no_util" : "util";
  const { error } = await client.rpc("increment_resena_vote", {
    p_resena_id: resenaId,
    p_tipo: dbTipo,
  });
  if (error) throw error;
}

export async function incrementVelaRpc(profId) {
  const client = requireSupabase();
  const { data, error } = await client.rpc("increment_profesor_vela", {
    p_prof_id: profId,
  });
  if (error) throw error;
  return data;
}

export async function addCursoRpc(profId, curso, sedes = [], facultades = []) {
  const client = requireSupabase();
  const { data, error } = await client.rpc("add_profesor_curso", {
    p_prof_id: profId,
    p_curso: curso,
    p_sedes: sedes,
    p_facultades: facultades,
  });
  if (error) throw error;
  return data;
}

export async function recommendFacultadRpc(profId, facultad) {
  const client = requireSupabase();
  const { data, error } = await client.rpc("recommend_profesor_facultad", {
    p_prof_id: profId,
    p_facultad: facultad,
  });
  if (error) throw error;
  return data;
}

export async function insertReporte({ profId, resId, texto, profNombre }) {
  const client = requireSupabase();
  const payload = {
    id: generateId(),
    prof_id: profId,
    res_id: resId,
    texto,
    prof_nombre: profNombre,
    estado: "pendiente",
  };
  const { error } = await client.from("reportes").insert(payload);
  if (error) throw error;
  return fromDbReporte({ ...payload, fecha: new Date().toISOString() });
}

export async function insertFeedback({ mensaje, contacto }) {
  const client = requireSupabase();
  const payload = {
    id: generateId(),
    mensaje,
    contacto: contacto || "",
    estado: "pendiente",
    respuesta: "",
    es_publico: false,
    respondido_at: null,
  };
  const { error } = await client.from("feedbacks").insert(payload);
  if (error) throw error;
  return fromDbFeedback({ ...payload, created_at: new Date().toISOString() });
}

export async function insertSolicitud({ curso, sede, contactos, periodo = "" }) {
  const client = requireSupabase();
  const now = new Date().toISOString();
  const cleanPeriodo = (periodo || "").trim();
  const basePayload = {
    id: generateId(),
    curso,
    sede,
    votos: 1,
    contactos,
    ultimo_voto: now,
  };
  const fullPayload = {
    ...basePayload,
    periodo: cleanPeriodo,
    periodos: cleanPeriodo ? { [cleanPeriodo]: 1 } : {},
  };

  let { error } = await client.from("solicitudes").insert(fullPayload);
  if (error && /periodo/i.test(error.message || "")) {
    const fallbackRes = await client.from("solicitudes").insert(basePayload);
    error = fallbackRes.error;
  }
  if (error) throw error;
  return fromDbSolicitud({ ...fullPayload, created_at: now });
}

export async function voteSolicitudRpc(solicitudId, contacto, periodo = "") {
  const client = requireSupabase();
  const cleanPeriodo = (periodo || "").trim();
  let { data, error } = await client.rpc("vote_solicitud", {
    p_solicitud_id: solicitudId,
    p_contacto: contacto || null,
    p_periodo: cleanPeriodo || null,
  });
  if (error && /p_periodo|function public\.vote_solicitud/i.test(error.message || "")) {
    const fallbackRes = await client.rpc("vote_solicitud", {
      p_solicitud_id: solicitudId,
      p_contacto: contacto || null,
    });
    data = fallbackRes.data;
    error = fallbackRes.error;
  }
  if (error) throw error;
  return fromDbSolicitud(data);
}

// ---------- MUTACIONES ADMIN ----------

export async function updateProfesorAdmin(profId, updates) {
  const client = requireSupabase();
  const dbUpdates = {};
  if ("nombre" in updates) dbUpdates.nombre = updates.nombre;
  if ("bio" in updates) dbUpdates.bio = updates.bio;
  if ("alerta" in updates) dbUpdates.alerta = updates.alerta;
  if ("facultad" in updates) dbUpdates.facultad = updates.facultad;
  if ("facultades" in updates) dbUpdates.facultades = updates.facultades;
  if ("sede" in updates) dbUpdates.sede = updates.sede;
  if ("sedes" in updates) dbUpdates.sedes = updates.sedes;
  if ("cursos" in updates) dbUpdates.cursos = updates.cursos;
  if ("enMemoria" in updates) dbUpdates.en_memoria = updates.enMemoria;
  if ("mensajeHomenaje" in updates) dbUpdates.mensaje_homenaje = updates.mensajeHomenaje;
  if ("fechasHomenaje" in updates) dbUpdates.fechas_homenaje = updates.fechasHomenaje;
  if ("recomendacionesFacultad" in updates) dbUpdates.recomendaciones_facultad = updates.recomendacionesFacultad;

  const { error } = await client.from("profesores").update(dbUpdates).eq("id", profId);
  if (error) throw error;
}

export async function deleteProfesorAdmin(profId) {
  const client = requireSupabase();
  const { error } = await client.from("profesores").delete().eq("id", profId);
  if (error) throw error;
}

export async function deleteResenaAdmin(resenaId) {
  const client = requireSupabase();
  const { data, error } = await client
    .from("resenas")
    .delete()
    .eq("id", resenaId)
    .select("id");
  if (error) throw error;

  if (!data || data.length === 0) {
    const { data: stillExists, error: checkErr } = await client
      .from("resenas")
      .select("id")
      .eq("id", resenaId)
      .maybeSingle();
    if (checkErr) throw checkErr;
    if (stillExists) {
      throw new Error("No se pudo eliminar la reseña de Supabase (verifica permisos de administrador).");
    }
    return 0;
  }

  return data.length;
}

export async function mergeProfesoresRpc(profEliminarId, profDestinoId) {
  const client = requireSupabase();
  const { data, error } = await client.rpc("merge_profesores", {
    p_eliminar_id: profEliminarId,
    p_destino_id: profDestinoId,
  });
  if (error) throw error;
  return data;
}

export async function updateProfesoresCursosBatch(updatesList) {
  const client = requireSupabase();
  await Promise.all(
    updatesList.map(async ({ id, cursos }) => {
      const { error } = await client.from("profesores").update({ cursos }).eq("id", id);
      if (error) throw error;
    })
  );
}

export async function updateSolicitudesCursoBatch(updatesList) {
  const client = requireSupabase();
  await Promise.all(
    updatesList.map(async ({ id, curso }) => {
      const { error } = await client.from("solicitudes").update({ curso }).eq("id", id);
      if (error) throw error;
    })
  );
}

export async function insertNoticiaPublic({ titulo, contenido, imagenUrl }) {
  const client = requireSupabase();
  const payload = {
    id: generateId(),
    titulo: (titulo || "").trim(),
    contenido: (contenido || "").trim(),
    imagen_url: (imagenUrl || "").trim(),
    link: "",
    autor_tipo: "comunidad",
  };
  const { error } = await client.from("noticias").insert(payload);
  if (error) throw error;
  return fromDbNoticia({ ...payload, created_at: new Date().toISOString() });
}

export async function insertNoticiaAdmin({ titulo, contenido, imagenUrl, link }) {
  const client = requireSupabase();
  const payload = {
    id: generateId(),
    titulo: (titulo || "").trim(),
    contenido: (contenido || "").trim(),
    imagen_url: (imagenUrl || "").trim(),
    link: (link || "").trim(),
    autor_tipo: "admin",
  };
  const { error } = await client.from("noticias").insert(payload);
  if (error) throw error;
  return fromDbNoticia({ ...payload, created_at: new Date().toISOString() });
}

export async function deleteNoticiaAdmin(id, imagenUrl = "") {
  const client = requireSupabase();
  const { error } = await client.from("noticias").delete().eq("id", id);
  if (error) throw error;
  await deleteNoticiaImageIfManaged(imagenUrl);
}

export async function updateFeedbackAdmin(id, updates) {
  const client = requireSupabase();
  const dbUpdates = {};
  if ("estado" in updates) dbUpdates.estado = updates.estado;
  if ("respuesta" in updates) dbUpdates.respuesta = updates.respuesta;
  if ("esPublico" in updates) dbUpdates.es_publico = updates.esPublico;
  if ("respondidoAt" in updates) dbUpdates.respondido_at = updates.respondidoAt;

  const { error } = await client.from("feedbacks").update(dbUpdates).eq("id", id);
  if (error) throw error;
}

export async function deleteFeedbackAdmin(id) {
  const client = requireSupabase();
  const { error } = await client.from("feedbacks").delete().eq("id", id);
  if (error) throw error;
}

export async function updateReportesEstadoAdmin(reportIds, estado) {
  const client = requireSupabase();
  const { error } = await client.from("reportes").update({ estado }).in("id", reportIds);
  if (error) throw error;
}

export async function deleteReporteAdmin(id) {
  const client = requireSupabase();
  const { error } = await client.from("reportes").delete().eq("id", id);
  if (error) throw error;
}

export async function deleteSolicitudAdmin(id) {
  const client = requireSupabase();
  const { error } = await client.from("solicitudes").delete().eq("id", id);
  if (error) throw error;
}
