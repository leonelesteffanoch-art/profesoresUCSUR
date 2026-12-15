import { useState, useMemo } from "react";
import { supabase } from "../services/supabase.js";
import { SeoHead } from "../components/SEO/SeoHead.jsx";
import { B, OR, CRIT, SEDES, FACULTADES, FAC_COLOR, FAC_EMOJI } from "../constants.js";
import { Avatar } from "../components/UI/Avatar.jsx";
import { RatingChip } from "../components/UI/RatingChip.jsx";
import {
  BookIcon,
  LayoutGridIcon,
  WandIcon,
  UsersIcon,
  MessageIcon,
  BallotIcon,
  MegaphoneIcon,
  AlertTriangleIcon,
  LightbulbIcon,
  ArchiveIcon,
  LockIcon,
  LogOutIcon,
  SettingsIcon,
  SparklesIcon,
  CheckIcon,
  ShieldIcon,
  ArrowRightIcon,
} from "../components/UI/Icons.jsx";
import { formatFecha, toMillis, avg, ratingColor, normalizeText, capitalizeName, formatCourseName, normalizeCourseKey, scoreCourseQuality, resolveCanonicalCourse, courseSimilarity, validateCourseInput, isScoredReview } from "../utils/helpers.js";
import { uploadNoticiaImage } from "../utils/imageUpload.js";

export default function Admin({
  adminUser,
  adminEmail, setAdminEmail,
  adminPass, setAdminPass,
  adminLoading, setAdminLoading,
  profesores,
  todasResenas,
  cargarTodasLasResenas,
  reportes,
  noticias,
  feedbacks,
  solicitudes,
  navigate,
  showToast,
  eliminarResena,
  eliminarProfesor,
  eliminarCurso,
  adminAgregarCurso,
  crearNoticia,
  eliminarNoticia,
  eliminarFeedback,
  destruirFeedback,
  responderFeedback,
  editarProfesor,
  editCursoProf, setEditCursoProf,
  editCursoVal, setEditCursoVal,
  fusionarCursosGlobal,
  autoUnificarCursosGlobal,
  eliminarCursoGlobal,
  dividirCursoGlobal,
  fusionarProfesores,
  aplicarSugerenciaFacultad,
  rechazarSugerenciaFacultad,
  limpiarTodasSugerencias,
  actualizarEstadoReportes,
  destruirReporte: destruirReporteProp,
  verificarResenasBorradas,
  purgarResenasHuerfanas,
  eliminarSolicitud,
}) {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [maintSubTab, setMaintSubTab] = useState("asistente");
  const [feedbackSubTab, setFeedbackSubTab] = useState("pending");

  const [notiTitulo, setNotiTitulo] = useState("");
  const [notiContenido, setNotiContenido] = useState("");
  const [notiImagen, setNotiImagen] = useState("");
  const [notiLink, setNotiLink] = useState("");
  const [notiUploadingImg, setNotiUploadingImg] = useState(false);

  const [replyFeedbackId, setReplyFeedbackId] = useState(null);
  const [replyFeedbackText, setReplyFeedbackText] = useState("");

  const [editProfDetailsId, setEditProfDetailsId] = useState(null);
  const [editProfDetailsNombre, setEditProfDetailsNombre] = useState("");
  const [editProfDetailsBio, setEditProfDetailsBio] = useState("");
  const [editProfDetailsSedes, setEditProfDetailsSedes] = useState([]);
  const [editProfDetailsAlerta, setEditProfDetailsAlerta] = useState("");
  const [editProfDetailsFacultades, setEditProfDetailsFacultades] = useState([]);
  const [editProfDetailsEnMemoria, setEditProfDetailsEnMemoria] = useState(false);
  const [editProfDetailsMensajeHomenaje, setEditProfDetailsMensajeHomenaje] = useState("");
  const [editProfDetailsFechasHomenaje, setEditProfDetailsFechasHomenaje] = useState("");

  // Filtros Profesores
  const [busquedaAdmin, setBusquedaAdmin] = useState("");
  const [facFiltroAdmin, setFacFiltroAdmin] = useState("Todas");
  const [sedeFiltroAdmin, setSedeFiltroAdmin] = useState("Todas");
  const [quickFilterProf, setQuickFilterProf] = useState("todos"); // todos | sugerencias | alertas | sin_resenas
  const [ordenProfAdmin, setOrdenProfAdmin] = useState("rating_desc");

  // Filtros Reseñas
  const [busquedaResena, setBusquedaResena] = useState("");
  const [facFiltroResena, setFacFiltroResena] = useState("Todas");
  const [ordenResena, setOrdenResena] = useState("recientes");

  // Paginación Admin
  const adminProfFilterKey = `${busquedaAdmin}|${facFiltroAdmin}|${sedeFiltroAdmin}|${quickFilterProf}|${ordenProfAdmin}`;
  const [adminProfPagination, setAdminProfPagination] = useState({ key: adminProfFilterKey, count: 25 });
  const visibleAdminProfCount = adminProfPagination.key === adminProfFilterKey ? adminProfPagination.count : 25;

  const resenasFilterKey = `${busquedaResena}|${facFiltroResena}|${ordenResena}`;
  const [resenasPagination, setResenasPagination] = useState({ key: resenasFilterKey, count: 25 });
  const visibleResenasCount = resenasPagination.key === resenasFilterKey ? resenasPagination.count : 25;

  // Fusión y división de cursos
  const [fusionarCursoMalo, setFusionarCursoMalo] = useState("");
  const [fusionarCursoBueno, setFusionarCursoBueno] = useState("");
  const [dividirCursoSel, setDividirCursoSel] = useState("");
  const [dividirCursosNuevos, setDividirCursosNuevos] = useState("");

  // Paginación Historial
  const [visibleArchivedReports, setVisibleArchivedReports] = useState(15);
  const [visibleArchivedFeedbacks, setVisibleArchivedFeedbacks] = useState(15);

  // Verificación de reseñas sobrevivientes en reportes archivados como borrada
  const [checkingOrphanReviews, setCheckingOrphanReviews] = useState(false);
  const [orphanReviews, setOrphanReviews] = useState(null);
  const [purgingOrphanReviews, setPurgingOrphanReviews] = useState(false);

  // Catálogo Maestro de Cursos en Mantenimiento
  const [busquedaCatalogoCurso, setBusquedaCatalogoCurso] = useState("");
  const [facFiltroCatalogo, setFacFiltroCatalogo] = useState("Todas");
  const [ordenCatalogo, setOrdenCatalogo] = useState("az");
  const [renombrandoCurso, setRenombrandoCurso] = useState(null);
  const [nuevoNombreCurso, setNuevoNombreCurso] = useState("");
  const [selectedCatalogCursos, setSelectedCatalogCursos] = useState([]);
  const [batchTargetCurso, setBatchTargetCurso] = useState("");
  const [expandedProfsCurso, setExpandedProfsCurso] = useState(null);

  const [ignoredCoursePairs, setIgnoredCoursePairs] = useState(() => {
    try { return JSON.parse(localStorage.getItem("rmp_ignored_course_pairs") || "[]"); }
    catch { return []; }
  });

  const ignoreCoursePair = (pairId) => {
    setIgnoredCoursePairs(prev => {
      const next = [...new Set([...prev, pairId])];
      try { localStorage.setItem("rmp_ignored_course_pairs", JSON.stringify(next)); } catch (err) { console.warn("No se pudo guardar pares ignorados:", err); }
      return next;
    });
    showToast("👌 Sugerencia ignorada para futuras revisiones.");
  };

  const resetIgnoredCoursePairs = () => {
    setIgnoredCoursePairs([]);
    try { localStorage.removeItem("rmp_ignored_course_pairs"); } catch (err) { console.warn("No se pudo limpiar pares ignorados:", err); }
    showToast("🔄 Pares ignorados restablecidos.");
  };

  const pendingReportes = useMemo(() => reportes.filter(r => r.estado === "pendiente"), [reportes]);
  const archivedReportes = useMemo(() => reportes.filter(r => r.estado !== "pendiente"), [reportes]);

  const groupedPendingReportes = useMemo(() => {
    const totalByResId = new Map();
    for (const r of reportes) {
      if (!r.resId) continue;
      totalByResId.set(r.resId, (totalByResId.get(r.resId) || 0) + 1);
    }
    const groups = new Map();
    for (const r of pendingReportes) {
      const key = r.resId || r.id;
      const ms = toMillis(r.fecha);
      const prev = groups.get(key);
      if (!prev) {
        groups.set(key, {
          key,
          rep: r,
          count: 1,
          totalCount: r.resId ? (totalByResId.get(r.resId) || 1) : 1,
          latestFecha: r.fecha,
          latestMs: ms,
          firstFecha: r.fecha,
          firstMs: ms,
        });
      } else {
        prev.count += 1;
        if (ms > prev.latestMs) {
          prev.latestMs = ms;
          prev.latestFecha = r.fecha;
          prev.rep = r;
        }
        if (ms > 0 && (prev.firstMs === 0 || ms < prev.firstMs)) {
          prev.firstMs = ms;
          prev.firstFecha = r.fecha;
        }
      }
    }
    return [...groups.values()].sort((a, b) => b.count - a.count || b.latestMs - a.latestMs);
  }, [reportes, pendingReportes]);

  const groupedArchivedReportes = useMemo(() => {
    const groups = new Map();
    for (const r of archivedReportes) {
      const key = `${r.resId || r.id}_${r.estado}`;
      const prev = groups.get(key);
      if (!prev) {
        groups.set(key, { key, rep: r, ids: [r.id], count: 1 });
      } else {
        prev.ids.push(r.id);
        prev.count += 1;
      }
    }
    return [...groups.values()];
  }, [archivedReportes]);
  const pendingFeedbacks = feedbacks?.filter(f => f.estado !== "archivado") || [];
  const archivedFeedbacks = feedbacks?.filter(f => f.estado === "archivado") || [];
  const unrepliedFeedbacksCount = pendingFeedbacks.filter(f => !f.respuesta).length;
  const profsWithSugerenciasCount = profesores.filter(p => p.recomendacionesFacultad && Object.keys(p.recomendacionesFacultad).length > 0).length;

  const allCursosAdmin = useMemo(() => {
    return [...new Set(profesores.flatMap(p => p.cursos || []))].sort((a, b) => a.localeCompare(b, "es"));
  }, [profesores]);

  const conteoCursos = useMemo(() => {
    const map = {};
    profesores.forEach(p => {
      (p.cursos || []).forEach(c => {
        map[c] = (map[c] || 0) + 1;
      });
    });
    return map;
  }, [profesores]);

  const courseMeta = useMemo(() => {
    const map = {};
    profesores.forEach(p => {
      const pFacs = p.facultades || [p.facultad].filter(Boolean);
      (p.cursos || []).forEach(c => {
        if (!map[c]) map[c] = { profs: [], facs: new Set() };
        map[c].profs.push({ id: p.id, nombre: p.nombre, facultades: pFacs });
        pFacs.forEach(f => map[c].facs.add(f));
      });
    });
    Object.values(map).forEach(entry => {
      entry.profs.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
      entry.facs = [...entry.facs];
    });
    return map;
  }, [profesores]);

  const filteredCatalogoCursos = useMemo(() => {
    const q = normalizeText(busquedaCatalogoCurso);
    return allCursosAdmin
      .filter(c => {
        if (facFiltroCatalogo !== "Todas" && !(courseMeta[c]?.facs || []).includes(facFiltroCatalogo)) return false;
        if (!q) return true;
        return normalizeText(c).includes(q) || (courseMeta[c]?.profs || []).some(p => normalizeText(p.nombre).includes(q));
      })
      .sort((a, b) => {
        if (ordenCatalogo === "profs_desc") {
          return (conteoCursos[b] || 0) - (conteoCursos[a] || 0) || a.localeCompare(b, "es");
        }
        if (ordenCatalogo === "profs_asc") {
          return (conteoCursos[a] || 0) - (conteoCursos[b] || 0) || a.localeCompare(b, "es");
        }
        return a.localeCompare(b, "es");
      });
  }, [allCursosAdmin, busquedaCatalogoCurso, facFiltroCatalogo, ordenCatalogo, courseMeta, conteoCursos]);

  // Diagnóstico inteligente pre-calculado para mostrar contadores en tiempo real
  const diagnostico = useMemo(() => {
    const keyMap = {};
    allCursosAdmin.forEach(c => {
      const k = normalizeCourseKey(c);
      if (!k) return;
      if (!keyMap[k]) keyMap[k] = [];
      keyMap[k].push(c);
    });

    const autoReemplazos = {};

    Object.values(keyMap).forEach(variantes => {
      const candidatos = [...variantes].sort((a, b) => {
        const diffScore = scoreCourseQuality(b) - scoreCourseQuality(a);
        if (diffScore !== 0) return diffScore;
        return (conteoCursos[b] || 0) - (conteoCursos[a] || 0);
      });
      const mejorExistente = candidatos[0];
      const formateado = formatCourseName(mejorExistente);
      let ganador = scoreCourseQuality(formateado) > scoreCourseQuality(mejorExistente) ? formateado : mejorExistente;

      const canonical = resolveCanonicalCourse(ganador, allCursosAdmin);
      if (canonical && canonical !== ganador && (scoreCourseQuality(canonical) > scoreCourseQuality(ganador) || normalizeCourseKey(canonical) !== normalizeCourseKey(ganador))) {
        ganador = canonical;
      }

      variantes.forEach(v => {
        if (v !== ganador) {
          autoReemplazos[v] = ganador;
        }
      });
    });

    // Resolver posibles cadenas (A -> B -> C) para garantizar un único destino final
    Object.keys(autoReemplazos).forEach(src => {
      let dest = autoReemplazos[src];
      let hops = 0;
      while (autoReemplazos[dest] && autoReemplazos[dest] !== dest && hops < 3) {
        dest = autoReemplazos[dest];
        hops++;
      }
      autoReemplazos[src] = dest;
    });

    const autoCambiosLista = Object.entries(autoReemplazos).map(([de, a]) => ({
      de,
      a,
      profes: conteoCursos[de] || 0
    }));

    const exactDuplicateGroups = Object.values(keyMap).filter(arr => arr.length > 1);
    const fuzzySimilarGroups = [];
    const keys = Object.keys(keyMap);
    for (let i = 0; i < keys.length; i++) {
      for (let j = i + 1; j < keys.length; j++) {
        const repA = keyMap[keys[i]][0];
        const repB = keyMap[keys[j]][0];
        const sim = courseSimilarity(repA, repB);
        if (sim >= 0.84 && sim < 1) {
          const pairId = [keys[i], keys[j]].sort().join("|||");
          if (!ignoredCoursePairs.includes(pairId)) {
            fuzzySimilarGroups.push({
              id: pairId,
              courses: [...keyMap[keys[i]], ...keyMap[keys[j]]]
            });
          }
        }
      }
    }

    const cursosSospechosos = allCursosAdmin
      .map(c => ({ curso: c, check: validateCourseInput(c), profes: conteoCursos[c] || 0 }))
      .filter(x => !x.check.valid);

    const profDuplicates = [];
    const normProfs = profesores.map(p => ({ ...p, normName: normalizeText(p.nombre) }));
    const getWordSet = name => new Set(name.split(" ").filter(w => w.length > 2));
    for (let i = 0; i < normProfs.length; i++) {
      for (let j = i + 1; j < normProfs.length; j++) {
        const set1 = getWordSet(normProfs[i].normName);
        const set2 = getWordSet(normProfs[j].normName);
        let common = 0;
        set1.forEach(w => { if (set2.has(w)) common++; });
        if (normProfs[i].normName === normProfs[j].normName || (common >= 2 && (common === set1.size || common === set2.size))) {
          profDuplicates.push({ p1: normProfs[i], p2: normProfs[j] });
        }
      }
    }

    const courseDuplicatesInProf = [];
    profesores.forEach(p => {
      const cMap = {};
      (p.cursos || []).forEach(c => {
        const nc = normalizeCourseKey(c);
        if (!cMap[nc]) cMap[nc] = [];
        cMap[nc].push(c);
      });
      Object.values(cMap).forEach(arr => {
        if (arr.length > 1) {
          courseDuplicatesInProf.push({ prof: p, courses: arr });
        }
      });
    });

    const uppercaseProfs = profesores.filter(p => p.nombre && p.nombre.trim().length > 0 && p.nombre.toUpperCase() === p.nombre && /[A-Z]/.test(p.nombre));
    const totalIssues = autoCambiosLista.length + fuzzySimilarGroups.length + cursosSospechosos.length + profDuplicates.length + uppercaseProfs.length;

    return {
      autoReemplazos,
      autoCambiosLista,
      exactDuplicateGroups,
      fuzzySimilarGroups,
      cursosSospechosos,
      profDuplicates,
      courseDuplicatesInProf,
      uppercaseProfs,
      totalIssues
    };
  }, [allCursosAdmin, conteoCursos, profesores, ignoredCoursePairs]);

  const filteredProfesores = profesores
    .filter(p => normalizeText(p.nombre).includes(normalizeText(busquedaAdmin)) || p.cursos?.some(c => normalizeText(c).includes(normalizeText(busquedaAdmin))))
    .filter(p => facFiltroAdmin === "Todas" || p.facultades?.includes(facFiltroAdmin))
    .filter(p => sedeFiltroAdmin === "Todas" || (sedeFiltroAdmin === "Sin Sede" ? (!p.sedes || p.sedes.length === 0) : p.sedes?.includes(sedeFiltroAdmin)))
    .filter(p => {
      if (quickFilterProf === "sugerencias") return p.recomendacionesFacultad && Object.keys(p.recomendacionesFacultad).length > 0;
      if (quickFilterProf === "alertas") return !!p.alerta;
      if (quickFilterProf === "sin_resenas") return (p.totalReseñas || 0) === 0;
      if (quickFilterProf === "homenaje") return !!p.enMemoria;
      return true;
    })
    .sort((a, b) => {
      if (ordenProfAdmin === "rating_desc") return (b.rating || 0) - (a.rating || 0);
      if (ordenProfAdmin === "rating_asc") return (a.rating || 0) - (b.rating || 0);
      if (ordenProfAdmin === "resenas_desc") return (b.totalReseñas || 0) - (a.totalReseñas || 0);
      if (ordenProfAdmin === "nombre_asc") return a.nombre.localeCompare(b.nombre);
      return 0;
    });

  const filteredResenas = todasResenas
    .filter(r => r.texto?.toLowerCase().includes(busquedaResena.toLowerCase()) || r.profNombre?.toLowerCase().includes(busquedaResena.toLowerCase()) || r.curso?.toLowerCase().includes(busquedaResena.toLowerCase()))
    .filter(r => facFiltroResena === "Todas" || r.profFac === facFiltroResena)
    .sort((a, b) => {
      if (ordenResena === "recientes") return toMillis(b.createdAt) - toMillis(a.createdAt);
      if (ordenResena === "antiguas") return toMillis(a.createdAt) - toMillis(b.createdAt);
      const avgA = isScoredReview(a) ? avg(CRIT.map(c => Number(a.criterios?.[c] || 0))) : -1;
      const avgB = isScoredReview(b) ? avg(CRIT.map(c => Number(b.criterios?.[c] || 0))) : -1;
      if (ordenResena === "rating_desc") return avgB - avgA;
      if (ordenResena === "rating_asc") return avgA - avgB;
      return 0;
    });

  const handleCrearNoticia = async () => {
    if (!notiTitulo.trim() || !notiContenido.trim()) {
      alert("Título y contenido son obligatorios.");
      return;
    }
    await crearNoticia(notiTitulo, notiContenido, notiImagen, notiLink);
    setNotiTitulo("");
    setNotiContenido("");
    setNotiImagen("");
    setNotiLink("");
  };

  const handleLogin = async () => {
    if (!supabase) {
      showToast("❌ Supabase no está configurado.");
      return;
    }
    setAdminLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: adminEmail.trim(),
        password: adminPass,
      });
      if (error) throw error;
      setAdminEmail("");
      setAdminPass("");
    } catch (e) {
      console.error("Error al iniciar sesión admin:", e);
      showToast("❌ Correo o contraseña incorrectos.");
    } finally {
      setAdminLoading(false);
    }
  };

  const handleEliminarReporte = async (rep, resena, prof) => {
    const targetResId = resena?.id || rep.resId;
    if (!targetResId) {
      showToast("❌ Este reporte no tiene un ID de reseña válido.");
      return;
    }
    try {
      const deleted = await eliminarResena(prof || rep.profId, resena || targetResId);
      if (!deleted) return;
      const relatedReports = reportes.filter(r => r.resId === rep.resId && r.estado === "pendiente");
      const ids = relatedReports.length > 0 ? relatedReports.map(r => r.id) : [rep.id];
      await actualizarEstadoReportes(ids, "borrada");
      showToast("🗑️ Reseña eliminada de la base de datos y reporte archivado.");
    } catch (e) {
      console.error("Error al eliminar reporte:", e);
      showToast(`❌ ${e?.message || "Error al eliminar."}`);
    }
  };

  const handleIgnorarReporte = async (rep) => {
    try {
      const relatedReports = reportes.filter(r => r.resId === rep.resId && r.estado === "pendiente");
      const ids = relatedReports.length > 0 ? relatedReports.map(r => r.id) : [rep.id];
      await actualizarEstadoReportes(ids, "ignorada");
      showToast("✅ Reporte descartado (Archivado).");
    } catch (e) {
      console.error("Error al descartar reporte:", e);
      showToast("❌ Error al descartar.");
    }
  };

  const destruirReporteGrupo = async (ids) => {
    try {
      await Promise.all(ids.map(id => destruirReporteProp(id)));
      showToast("🗑️ Reporte eliminado permanentemente.");
    } catch (e) {
      console.error("Error al destruir reporte:", e);
      showToast("❌ Error al eliminar.");
    }
  };

  if (!adminUser) {
    return (
      <div className="admin-login-wrap">
        <SeoHead
          title="Administración | ProfesoresUCSUR"
          description="Panel interno de administración de ProfesoresUCSUR."
          path="/admin"
          noindex
        />
        <div className="admin-login-card fade-in">
          <div className="prof-card-accent-bar" style={{ background: "var(--spectrum-bar)" }} />
          <div className="bento-icon-pill" style={{ display: "flex", width: 58, height: 58, borderRadius: 18, margin: "0 auto 16px", "--bento-accent": "#0ea5e9" }}>
            <LockIcon size={25} />
          </div>
          <div className="section-kicker section-kicker--cyan" style={{ display: "flex", justifyContent: "center", marginBottom: 8 }}>
            ACCESO RESTRINGIDO // UCSUR
          </div>
          <h1 style={{ fontFamily: "var(--font-display)", fontSize: 26, fontWeight: 700, color: "var(--text-dark)", letterSpacing: "-0.03em", marginBottom: 6 }}>
            Centro de <em className="cinema-em">Administración</em>
          </h1>
          <p style={{ fontSize: 13.5, color: "var(--text-muted)", marginBottom: 26, fontWeight: 500, lineHeight: 1.5 }}>
            Inicia sesión con tu cuenta de administrador para moderar reseñas y mantener la plataforma.
          </p>
          <input className="input" type="email" value={adminEmail} onChange={e => setAdminEmail(e.target.value)} placeholder="Correo electrónico" style={{ marginBottom: 12, padding: "14px 16px" }} />
          <input className="input" type="password" value={adminPass} onChange={e => setAdminPass(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter") handleLogin(); }}
            placeholder="Contraseña" style={{ marginBottom: 18, padding: "14px 16px" }} />
          <button
            type="button"
            className="btn-cta"
            style={{ width: "100%", padding: 15, fontSize: 15, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8 }}
            disabled={adminLoading}
            onClick={handleLogin}
          >
            <span>{adminLoading ? "Verificando acceso..." : "Ingresar al Panel"}</span>
            {!adminLoading && <ArrowRightIcon size={16} />}
          </button>
        </div>
      </div>
    );
  }

  const navItems = [
    { id: "dashboard", Icon: LayoutGridIcon, label: "Centro de Control", section: "GENERAL" },
    { id: "mantenimiento", Icon: WandIcon, label: "Cursos y Limpieza", badge: diagnostico.totalIssues, badgeColor: OR, section: "GENERAL" },
    { id: "profesores", Icon: UsersIcon, label: "Profesores", badge: profsWithSugerenciasCount, badgeColor: "#F59E0B", section: "GESTIÓN" },
    { id: "resenas", Icon: MessageIcon, label: "Reseñas", section: "GESTIÓN" },
    { id: "solicitudes", Icon: BallotIcon, label: "Secciones Pedidas", badge: solicitudes?.length || 0, badgeColor: B, section: "GESTIÓN" },
    { id: "noticias", Icon: MegaphoneIcon, label: "Avisos y Publicaciones", section: "GESTIÓN" },
    { id: "reportes", Icon: AlertTriangleIcon, label: "Reportes", badge: groupedPendingReportes.length, badgeColor: "#EF4444", section: "MODERACIÓN" },
    { id: "feedbacks", Icon: LightbulbIcon, label: "Buzón Sugerencias", badge: unrepliedFeedbacksCount, badgeColor: "#EAB308", section: "MODERACIÓN" },
    { id: "archivo", Icon: ArchiveIcon, label: "Historial", section: "MODERACIÓN" }
  ];

  const totalResenasGlobal = profesores.reduce((sum, p) => sum + (p.totalReseñas || 0), 0);

  return (
    <div className="admin-shell">
      <SeoHead
        title="Administración | ProfesoresUCSUR"
        description="Panel interno de administración de ProfesoresUCSUR."
        path="/admin"
        noindex
      />
      {/* SIDEBAR EN ESCRITORIO */}
      <aside className="card admin-sidebar">
        <div className="admin-sidebar-brand">
          <div className="admin-sidebar-avatar">
            <SettingsIcon size={19} />
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontFamily: "var(--font-display)", fontSize: 15, fontWeight: 700, color: "var(--text-dark)" }}>Admin UCSUR</div>
            <div className="font-mono" style={{ fontSize: 10.5, color: "var(--text-light)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{adminUser.email}</div>
          </div>
        </div>

        {["GENERAL", "GESTIÓN", "MODERACIÓN"].map(sec => (
          <div key={sec} style={{ marginBottom: 6 }}>
            <div className="admin-nav-section-label">{sec}</div>
            {navItems.filter(item => item.section === sec).map(item => {
              const IconComp = item.Icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`admin-nav-btn${isActive ? " active" : ""}`}
                >
                  <span style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                    <IconComp size={16} style={{ color: isActive ? "#38bdf8" : "var(--text-light)" }} />
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.label}</span>
                  </span>
                  {item.badge > 0 && (
                    <span className="font-mono tabular-nums" style={{
                      background: isActive ? "var(--primary-blue)" : item.badgeColor,
                      color: "#fff",
                      fontSize: 10.5,
                      fontWeight: 700,
                      padding: "2px 8px",
                      borderRadius: 999,
                      flexShrink: 0
                    }}>
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}

        <div style={{ marginTop: 8, paddingTop: 12, borderTop: "1px solid var(--border-color)" }}>
          <button
            type="button"
            className="btn btn-ghost"
            style={{ width: "100%", fontSize: 12.5, padding: "10px", gap: 7 }}
            onClick={async () => { if (supabase) await supabase.auth.signOut(); navigate("home"); }}
          >
            <LogOutIcon size={14} />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      {/* CONTENIDO PRINCIPAL */}
      <div style={{ minWidth: 0 }}>
        {/* Barra superior compacta en Móvil */}
        <div className="admin-mobile-tabs hide-scrollbar">
          {navItems.map(item => {
            const IconComp = item.Icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`admin-subtab-btn${isActive ? " active" : ""}`}
                style={{ padding: "8px 13px", borderRadius: 999, fontSize: 12.5 }}
              >
                <IconComp size={14} />
                <span>{item.label}</span>
                {item.badge > 0 && (
                  <span className="font-mono tabular-nums" style={{
                    background: isActive ? "var(--primary-blue)" : item.badgeColor,
                    color: "#fff",
                    fontSize: 10,
                    fontWeight: 700,
                    padding: "1px 6px",
                    borderRadius: 999
                  }}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
          <button
            type="button"
            className="admin-subtab-btn"
            style={{ padding: "8px 13px", borderRadius: 999, fontSize: 12, color: "var(--danger-text)", borderColor: "var(--danger-border)" }}
            onClick={async () => { if (supabase) await supabase.auth.signOut(); navigate("home"); }}
          >
            <LogOutIcon size={13} />
            <span>Salir</span>
          </button>
        </div>

        {/* 📊 TAB 1: DASHBOARD INTERACTIVO ("CENTRO DE CONTROL") */}
        {activeTab === "dashboard" && (
          <div className="fade-in" style={{ display: "flex", flexDirection: "column", gap: 22 }}>
            {/* Banner de Bienvenida estilo Hero Acerca */}
            <section className="page-hero" style={{ marginBottom: 0 }}>
              <div className="page-hero-grid" aria-hidden="true" />
              <div className="page-hero-beam" aria-hidden="true" />
              <div className="page-hero-inner" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 18 }}>
                <div>
                  <div className="page-hero-eyebrow">
                    <SparklesIcon size={13} style={{ color: "#fde68a" }} />
                    <span>Panel de Control // Tiempo real</span>
                  </div>
                  <h2 className="page-hero-title" style={{ marginBottom: 8 }}>
                    Centro de Control <em className="cinema-em">UCSUR</em>
                  </h2>
                  <p className="page-hero-subtitle">
                    Limpia cursos duplicados en 1 clic, modera reportes y gestiona toda la comunidad estudiantil desde un solo lugar.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => { setActiveTab("mantenimiento"); setMaintSubTab("asistente"); }}
                  className="btn-cta"
                  style={{ padding: "12px 20px", display: "inline-flex", alignItems: "center", gap: 8, flexShrink: 0 }}
                >
                  <WandIcon size={15} />
                  <span>Ir al Limpiador ({diagnostico.autoCambiosLista.length})</span>
                </button>
              </div>
            </section>

            {/* Tarjetas KPI Bento Interactivas */}
            <div className="admin-kpi-grid">
              {[
                { label: "Profesores", n: profesores.length, sub: `${profesores.filter(p => (p.totalReseñas || 0) === 0).length} sin reseñas`, Icon: UsersIcon, color: "#38bdf8", tab: "profesores" },
                { label: "Cursos Únicos", n: allCursosAdmin.length, sub: diagnostico.autoCambiosLista.length > 0 ? `${diagnostico.autoCambiosLista.length} por unificar` : "Catálogo limpio", Icon: BookIcon, color: "#a855f7", tab: "mantenimiento" },
                { label: "Reseñas Totales", n: totalResenasGlobal, sub: todasResenas.length ? `${todasResenas.length} cargadas` : "Clic para inspeccionar", Icon: MessageIcon, color: "#10b981", tab: "resenas" },
                { label: "Reportes Pendientes", n: groupedPendingReportes.length, sub: groupedPendingReportes.length > 0 ? `${pendingReportes.length} ${pendingReportes.length === 1 ? "reporte en total" : "reportes acumulados"}` : "Todo en orden", Icon: AlertTriangleIcon, color: "#ef4444", tab: "reportes" },
                { label: "Sugerencias Facultad", n: profsWithSugerenciasCount, sub: "Enviadas por alumnos", Icon: LightbulbIcon, color: "#f59e0b", tab: "profesores", action: () => { setActiveTab("profesores"); setQuickFilterProf("sugerencias"); } },
                { label: "Buzón sin responder", n: unrepliedFeedbacksCount, sub: `${pendingFeedbacks.length} activas en total`, Icon: MegaphoneIcon, color: "#ec4899", tab: "feedbacks" }
              ].map(s => {
                const IconComp = s.Icon;
                return (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => s.action ? s.action() : setActiveTab(s.tab)}
                    className="admin-kpi-card"
                    style={{ "--bento-accent": s.color }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%" }}>
                      <span className="bento-icon-pill" style={{ "--bento-accent": s.color }}>
                        <IconComp size={18} />
                      </span>
                      <span className="font-mono" style={{ fontSize: 10.5, color: "var(--text-light)", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 4 }}>
                        <span>VER</span>
                        <ArrowRightIcon size={11} />
                      </span>
                    </div>
                    <div>
                      <div className="tabular-nums" style={{ fontFamily: "var(--font-display)", fontSize: 30, fontWeight: 700, color: "var(--text-dark)", lineHeight: 1.05 }}>{s.n}</div>
                      <div style={{ fontSize: 13.5, color: "var(--text-dark)", fontWeight: 700, marginTop: 4 }}>{s.label}</div>
                      <div style={{ fontSize: 11.5, color: s.color, fontWeight: 700, marginTop: 3 }}>{s.sub}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Acciones Rápidas de Salud + Distribución por Facultad */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 18 }}>
              {/* Tarjeta de Diagnóstico Rápido */}
              <div className="bento-card card-pad" style={{ "--bento-accent": "#38bdf8" }}>
                <div className="section-kicker section-kicker--cyan" style={{ marginBottom: 4 }}>SALUD DE DATOS // DIAGNÓSTICO</div>
                <h3 style={{ fontFamily: "var(--font-display)", fontSize: 17.5, fontWeight: 700, color: "var(--text-dark)", marginBottom: 16, display: "flex", alignItems: "center", gap: 9 }}>
                  <span className="bento-icon-pill" style={{ width: 32, height: 32, borderRadius: 10, "--bento-accent": "#38bdf8" }}>
                    <ShieldIcon size={16} />
                  </span>
                  <span>Diagnóstico Rápido de Base</span>
                </h3>
                <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                  {[
                    {
                      label: "Cursos con variaciones o tildes faltantes",
                      count: diagnostico.autoCambiosLista.length,
                      okText: "0 pendientes",
                      go: () => { setActiveTab("mantenimiento"); setMaintSubTab("asistente"); }
                    },
                    {
                      label: "Cursos con nombres parecidos (typos)",
                      count: diagnostico.fuzzySimilarGroups.length,
                      okText: "Sin typos",
                      go: () => { setActiveTab("mantenimiento"); setMaintSubTab("asistente"); }
                    },
                    {
                      label: "Cursos sospechosos o combinados",
                      count: diagnostico.cursosSospechosos.length,
                      okText: "Sin inválidos",
                      go: () => { setActiveTab("mantenimiento"); setMaintSubTab("asistente"); }
                    },
                    {
                      label: "Profesores posiblemente duplicados",
                      count: diagnostico.profDuplicates.length,
                      okText: "Sin duplicados",
                      go: () => { setActiveTab("mantenimiento"); setMaintSubTab("profes_dup"); }
                    },
                    {
                      label: "Sugerencias de facultad por aprobar",
                      count: profsWithSugerenciasCount,
                      okText: "Al día",
                      go: () => { setActiveTab("profesores"); setQuickFilterProf("sugerencias"); }
                    }
                  ].map((item, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={item.go}
                      style={{
                        width: "100%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "11px 14px",
                        background: "var(--surface-subtle)",
                        border: "1px solid var(--border-color)",
                        borderRadius: 13,
                        cursor: "pointer",
                        gap: 10,
                        fontFamily: "inherit",
                        textAlign: "left"
                      }}
                    >
                      <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-dark)" }}>{item.label}</span>
                      {item.count > 0 ? (
                        <span className="font-mono tabular-nums" style={{ background: "rgba(249, 115, 22, 0.16)", color: "var(--orange-text)", fontWeight: 700, fontSize: 11.5, padding: "3px 10px", borderRadius: 999, flexShrink: 0 }}>
                          {item.count} →
                        </span>
                      ) : (
                        <span className="font-mono" style={{ color: "var(--green-text)", fontWeight: 700, fontSize: 11.5, flexShrink: 0, display: "inline-flex", alignItems: "center", gap: 4 }}>
                          <CheckIcon size={12} />
                          <span>{item.okText}</span>
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Distribución por Facultad */}
              <div className="bento-card card-pad" style={{ "--bento-accent": "#a855f7" }}>
                <div className="section-kicker" style={{ color: "#a855f7", marginBottom: 4 }}>COBERTURA // FACULTADES</div>
                <h3 style={{ fontFamily: "var(--font-display)", fontSize: 17.5, fontWeight: 700, color: "var(--text-dark)", marginBottom: 16, display: "flex", alignItems: "center", gap: 9 }}>
                  <span className="bento-icon-pill" style={{ width: 32, height: 32, borderRadius: 10, "--bento-accent": "#a855f7" }}>
                    <LayoutGridIcon size={16} />
                  </span>
                  <span>Profesores por Facultad</span>
                </h3>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {FACULTADES.filter(f => f !== "Todas").map(f => {
                    const count = profesores.filter(p => p.facultades?.includes(f)).length;
                    const pct = profesores.length ? Math.round((count / profesores.length) * 100) : 0;
                    const c = FAC_COLOR[f] || B;
                    return (
                      <div key={f} onClick={() => { setActiveTab("profesores"); setFacFiltroAdmin(f); setQuickFilterProf("todos"); }} style={{ cursor: "pointer" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, fontWeight: 700, marginBottom: 4, gap: 8 }}>
                          <span style={{ color: "var(--text-dark)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{FAC_EMOJI[f] || ""} {f}</span>
                          <span className="font-mono tabular-nums" style={{ color: c, flexShrink: 0 }}>{count} ({pct}%)</span>
                        </div>
                        <div style={{ height: 7, background: "var(--surface-subtle)", border: "1px solid var(--border-color)", borderRadius: 999, overflow: "hidden" }}>
                          <div style={{ width: `${pct}%`, height: "100%", background: `linear-gradient(90deg, ${c}, ${c}aa)`, borderRadius: 999 }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 🪄 TAB 2: CURSOS Y LIMPIEZA (ORGANIZADO EN SUB-PESTAÑAS CLARAS) */}
        {activeTab === "mantenimiento" && (
          <div className="fade-in">
            <div className="admin-section-head">
              <div>
                <div className="section-kicker section-kicker--amber" style={{ marginBottom: 5 }}>CATÁLOGO // HIGIENE AUTOMÁTICA</div>
                <h2 style={{ fontFamily: "var(--font-display)", fontSize: 24, fontWeight: 700, color: "var(--text-dark)", letterSpacing: "-0.025em", marginBottom: 4 }}>
                  Centro Inteligente de Cursos y Limpieza
                </h2>
                <p style={{ fontSize: 13.5, color: "var(--text-muted)" }}>
                  Mantén el catálogo limpio, unifica duplicados en 1 clic sin perder reseñas y edita cualquier curso.
                </p>
              </div>
            </div>

            {/* Sub-navegación de Mantenimiento */}
            <div className="admin-subtabs hide-scrollbar">
              {[
                { id: "asistente", label: `Asistente 1-Clic (${diagnostico.autoCambiosLista.length + diagnostico.fuzzySimilarGroups.length + diagnostico.cursosSospechosos.length})` },
                { id: "catalogo", label: `Catálogo Maestro (${allCursosAdmin.length})` },
                { id: "manual", label: "Fusión / División" },
                { id: "profes_dup", label: `Profes Duplicados (${diagnostico.profDuplicates.length + diagnostico.uppercaseProfs.length})` }
              ].map(st => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setMaintSubTab(st.id)}
                  className={`admin-subtab-btn${maintSubTab === st.id ? " active" : ""}`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            {/* SUB-TAB A: ASISTENTE 1-CLIC */}
            {maintSubTab === "asistente" && (
              <div className="fade-in" style={{ display: "flex", flexDirection: "column", gap: 22 }}>
                <div className="bento-card card-pad" style={{ "--bento-accent": "#f97316" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, flexWrap: "wrap", marginBottom: 16 }}>
                    <div style={{ flex: 1, minWidth: 240 }}>
                      <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: `${OR}20`, color: OR, padding: "4px 10px", borderRadius: 12, fontSize: 11, fontWeight: 800, marginBottom: 8 }}>
                        ⚡ UNIFICACIÓN AUTOMÁTICA SEGURA
                      </div>
                      <h4 style={{ fontSize: 18, fontWeight: 800, color: "var(--text-dark)" }}>
                        Auto-Unificar Variaciones y Tildes ({diagnostico.autoCambiosLista.length})
                      </h4>
                      <p style={{ color: "var(--text-muted)", fontSize: 13, marginTop: 4, lineHeight: 1.5 }}>
                        Unifica cursos que son exactamente el mismo pero varían en tildes (`Bioquimica` → `Bioquímica`), conectores, siglas o números (`Calculo 1` → `Cálculo I`). Conserva todos los profesores y sus reseñas.
                      </p>
                    </div>
                    <button
                      className="btn btn-orange"
                      disabled={diagnostico.autoCambiosLista.length === 0 && diagnostico.courseDuplicatesInProf.length === 0}
                      onClick={() => {
                        const mapFinal = { ...diagnostico.autoReemplazos };
                        diagnostico.courseDuplicatesInProf.forEach(d => {
                          const best = [...d.courses].sort((a, b) => scoreCourseQuality(b) - scoreCourseQuality(a))[0];
                          d.courses.forEach(c => { if (c !== best) mapFinal[c] = best; });
                        });
                        autoUnificarCursosGlobal(
                          mapFinal,
                          `¿Aplicar ${diagnostico.autoCambiosLista.length} unificaciones automáticas de cursos en toda la base de datos?`
                        );
                      }}
                      style={{ padding: "13px 22px", fontSize: 14, flexShrink: 0 }}
                    >
                      🪄 Unificar Todo en 1 Clic ({diagnostico.autoCambiosLista.length})
                    </button>
                  </div>

                  {diagnostico.autoCambiosLista.length === 0 && diagnostico.courseDuplicatesInProf.length === 0 ? (
                    <div style={{ padding: "16px", background: "var(--ghost-bg)", borderRadius: 12, fontSize: 13.5, color: "#10b981", fontWeight: 700, display: "flex", alignItems: "center", gap: 8 }}>
                      <span>✨</span> ¡Excelente! Todos los cursos tienen formato estandarizado, tildes y números romanos limpios.
                    </div>
                  ) : (
                    <div style={{ maxHeight: 280, overflowY: "auto", display: "flex", flexDirection: "column", gap: 8, paddingRight: 4 }} className="custom-scrollbar">
                      {diagnostico.autoCambiosLista.map((item, idx) => (
                        <div key={idx} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "10px 14px", background: "var(--ghost-bg)", borderRadius: 12, fontSize: 13, flexWrap: "wrap" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                            <span style={{ color: "#ef4444", textDecoration: "line-through", fontWeight: 600 }}>{item.de}</span>
                            <span style={{ color: "var(--text-light)" }}>→</span>
                            <span style={{ color: "#10b981", fontWeight: 800 }}>{item.a}</span>
                            <span style={{ fontSize: 11.5, color: "var(--text-light)", fontWeight: 600 }}>({item.profes} profe{item.profes === 1 ? "" : "s"})</span>
                          </div>
                          <button
                            className="btn btn-blue"
                            style={{ padding: "5px 12px", fontSize: 11.5 }}
                            onClick={() => fusionarCursosGlobal(item.de, item.a, true)}
                          >
                            Unificar este
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Detector de cursos sospechosos o combinados */}
                {diagnostico.cursosSospechosos.length > 0 && (
                  <div className="card" style={{ padding: 24, border: "1.5px solid #ef4444" }}>
                    <h4 style={{ fontSize: 17, fontWeight: 800, color: "#ef4444", marginBottom: 6 }}>
                      🚨 Cursos Sospechosos o Combinados ({diagnostico.cursosSospechosos.length})
                    </h4>
                    <p style={{ color: "var(--text-muted)", fontSize: 13, marginBottom: 16 }}>
                      Estos registros parecen contener dos cursos juntos, separadores o cargos administrativos en vez de una asignatura.
                    </p>
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      {diagnostico.cursosSospechosos.map(item => (
                        <div key={item.curso} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, padding: "12px 14px", background: "var(--ghost-bg)", borderRadius: 12, border: "1px solid var(--border-color)", flexWrap: "wrap" }}>
                          <div style={{ minWidth: 200, flex: 1 }}>
                            <div style={{ fontSize: 14, fontWeight: 800, color: "var(--text-dark)" }}>
                              📚 {item.curso} <span style={{ fontSize: 12, color: "var(--text-light)", fontWeight: 600 }}>({item.profes} profe{item.profes === 1 ? "" : "s"})</span>
                            </div>
                            <div style={{ fontSize: 12, color: "#ef4444", fontWeight: 600, marginTop: 3 }}>{item.check.error}</div>
                          </div>
                          <div style={{ display: "flex", gap: 8 }}>
                            <button className="btn btn-ghost" style={{ padding: "6px 12px", fontSize: 12 }} onClick={() => { setDividirCursoSel(item.curso); setMaintSubTab("manual"); }}>
                              ✂️ Dividir
                            </button>
                            <button className="btn btn-red" style={{ padding: "6px 12px", fontSize: 12 }} onClick={() => eliminarCursoGlobal(item.curso)}>
                              🗑️ Eliminar
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Grupos de cursos parecidos o con typos */}
                <div className="card" style={{ padding: 24 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap", marginBottom: 6 }}>
                    <h4 style={{ fontSize: 17, fontWeight: 800, color: "var(--text-dark)" }}>
                      🔍 Cursos Duplicados o Muy Similares ({diagnostico.exactDuplicateGroups.length + diagnostico.fuzzySimilarGroups.length})
                    </h4>
                    {ignoredCoursePairs.length > 0 && (
                      <button className="btn btn-ghost" style={{ padding: "5px 10px", fontSize: 11.5 }} onClick={resetIgnoredCoursePairs}>
                        🔄 Ver ignorados ({ignoredCoursePairs.length})
                      </button>
                    )}
                  </div>
                  <p style={{ color: "var(--text-light)", fontSize: 13, marginBottom: 18 }}>
                    Toca <b>"✅ Dejar este"</b> en el nombre que prefieras para fusionar el grupo, o ignora el par si son cursos distintos.
                  </p>

                  {diagnostico.exactDuplicateGroups.length === 0 && diagnostico.fuzzySimilarGroups.length === 0 ? (
                    <div style={{ padding: 16, background: "var(--ghost-bg)", borderRadius: 12, fontSize: 13, color: "#10b981", fontWeight: 700 }}>
                      ✨ No se detectaron grupos de cursos duplicados ni posibles errores de tipeo.
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                      {[
                        ...diagnostico.exactDuplicateGroups.map(g => ({ id: null, group: g, tipo: "exacto" })),
                        ...diagnostico.fuzzySimilarGroups.map(g => ({ id: g.id, group: g.courses, tipo: "similar" }))
                      ].map(({ id, group, tipo }, i) => (
                        <div key={id || i} style={{ padding: 16, border: "1px solid var(--border-color)", borderRadius: 14, background: "var(--ghost-bg)" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
                            <div style={{ fontSize: 11.5, color: tipo === "exacto" ? "#ef4444" : OR, fontWeight: 800, textTransform: "uppercase" }}>
                              {tipo === "exacto" ? "⚡ Mismo curso con distinta escritura:" : "🤔 Cursos muy parecidos (posible typo):"}
                            </div>
                            {tipo === "similar" && id && (
                              <button className="btn btn-ghost" style={{ padding: "4px 10px", fontSize: 11 }} onClick={() => ignoreCoursePair(id)}>
                                ✕ No son el mismo (Ignorar)
                              </button>
                            )}
                          </div>
                          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                            {group.map((c, j) => (
                              <div key={j} style={{ display: "inline-flex", alignItems: "center", gap: 8, background: "var(--card-bg)", border: "1px solid var(--border-color)", padding: "7px 12px", borderRadius: 12 }}>
                                <span style={{ fontSize: 13.5, fontWeight: 700, color: "var(--text-dark)" }}>📚 {c}</span>
                                <span style={{ fontSize: 11.5, color: "var(--text-light)", fontWeight: 700 }}>({conteoCursos[c] || 0})</span>
                                <button
                                  className="btn btn-green"
                                  style={{ padding: "4px 10px", fontSize: 11.5, borderRadius: 8 }}
                                  onClick={() => {
                                    const map = {};
                                    group.forEach(other => { if (other !== c) map[other] = c; });
                                    autoUnificarCursosGlobal(map, `¿Unificar [${group.filter(x => x !== c).join(", ")}] hacia "${c}"?`);
                                  }}
                                >
                                  ✅ Dejar este
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* SUB-TAB B: CATÁLOGO MAESTRO */}
            {maintSubTab === "catalogo" && (
              <div className="card fade-in" style={{ padding: 24 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
                  <div>
                    <h4 style={{ fontSize: 18, fontWeight: 800, color: "var(--text-dark)" }}>
                      📚 Catálogo Maestro de Cursos ({filteredCatalogoCursos.length}{filteredCatalogoCursos.length !== allCursosAdmin.length ? ` de ${allCursosAdmin.length}` : ""})
                    </h4>
                    <p style={{ color: "var(--text-light)", fontSize: 13, marginTop: 2 }}>
                      Filtra por facultad, inspecciona qué docentes dictan cada curso, renombra o selecciona varios para fusionarlos en bloque.
                    </p>
                  </div>
                </div>

                {/* Filtros y Ordenamiento del Catálogo */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10, marginBottom: 16 }}>
                  <input
                    className="input"
                    placeholder="🔍 Buscar curso o profesor..."
                    value={busquedaCatalogoCurso}
                    onChange={e => setBusquedaCatalogoCurso(e.target.value)}
                    style={{ padding: "10px 14px", fontSize: 13 }}
                  />
                  <select className="input" value={facFiltroCatalogo} onChange={e => setFacFiltroCatalogo(e.target.value)} style={{ padding: "10px 14px", fontSize: 13, cursor: "pointer" }}>
                    <option value="Todas">🏫 Todas las facultades</option>
                    {FACULTADES.filter(f => f !== "Todas").map(f => <option key={f} value={f}>{f}</option>)}
                  </select>
                  <select className="input" value={ordenCatalogo} onChange={e => setOrdenCatalogo(e.target.value)} style={{ padding: "10px 14px", fontSize: 13, cursor: "pointer" }}>
                    <option value="az">🔤 Alfabético (A - Z)</option>
                    <option value="profs_desc">👥 Más profesores primero</option>
                    <option value="profs_asc">👤 Menos profesores primero</option>
                  </select>
                </div>

                {/* Barra de Unificación en Lote */}
                {selectedCatalogCursos.length > 0 && (
                  <div className="fade-in" style={{ marginBottom: 16, padding: 16, borderRadius: 14, background: "var(--light-blue)", border: `1.5px solid ${B}` }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: selectedCatalogCursos.length >= 2 ? 12 : 0 }}>
                      <span style={{ fontSize: 13.5, fontWeight: 800, color: "var(--blue-text)" }}>
                        ☑️ {selectedCatalogCursos.length} curso{selectedCatalogCursos.length === 1 ? "" : "s"} seleccionado{selectedCatalogCursos.length === 1 ? "" : "s"}
                        {selectedCatalogCursos.length === 1 && <span style={{ fontWeight: 600, fontSize: 12 }}> — marca al menos 1 curso más para fusionarlos</span>}
                      </span>
                      <button className="btn btn-ghost" style={{ padding: "5px 11px", fontSize: 12 }} onClick={() => { setSelectedCatalogCursos([]); setBatchTargetCurso(""); }}>
                        Limpiar selección
                      </button>
                    </div>

                    {selectedCatalogCursos.length >= 2 && (
                      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                        <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text-dark)" }}>Elige el nombre definitivo que conservarán todos:</div>
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                          {selectedCatalogCursos.map(sc => (
                            <button
                              key={sc}
                              type="button"
                              onClick={() => setBatchTargetCurso(sc)}
                              className="pill"
                              style={{
                                cursor: "pointer",
                                padding: "5px 11px",
                                fontSize: 12,
                                fontWeight: 700,
                                border: `1.5px solid ${B}`,
                                background: batchTargetCurso === sc ? B : "var(--card-bg)",
                                color: batchTargetCurso === sc ? "#fff" : "var(--text-dark)"
                              }}
                            >
                              {batchTargetCurso === sc ? "✅ " : ""}{sc} ({conteoCursos[sc] || 0})
                            </button>
                          ))}
                        </div>
                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                          <input
                            className="input"
                            value={batchTargetCurso}
                            onChange={e => setBatchTargetCurso(e.target.value)}
                            placeholder="O escribe un nombre definitivo..."
                            style={{ flex: 1, minWidth: 200, padding: "9px 12px", fontSize: 13 }}
                          />
                          <button
                            className="btn btn-blue"
                            disabled={!batchTargetCurso.trim()}
                            style={{ padding: "9px 18px", fontSize: 13 }}
                            onClick={async () => {
                              const target = batchTargetCurso.trim();
                              if (!target) return;
                              const map = {};
                              selectedCatalogCursos.forEach(c => {
                                if (c !== target) map[c] = target;
                              });
                              const ok = await autoUnificarCursosGlobal(
                                map,
                                `¿Unificar ${selectedCatalogCursos.length} cursos seleccionados hacia "${target}"?`
                              );
                              if (ok) {
                                setSelectedCatalogCursos([]);
                                setBatchTargetCurso("");
                              }
                            }}
                          >
                            🔗 Unificar {selectedCatalogCursos.length} cursos
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="custom-scrollbar" style={{ maxHeight: 540, overflowY: "auto", display: "flex", flexDirection: "column", gap: 8, paddingRight: 4 }}>
                  {filteredCatalogoCursos.length === 0 ? (
                    <div style={{ padding: "32px 16px", textAlign: "center", color: "var(--text-light)", fontSize: 13.5, fontWeight: 600 }}>
                      No se encontraron cursos con esos filtros.
                    </div>
                  ) : filteredCatalogoCursos.map(c => {
                    const isChecked = selectedCatalogCursos.includes(c);
                    const meta = courseMeta[c] || { profs: [], facs: [] };
                    const isExpanded = expandedProfsCurso === c;
                    const visibleProfs = isExpanded ? meta.profs : meta.profs.slice(0, 4);

                    return (
                      <div key={c} style={{ display: "flex", flexDirection: "column", gap: 8, padding: "12px 14px", background: isChecked ? "var(--light-blue)" : "var(--ghost-bg)", borderRadius: 12, border: isChecked ? `1px solid ${B}` : "1px solid transparent" }}>
                        {renombrandoCurso === c ? (
                          <div style={{ display: "flex", gap: 8, flex: 1, alignItems: "center", flexWrap: "wrap" }}>
                            <input
                              className="input"
                              value={nuevoNombreCurso}
                              onChange={e => setNuevoNombreCurso(e.target.value)}
                              style={{ flex: 1, minWidth: 180, padding: "8px 12px", fontSize: 13.5 }}
                              autoFocus
                              onKeyDown={async e => {
                                if (e.key === "Enter" && nuevoNombreCurso.trim()) {
                                  const ok = await fusionarCursosGlobal(c, nuevoNombreCurso.trim(), true);
                                  if (ok) setRenombrandoCurso(null);
                                }
                              }}
                            />
                            <button className="btn btn-green" style={{ padding: "7px 14px", fontSize: 12 }} onClick={async () => {
                              if (!nuevoNombreCurso.trim()) return;
                              const ok = await fusionarCursosGlobal(c, nuevoNombreCurso.trim(), true);
                              if (ok) setRenombrandoCurso(null);
                            }}>Guardar</button>
                            <button className="btn btn-ghost" style={{ padding: "7px 14px", fontSize: 12 }} onClick={() => setRenombrandoCurso(null)}>Cancelar</button>
                          </div>
                        ) : (
                          <>
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", minWidth: 0, flex: 1 }}>
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => {
                                    setSelectedCatalogCursos(prev => {
                                      const next = prev.includes(c) ? prev.filter(x => x !== c) : [...prev, c];
                                      if (next.length === 0) setBatchTargetCurso("");
                                      else if (!batchTargetCurso || !next.includes(batchTargetCurso)) {
                                        const best = [...next].sort((a, b) => (scoreCourseQuality(b) - scoreCourseQuality(a)) || ((conteoCursos[b] || 0) - (conteoCursos[a] || 0)))[0];
                                        setBatchTargetCurso(best);
                                      }
                                      return next;
                                    });
                                  }}
                                  style={{ width: 16, height: 16, cursor: "pointer", accentColor: B, flexShrink: 0 }}
                                  title="Seleccionar para unificar en lote"
                                />
                                <span style={{ fontWeight: 700, fontSize: 14, color: "var(--text-dark)" }}>📚 {c}</span>
                                <span style={{ fontSize: 11.5, background: "var(--card-bg)", padding: "2px 9px", borderRadius: 999, color: "var(--text-light)", fontWeight: 700, border: "1px solid var(--border-color)" }}>
                                  {conteoCursos[c] || 0} profe{(conteoCursos[c] || 0) === 1 ? "" : "s"}
                                </span>
                              </div>
                              <div style={{ display: "flex", gap: 6 }}>
                                <button className="btn btn-ghost" style={{ padding: "6px 11px", fontSize: 12 }} onClick={() => { setRenombrandoCurso(c); setNuevoNombreCurso(c); }}>
                                  ✏️ Renombrar
                                </button>
                                <button className="btn btn-ghost" style={{ padding: "6px 11px", fontSize: 12 }} onClick={() => { setDividirCursoSel(c); setMaintSubTab("manual"); }}>
                                  ✂️ Dividir
                                </button>
                                <button className="btn btn-red" style={{ padding: "6px 11px", fontSize: 12 }} onClick={() => eliminarCursoGlobal(c)} title="Eliminar de todos los profesores">
                                  🗑️
                                </button>
                              </div>
                            </div>

                            {meta.profs.length > 0 && (
                              <div style={{ display: "flex", gap: 5, flexWrap: "wrap", paddingLeft: 26 }}>
                                {visibleProfs.map(p => (
                                  <button
                                    key={p.id}
                                    type="button"
                                    onClick={() => { setActiveTab("profesores"); setBusquedaAdmin(p.nombre); }}
                                    style={{
                                      background: "var(--card-bg)",
                                      border: "1px solid var(--border-color)",
                                      borderRadius: 999,
                                      padding: "2px 9px",
                                      fontSize: 11,
                                      fontWeight: 600,
                                      color: "var(--text-muted)",
                                      cursor: "pointer"
                                    }}
                                    title="Ver en directorio de profesores"
                                  >
                                    👤 {p.nombre}
                                  </button>
                                ))}
                                {meta.profs.length > 4 && (
                                  <button
                                    type="button"
                                    onClick={() => setExpandedProfsCurso(isExpanded ? null : c)}
                                    style={{
                                      background: "transparent",
                                      border: "none",
                                      fontSize: 11,
                                      fontWeight: 800,
                                      color: B,
                                      cursor: "pointer",
                                      padding: "2px 6px"
                                    }}
                                  >
                                    {isExpanded ? "Ver menos" : `+${meta.profs.length - 4} más`}
                                  </button>
                                )}
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* SUB-TAB C: FUSIÓN Y DIVISIÓN MANUAL */}
            {maintSubTab === "manual" && (
              <div className="fade-in" style={{ display: "flex", flexDirection: "column", gap: 22 }}>
                <div className="card" style={{ padding: 24 }}>
                  <h4 style={{ fontSize: 18, fontWeight: 800, color: "var(--text-dark)", marginBottom: 8 }}>🔗 Fusionar dos Cursos Manualmente</h4>
                  <p style={{ color: "var(--text-light)", fontSize: 13.5, marginBottom: 20 }}>
                    Reemplaza el primer curso por el segundo en <b>todos</b> los profesores y solicitudes a la vez.
                  </p>
                  <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
                    <input 
                      list="cursos-incorrectos-list"
                      className="input" 
                      placeholder="Curso a reemplazar..." 
                      value={fusionarCursoMalo} 
                      onChange={e => setFusionarCursoMalo(e.target.value)} 
                      style={{ flex: 1, minWidth: 200, padding: "12px 16px" }} 
                    />
                    <datalist id="cursos-incorrectos-list">
                      {allCursosAdmin.map(c => <option key={`malo-${c}`} value={c} />)}
                    </datalist>
                    <span style={{ color: "var(--text-muted)", fontSize: 18 }}>👉</span>
                    <input 
                      list="cursos-correctos-list"
                      className="input" 
                      placeholder="Curso destino correcto..." 
                      value={fusionarCursoBueno} 
                      onChange={e => setFusionarCursoBueno(e.target.value)} 
                      style={{ flex: 1, minWidth: 200, padding: "12px 16px" }} 
                    />
                    <datalist id="cursos-correctos-list">
                      {allCursosAdmin.map(c => <option key={`bueno-${c}`} value={c} />)}
                    </datalist>
                    <button className="btn btn-blue" disabled={!fusionarCursoMalo || !fusionarCursoBueno.trim()} onClick={async () => {
                      const ok = await fusionarCursosGlobal(fusionarCursoMalo, fusionarCursoBueno.trim());
                      if (ok) { setFusionarCursoMalo(""); setFusionarCursoBueno(""); }
                    }} style={{ padding: "12px 24px" }}>Fusionar Cursos</button>
                  </div>
                </div>

                <div className="card" style={{ padding: 24 }}>
                  <h4 style={{ fontSize: 18, fontWeight: 800, color: "var(--text-dark)", marginBottom: 8 }}>✂️ Dividir Curso Compuesto</h4>
                  <p style={{ color: "var(--text-light)", fontSize: 13.5, marginBottom: 20 }}>
                    Si un alumno escribió dos cursos juntos en uno solo (ej. `"Matemática I y II"`), divídelo en sus cursos individuales separados por coma.
                  </p>
                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    <select className="input" value={dividirCursoSel} onChange={e => setDividirCursoSel(e.target.value)} style={{ padding: "12px 16px" }}>
                      <option value="">Selecciona el curso a dividir...</option>
                      {allCursosAdmin.map(c => <option key={`div-${c}`} value={c}>{c}</option>)}
                    </select>
                    <input className="input" placeholder="Cursos separados por coma (ej: Matemática I, Matemática II)" value={dividirCursosNuevos} onChange={e => setDividirCursosNuevos(e.target.value)} style={{ padding: "12px 16px" }} />
                    {dividirCursosNuevos.trim() && (
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        {dividirCursosNuevos.split(",").map(c => c.trim()).filter(Boolean).map((c, i) => (
                          <span key={i} style={{ background: "var(--light-blue)", color: "var(--primary-blue)", padding: "5px 12px", borderRadius: 20, fontSize: 13, fontWeight: 700 }}>
                            📚 {formatCourseName(c)}
                          </span>
                        ))}
                      </div>
                    )}
                    <button className="btn btn-blue" disabled={!dividirCursoSel || !dividirCursosNuevos.trim()} onClick={async () => {
                      const nuevos = dividirCursosNuevos.split(",").map(c => formatCourseName(c.trim())).filter(Boolean);
                      if (nuevos.length < 2) { showToast("⚠️ Escribe al menos 2 cursos separados por coma."); return; }
                      const ok = await dividirCursoGlobal(dividirCursoSel, nuevos);
                      if (ok) { setDividirCursoSel(""); setDividirCursosNuevos(""); }
                    }} style={{ padding: "12px 24px", alignSelf: "flex-start" }}>Dividir Curso</button>
                  </div>
                </div>
              </div>
            )}

            {/* SUB-TAB D: PROFESORES DUPLICADOS Y MAYÚSCULAS */}
            {maintSubTab === "profes_dup" && (
              <div className="fade-in" style={{ display: "flex", flexDirection: "column", gap: 22 }}>
                <div className="card" style={{ padding: 24 }}>
                  <h4 style={{ fontSize: 18, fontWeight: 800, color: "var(--text-dark)", marginBottom: 6 }}>
                    👨‍🏫 Posibles Profesores Duplicados ({diagnostico.profDuplicates.length})
                  </h4>
                  <p style={{ color: "var(--text-light)", fontSize: 13, marginBottom: 18 }}>
                    Al fusionar dos perfiles, todas las reseñas, cursos, sedes y facultades se combinan automáticamente en el perfil elegido.
                  </p>
                  {diagnostico.profDuplicates.length === 0 ? (
                    <div style={{ padding: 14, background: "var(--ghost-bg)", borderRadius: 12, fontSize: 13, color: "var(--text-muted)" }}>
                      No se encontraron profesores duplicados.
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                      {diagnostico.profDuplicates.map((d, i) => (
                        <div key={i} style={{ padding: 16, border: "1px solid var(--border-color)", borderRadius: 14, background: "var(--ghost-bg)", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 14 }}>
                          <div style={{ flex: 1, minWidth: 220 }}>
                            <div style={{ fontSize: 14, fontWeight: 800, color: "var(--text-dark)" }}>
                              1️⃣ {d.p1.nombre} <span style={{ color: "var(--text-light)", fontWeight: 600, fontSize: 12 }}>({d.p1.totalReseñas || 0} reseñas · {(d.p1.cursos || []).join(", ")})</span>
                            </div>
                            <div style={{ fontSize: 14, fontWeight: 800, color: "var(--text-dark)", marginTop: 6 }}>
                              2️⃣ {d.p2.nombre} <span style={{ color: "var(--text-light)", fontWeight: 600, fontSize: 12 }}>({d.p2.totalReseñas || 0} reseñas · {(d.p2.cursos || []).join(", ")})</span>
                            </div>
                          </div>
                          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                            <button className="btn btn-blue" onClick={() => fusionarProfesores(d.p2, d.p1)} style={{ padding: "8px 14px", fontSize: 12 }}>
                              Dejar 1️⃣ (Absorber 2)
                            </button>
                            <button className="btn btn-ghost" onClick={() => fusionarProfesores(d.p1, d.p2)} style={{ padding: "8px 14px", fontSize: 12 }}>
                              Dejar 2️⃣ (Absorber 1)
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="card" style={{ padding: 24 }}>
                  <h4 style={{ fontSize: 18, fontWeight: 800, color: "var(--text-dark)", marginBottom: 12 }}>
                    🔠 Nombres en Mayúsculas ({diagnostico.uppercaseProfs.length})
                  </h4>
                  {diagnostico.uppercaseProfs.length === 0 ? (
                    <div style={{ padding: 14, background: "var(--ghost-bg)", borderRadius: 12, fontSize: 13, color: "var(--text-muted)" }}>
                      Todos los profesores tienen sus nombres correctamente capitalizados.
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {diagnostico.uppercaseProfs.map((p, i) => (
                        <div key={i} style={{ padding: 14, border: "1px solid var(--border-color)", borderRadius: 12, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <div style={{ fontSize: 14, fontWeight: 800 }}>{p.nombre} → <span style={{ color: "#10b981" }}>{capitalizeName(p.nombre)}</span></div>
                          <button className="btn btn-blue" onClick={() => editarProfesor(p.id, capitalizeName(p.nombre), p.bio || "", p.sede || "", p.alerta || "")} style={{ padding: "6px 14px", fontSize: 12 }}>
                            Corregir
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 👨‍🏫 TAB 3: PROFESORES V2 */}
        {activeTab === "profesores" && (
          <div className="fade-in">
            <datalist id="admin-cursos-list">
              {allCursosAdmin.map(c => <option key={c} value={c} />)}
            </datalist>

            <div className="bento-card card-pad" style={{ marginBottom: 20, "--bento-accent": "#38bdf8" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
                <div>
                  <div className="section-kicker section-kicker--cyan" style={{ marginBottom: 4 }}>DIRECTORIO // DOCENTES</div>
                  <h2 style={{ fontFamily: "var(--font-display)", fontSize: 21, fontWeight: 700, color: "var(--text-dark)" }}>
                    Profesores Registrados <span className="font-mono tabular-nums" style={{ fontSize: 14, color: "var(--text-muted)" }}>({filteredProfesores.length})</span>
                  </h2>
                </div>
                {/* Filtros rápidos tipo chip */}
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {[
                    { id: "todos", label: "Todos" },
                    { id: "sugerencias", label: `Con sugerencias (${profsWithSugerenciasCount})` },
                    { id: "alertas", label: "Con alerta" },
                    { id: "sin_resenas", label: "Sin reseñas" },
                    { id: "homenaje", label: "En memoria" }
                  ].map(qf => (
                    <button
                      key={qf.id}
                      type="button"
                      onClick={() => setQuickFilterProf(qf.id)}
                      className="pill"
                      style={{
                        cursor: "pointer",
                        padding: "6px 12px",
                        fontSize: 12,
                        fontWeight: 700,
                        border: "1px solid var(--border-color)",
                        background: quickFilterProf === qf.id ? "linear-gradient(135deg, #0ea5e9, #2563eb)" : "var(--surface-subtle)",
                        color: quickFilterProf === qf.id ? "#fff" : "var(--text-muted)"
                      }}
                    >
                      {qf.label}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10 }}>
                <input className="input" value={busquedaAdmin} onChange={e => setBusquedaAdmin(e.target.value)} placeholder="🔍 Buscar profe o curso..." style={{ padding: "10px 14px", fontSize: 13 }} />
                <select className="input" value={facFiltroAdmin} onChange={e => setFacFiltroAdmin(e.target.value)} style={{ padding: "10px 14px", fontSize: 13, cursor: "pointer" }}>
                  <option value="Todas">🏫 Todas las facultades</option>
                  {FACULTADES.filter(f => f !== "Todas").map(f => <option key={f} value={f}>{f}</option>)}
                </select>
                <select className="input" value={sedeFiltroAdmin} onChange={e => setSedeFiltroAdmin(e.target.value)} style={{ padding: "10px 14px", fontSize: 13, cursor: "pointer" }}>
                  <option value="Todas">📍 Todas las sedes</option>
                  {SEDES.map(s => <option key={s} value={s}>Sede {s}</option>)}
                  <option value="Sin Sede">Sin sede</option>
                </select>
                <select className="input" style={{ padding: "10px 14px", fontSize: 13, cursor: "pointer" }} value={ordenProfAdmin} onChange={e => setOrdenProfAdmin(e.target.value)}>
                  <option value="rating_desc">⭐ Mejor calificación</option>
                  <option value="rating_asc">📉 Peor calificación</option>
                  <option value="resenas_desc">💬 Más reseñas</option>
                  <option value="nombre_asc">🔤 A - Z</option>
                </select>
              </div>
            </div>

            <div className="card" style={{ padding: "6px 0" }}>
              {filteredProfesores.slice(0, visibleAdminProfCount).map((p, i) => (
                <div key={p.id} style={{ borderTop: i > 0 ? "1px solid var(--border-color)" : "none" }}>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 14, padding: "16px 20px", flexWrap: "wrap" }}>
                    <Avatar name={p.nombre} fac={p.facultad} size={48} />
                    <div style={{ flex: 1, minWidth: 220 }}>
                      {editProfDetailsId === p.id ? (
                        <div className="fade-in" style={{ display: "flex", flexDirection: "column", gap: 10, background: "var(--ghost-bg)", padding: 16, borderRadius: 14, marginBottom: 10, border: "1px solid var(--border-color)" }}>
                          <div style={{ fontSize: 12, fontWeight: 800, color: B, textTransform: "uppercase" }}>✏️ Editando Perfil de Profesor</div>
                          <input className="input" value={editProfDetailsNombre} onChange={e => setEditProfDetailsNombre(e.target.value)} placeholder="Nombre completo" style={{ fontSize: 14, fontWeight: 700, padding: "9px 12px" }} />
                          <textarea className="textarea" value={editProfDetailsBio} onChange={e => setEditProfDetailsBio(e.target.value)} placeholder="Biografía o descripción" style={{ fontSize: 13, padding: "9px 12px", minHeight: 60 }} />
                          <input className="input" value={editProfDetailsAlerta} onChange={e => setEditProfDetailsAlerta(e.target.value)} placeholder="⚠️ Alerta pública (dejar vacío si no aplica)" style={{ fontSize: 13, padding: "9px 12px", border: "1px solid #fecaca" }} />
                          <div>
                            <div style={{ fontSize: 11.5, fontWeight: 700, color: "var(--text-muted)", marginBottom: 6 }}>Sedes:</div>
                            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                              {SEDES.map(s => {
                                const isSel = editProfDetailsSedes.includes(s);
                                return (
                                  <button key={s} className="pill" onClick={() => {
                                    if (isSel) setEditProfDetailsSedes(editProfDetailsSedes.filter(x => x !== s));
                                    else setEditProfDetailsSedes([...editProfDetailsSedes, s]);
                                  }} style={{ background: isSel ? B : "var(--card-bg)", color: isSel ? "#fff" : "var(--text-muted)", border: `1px solid ${B}`, padding: "4px 10px", fontSize: 11.5, cursor: "pointer" }}>
                                    📍 {s}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                          <div>
                            <div style={{ fontSize: 11.5, fontWeight: 700, color: "var(--text-muted)", marginBottom: 6 }}>Facultades:</div>
                            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                              {FACULTADES.filter(f => f !== "Todas").map(f => {
                                const isSel = editProfDetailsFacultades.includes(f);
                                return (
                                  <button key={f} className="pill" onClick={() => {
                                    if (isSel) {
                                      const newF = editProfDetailsFacultades.filter(x => x !== f);
                                      if (newF.length > 0) setEditProfDetailsFacultades(newF);
                                    } else setEditProfDetailsFacultades([...editProfDetailsFacultades, f]);
                                  }} style={{ background: isSel ? B : "var(--card-bg)", color: isSel ? "#fff" : "var(--text-muted)", border: `1px solid ${B}`, padding: "4px 10px", fontSize: 11.5, cursor: "pointer" }}>
                                    {f}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                          <div style={{ padding: 12, borderRadius: 12, background: editProfDetailsEnMemoria ? "rgba(245, 158, 11, 0.1)" : "var(--card-bg)", border: `1.5px solid ${editProfDetailsEnMemoria ? "rgba(245, 158, 11, 0.45)" : "var(--border-color)"}`, display: "flex", flexDirection: "column", gap: 8 }}>
                            <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 12.5, fontWeight: 800, color: "var(--text-dark)" }}>
                              <input
                                type="checkbox"
                                checked={editProfDetailsEnMemoria}
                                onChange={e => setEditProfDetailsEnMemoria(e.target.checked)}
                              />
                              <span>🕯️ Activar Espacio de Homenaje (En memoria)</span>
                            </label>
                            {editProfDetailsEnMemoria && (
                              <>
                                <input
                                  className="input"
                                  value={editProfDetailsFechasHomenaje}
                                  onChange={e => setEditProfDetailsFechasHomenaje(e.target.value)}
                                  placeholder="Subtítulo o fecha opcional (ej. Q.E.P.D. · † 2026)"
                                  style={{ fontSize: 12.5, padding: "8px 11px" }}
                                />
                                <textarea
                                  className="textarea"
                                  value={editProfDetailsMensajeHomenaje}
                                  onChange={e => setEditProfDetailsMensajeHomenaje(e.target.value)}
                                  placeholder="Dedicatoria conmemorativa (opcional; si lo dejas vacío se muestra el mensaje de homenaje por defecto)"
                                  style={{ fontSize: 12.5, padding: "8px 11px", minHeight: 68 }}
                                />
                              </>
                            )}
                          </div>
                          <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                            <button className="btn btn-green" style={{ fontSize: 12.5, padding: "7px 14px" }} onClick={async () => {
                              if (!editProfDetailsNombre.trim()) { showToast("⚠️ Escribe un nombre."); return; }
                              await editarProfesor(
                                p.id,
                                editProfDetailsNombre,
                                editProfDetailsBio,
                                "",
                                editProfDetailsAlerta,
                                editProfDetailsFacultades,
                                editProfDetailsSedes,
                                {
                                  enMemoria: editProfDetailsEnMemoria,
                                  mensajeHomenaje: editProfDetailsMensajeHomenaje,
                                  fechasHomenaje: editProfDetailsFechasHomenaje,
                                }
                              );
                              setEditProfDetailsId(null);
                            }}>💾 Guardar cambios</button>
                            <button className="btn btn-ghost" style={{ fontSize: 12.5, padding: "7px 14px" }} onClick={() => setEditProfDetailsId(null)}>Cancelar</button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                            <span style={{ fontSize: 15.5, fontWeight: 800, color: "var(--text-dark)" }}>{p.nombre}</span>
                            {p.enMemoria && (
                              <span className="memorial-pill" style={{ fontSize: 10.5, padding: "2px 8px" }}>
                                🕯️ En memoria{p.velas ? ` (${p.velas})` : ""}
                              </span>
                            )}
                            <button onClick={() => {
                              setEditProfDetailsId(p.id);
                              setEditProfDetailsNombre(p.nombre);
                              setEditProfDetailsBio(p.bio || "");
                              setEditProfDetailsSedes(p.sedes || [p.sede].filter(Boolean));
                              setEditProfDetailsAlerta(p.alerta || "");
                              setEditProfDetailsFacultades(p.facultades || [p.facultad]);
                              setEditProfDetailsEnMemoria(Boolean(p.enMemoria));
                              setEditProfDetailsMensajeHomenaje(p.mensajeHomenaje || "");
                              setEditProfDetailsFechasHomenaje(p.fechasHomenaje || "");
                            }} className="pill" style={{ background: "var(--ghost-bg)", color: "var(--text-muted)", border: "1px solid var(--border-color)", cursor: "pointer", fontSize: 11 }}>
                              ✏️ Editar
                            </button>
                          </div>
                          {p.alerta && <div style={{ fontSize: 12, fontWeight: 700, color: "#DC2626", background: "#fef2f2", padding: "4px 10px", borderRadius: 8, margin: "6px 0", display: "inline-block" }}>⚠️ {p.alerta}</div>}
                          <div style={{ fontSize: 12, color: "var(--text-light)", margin: "4px 0 8px", fontWeight: 600 }}>
                            {(p.facultades || [p.facultad]).join(", ")} {(p.sedes && p.sedes.length > 0) ? `· 📍 ${p.sedes.join(", ")}` : ""} · 💬 {p.totalReseñas || 0} reseñas
                          </div>

                          {p.recomendacionesFacultad && Object.keys(p.recomendacionesFacultad).length > 0 && (
                            <div style={{ margin: "8px 0 10px", padding: 12, background: "rgba(245, 158, 11, 0.1)", borderRadius: 12, border: "1px solid rgba(245, 158, 11, 0.35)" }}>
                              <div style={{ fontSize: 12, fontWeight: 800, color: "#d97706", marginBottom: 8, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                <span>💡 Sugerencias de Facultad de Alumnos</span>
                                {Object.keys(p.recomendacionesFacultad).length > 1 && (
                                  <button className="btn btn-ghost" style={{ padding: "2px 8px", fontSize: 11 }} onClick={() => limpiarTodasSugerencias(p.id)}>
                                    Limpiar todas
                                  </button>
                                )}
                              </div>
                              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                                {Object.entries(p.recomendacionesFacultad).map(([fac, votos]) => (
                                  <div key={fac} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "var(--card-bg)", padding: "6px 12px", borderRadius: 8, border: "1px solid var(--border-color)", flexWrap: "wrap", gap: 8 }}>
                                    <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-dark)", display: "flex", alignItems: "center", gap: 6 }}>
                                      {fac} <span style={{ background: "#f59e0b", color: "#fff", padding: "2px 7px", borderRadius: 10, fontSize: 10, fontWeight: 800 }}>{votos} voto{votos === 1 ? "" : "s"}</span>
                                    </div>
                                    <div style={{ display: "flex", gap: 6 }}>
                                      <button className="btn btn-green" style={{ padding: "4px 10px", fontSize: 11 }} onClick={() => aplicarSugerenciaFacultad(p, fac)}>
                                        ✅ Aprobar
                                      </button>
                                      <button className="btn btn-red" style={{ padding: "4px 10px", fontSize: 11 }} onClick={() => rechazarSugerenciaFacultad(p.id, fac)}>
                                        ✕
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </>
                      )}

                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                        {(p.cursos || []).map(c => (
                          <span key={c} style={{ background: "var(--ghost-bg)", padding: "4px 10px", borderRadius: 20, fontSize: 12, color: "var(--text-muted)", display: "inline-flex", alignItems: "center", gap: 6, fontWeight: 600, border: "1px solid var(--border-color)" }}>
                            📚 {c}
                            <span onClick={() => eliminarCurso(p, c)} style={{ cursor: "pointer", color: "#ef4444", fontWeight: 800, fontSize: 13, lineHeight: 1, padding: "0 2px" }} title="Quitar curso">✕</span>
                          </span>
                        ))}
                        <button onClick={() => { setEditCursoProf(p.id); setEditCursoVal(""); }}
                          style={{ background: "var(--light-blue)", border: "none", padding: "4px 12px", borderRadius: 20, fontSize: 12, color: "var(--primary-blue)", cursor: "pointer", fontWeight: 800 }}>
                          + Curso
                        </button>
                      </div>

                      {editCursoProf === p.id && (
                        <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                          <input list="admin-cursos-list" className="input" value={editCursoVal} onChange={e => setEditCursoVal(e.target.value)} placeholder="Nombre del curso..." style={{ fontSize: 13, padding: "8px 12px", flex: 1, minWidth: 160 }} onKeyDown={e => { if (e.key === "Enter") adminAgregarCurso(p); }} autoFocus />
                          <button className="btn btn-green" style={{ fontSize: 12.5, padding: "8px 14px" }} onClick={() => adminAgregarCurso(p)}>Guardar</button>
                          <button className="btn btn-ghost" style={{ fontSize: 12.5, padding: "8px 14px" }} onClick={() => setEditCursoProf(null)}>Cancelar</button>
                        </div>
                      )}
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: 8, flexShrink: 0, alignItems: "flex-end" }}>
                      <RatingChip r={p.rating} />
                      <button className="btn btn-red" style={{ fontSize: 11.5, padding: "5px 11px" }} onClick={() => eliminarProfesor(p)}>🗑️ Eliminar</button>
                    </div>
                  </div>
                </div>
              ))}
              {filteredProfesores.length === 0 && (
                <div style={{ padding: "40px 20px", textAlign: "center", color: "var(--text-light)", fontWeight: 600, fontSize: 14 }}>
                  No se encontraron profesores con esos filtros.
                </div>
              )}
            </div>

            {visibleAdminProfCount < filteredProfesores.length && (
              <div style={{ textAlign: "center", marginTop: 24 }}>
                <button 
                  className="btn btn-blue" 
                  style={{ padding: "12px 26px", fontSize: 14, fontWeight: 800, borderRadius: 999 }}
                  onClick={() => setAdminProfPagination({ key: adminProfFilterKey, count: visibleAdminProfCount + 25 })}
                >
                  ⬇️ Mostrar más profesores ({filteredProfesores.length - visibleAdminProfCount} restantes)
                </button>
              </div>
            )}
          </div>
        )}

        {/* 💬 TAB 4: RESEÑAS */}
        {activeTab === "resenas" && (
          <div className="fade-in">
            {todasResenas.length === 0 ? (
              <div className="bento-card card-pad" style={{ padding: 48, textAlign: "center", "--bento-accent": "#10b981", display: "flex", flexDirection: "column", alignItems: "center" }}>
                <div className="bento-icon-pill" style={{ display: "flex", width: 52, height: 52, borderRadius: 16, margin: "0 auto 14px", "--bento-accent": "#10b981" }}>
                  <MessageIcon size={24} />
                </div>
                <div className="section-kicker section-kicker--green" style={{ display: "flex", justifyContent: "center", marginBottom: 6 }}>AUDITORÍA // RESEÑAS</div>
                <h2 style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 700, color: "var(--text-dark)", marginBottom: 8 }}>Explorador Global de Reseñas</h2>
                <p style={{ fontSize: 14, color: "var(--text-muted)", maxWidth: 430, margin: "0 auto 24px", lineHeight: 1.55 }}>
                  Carga todas las reseñas de la plataforma en paralelo cuando necesites buscarlas, filtrarlas o auditarlas.
                </p>
                <button type="button" className="btn btn-blue" onClick={cargarTodasLasResenas} style={{ padding: "13px 26px", fontSize: 14.5, fontWeight: 700, borderRadius: 999 }}>
                  <SparklesIcon size={15} />
                  <span>Cargar todas las reseñas ({totalResenasGlobal})</span>
                </button>
              </div>
            ) : (
              <>
                <div className="bento-card card-pad" style={{ marginBottom: 20, "--bento-accent": "#10b981" }}>
                  <div className="section-kicker section-kicker--green" style={{ marginBottom: 6 }}>AUDITORÍA // RESEÑAS</div>
                  <h2 style={{ fontFamily: "var(--font-display)", fontSize: 21, fontWeight: 700, color: "var(--text-dark)", marginBottom: 14 }}>Explorador Global de Reseñas</h2>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
                    <input className="input" value={busquedaResena} onChange={e => setBusquedaResena(e.target.value)} placeholder="🔍 Buscar en comentario o profe..." style={{ padding: "10px 14px", fontSize: 13 }} />
                    <select className="input" style={{ padding: "10px 14px", fontSize: 13, cursor: "pointer" }} value={facFiltroResena} onChange={e => setFacFiltroResena(e.target.value)}>
                      <option value="Todas">Todas las facultades</option>
                      {FACULTADES.filter(f => f !== "Todas").map(f => <option key={f} value={f}>{f}</option>)}
                    </select>
                    <select className="input" style={{ padding: "10px 14px", fontSize: 13, cursor: "pointer" }} value={ordenResena} onChange={e => setOrdenResena(e.target.value)}>
                      <option value="recientes">🕒 Más recientes</option>
                      <option value="antiguas">⏳ Más antiguas</option>
                      <option value="rating_desc">⭐ Mejor calificación</option>
                      <option value="rating_asc">📉 Peor calificación</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: "var(--text-muted)" }}>
                    Mostrando {Math.min(visibleResenasCount, filteredResenas.length)} de {filteredResenas.length} reseña{filteredResenas.length === 1 ? "" : "s"}
                  </span>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {filteredResenas.slice(0, visibleResenasCount).map(r => {
                    const isHomenaje = !isScoredReview(r);
                    const rAvg = isHomenaje ? 0 : avg(CRIT.map(c => Number(r.criterios?.[c] || 0)));
                    const prof = profesores.find(p => p.id === r.profId);
                    return (
                      <div key={r.id} className="card" style={{ padding: "16px 20px", display: "flex", gap: 14, alignItems: "flex-start" }}>
                        <Avatar name={r.profNombre || "?"} fac={r.profFac || ""} size={42} />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 6, flexWrap: "wrap" }}>
                            <span style={{ fontSize: 14.5, fontWeight: 800, color: "var(--text-dark)" }}>{r.profNombre}</span>
                            {isHomenaje ? (
                              <span className="memorial-pill" style={{ fontSize: 11, padding: "3px 9px" }}>🕯️ Homenaje</span>
                            ) : (
                              <span style={{ background: `${ratingColor(rAvg)}18`, color: ratingColor(rAvg), fontWeight: 800, fontSize: 12.5, padding: "3px 9px", borderRadius: 8 }}>★ {rAvg.toFixed(1)}</span>
                            )}
                            {typeof r.curso === "string" && r.curso.trim() && (
                              <span className="pill review-course-badge" title={r.curso.trim()}>
                                <BookIcon size={11} style={{ flexShrink: 0 }} />
                                <span className="review-course-badge-text">{r.curso.trim()}</span>
                              </span>
                            )}
                            <span style={{ fontSize: 11.5, color: "var(--text-light)", fontWeight: 600 }}>🕐 {formatFecha(r.createdAt)}</span>
                          </div>
                          <p style={{ fontSize: 14, color: "var(--text-dark)", lineHeight: 1.6, marginBottom: 4 }}>{r.texto}</p>
                        </div>
                        <button className="btn btn-red" style={{ fontSize: 13, padding: "8px 12px", flexShrink: 0 }} onClick={() => eliminarResena(prof || r.profId, r)}>🗑️</button>
                      </div>
                    );
                  })}
                  {filteredResenas.length === 0 && (
                    <div className="card" style={{ padding: "40px 20px", textAlign: "center", color: "var(--text-light)", fontWeight: 600, fontSize: 14 }}>
                      No se encontraron reseñas con esos filtros.
                    </div>
                  )}
                </div>

                {visibleResenasCount < filteredResenas.length && (
                  <div style={{ textAlign: "center", marginTop: 24 }}>
                    <button 
                      className="btn btn-blue" 
                      style={{ padding: "12px 26px", fontSize: 14, fontWeight: 800, borderRadius: 999 }}
                      onClick={() => setResenasPagination({ key: resenasFilterKey, count: visibleResenasCount + 25 })}
                    >
                      ⬇️ Mostrar más reseñas ({filteredResenas.length - visibleResenasCount} restantes)
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* 🚨 TAB 5: REPORTES */}
        {activeTab === "reportes" && (
          <div className="fade-in">
            <div className="admin-section-head">
              <div>
                <div className="section-kicker" style={{ color: "var(--danger-text)", marginBottom: 4 }}>MODERACIÓN // REPORTES</div>
                <h2 style={{ fontFamily: "var(--font-display)", fontSize: 24, fontWeight: 700, color: "var(--text-dark)", letterSpacing: "-0.025em" }}>
                  Moderación de Reportes{" "}
                  <span className="font-mono tabular-nums" style={{ fontSize: 14, color: "var(--text-muted)" }}>
                    ({groupedPendingReportes.length} {groupedPendingReportes.length === 1 ? "reseña" : "reseñas"}{pendingReportes.length > groupedPendingReportes.length ? ` · ${pendingReportes.length} reportes` : ""})
                  </span>
                </h2>
              </div>
            </div>
            {groupedPendingReportes.length === 0 ? (
              <div className="bento-card card-pad" style={{ padding: 48, textAlign: "center", "--bento-accent": "#10b981" }}>
                <div className="bento-icon-pill" style={{ width: 52, height: 52, borderRadius: 16, margin: "0 auto 14px", "--bento-accent": "#10b981" }}>
                  <CheckIcon size={24} />
                </div>
                <div style={{ fontFamily: "var(--font-display)", fontSize: 17, fontWeight: 700, color: "var(--text-dark)" }}>¡Todo limpio! No hay reportes pendientes</div>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {groupedPendingReportes.map(group => {
                  const { rep, count, totalCount, latestFecha, firstFecha } = group;
                  const prof = profesores.find(p => p.id === rep.profId);
                  const resena = (todasResenas || []).find(r => r.id === rep.resId);
                  const isMultiple = count > 1;
                  return (
                    <div key={group.key} className="bento-card card-pad" style={{ "--bento-accent": isMultiple ? "#dc2626" : "#ef4444" }}>
                      <div style={{ display: "flex", gap: 14, alignItems: "flex-start", flexWrap: "wrap" }}>
                        <div style={{ flex: 1, minWidth: 220 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 6 }}>
                            <span style={{ fontSize: 13, color: "#ef4444", fontWeight: 800 }}>
                              🚨 Reseña reportada en: {prof?.nombre || rep.profNombre || "Profesor"}
                            </span>
                            <span style={{
                              fontSize: 11.5,
                              fontWeight: 800,
                              padding: "3px 10px",
                              borderRadius: 999,
                              background: isMultiple ? "#dc2626" : "rgba(239, 68, 68, 0.14)",
                              color: isMultiple ? "#fff" : "#ef4444",
                              border: isMultiple ? "none" : "1px solid rgba(239, 68, 68, 0.35)"
                            }}>
                              {count} {count === 1 ? "reporte" : "reportes"}
                            </span>
                          </div>
                          <div style={{
                            fontSize: 12.5,
                            fontWeight: 700,
                            color: isMultiple ? "#ef4444" : "var(--text-muted)",
                            marginBottom: 8
                          }}>
                            Esta reseña ha sido reportada {count} {count === 1 ? "vez" : "veces"}
                            {totalCount > count && (
                              <span style={{ fontWeight: 600, color: "var(--text-light)" }}>
                                {" "}({totalCount} en total con reportes previos archivados)
                              </span>
                            )}
                          </div>
                          <p style={{ fontSize: 14, color: "var(--text-dark)", lineHeight: 1.6, background: "var(--ghost-bg)", padding: "12px 16px", borderRadius: 12, border: "1px solid var(--border-color)" }}>
                            "{resena?.texto || rep.texto}"
                          </p>
                          {latestFecha && (
                            <div style={{ fontSize: 11.5, color: "var(--text-light)", marginTop: 8, fontWeight: 600 }}>
                              {isMultiple
                                ? `🕐 Último reporte: ${formatFecha(latestFecha)}${firstFecha && firstFecha !== latestFecha ? ` · Primero: ${formatFecha(firstFecha)}` : ""}`
                                : `🕐 ${formatFecha(latestFecha)}`}
                            </div>
                          )}
                        </div>
                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                          <button className="btn btn-red" style={{ fontSize: 12.5, padding: "9px 16px" }} onClick={() => handleEliminarReporte(rep, resena, prof)}>
                            🗑️ Borrar Reseña
                          </button>
                          <button className="btn btn-ghost" style={{ fontSize: 12.5, padding: "9px 16px" }} onClick={() => handleIgnorarReporte(rep)}>
                            ✅ Descartar {isMultiple ? `Reportes (${count})` : "Reporte"}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 💡 TAB 6: SUGERENCIAS / FEEDBACKS */}
        {activeTab === "feedbacks" && (
          <div className="fade-in">
            <div className="admin-section-head">
              <div>
                <div className="section-kicker section-kicker--amber" style={{ marginBottom: 4 }}>COMUNIDAD // BUZÓN</div>
                <h2 style={{ fontFamily: "var(--font-display)", fontSize: 24, fontWeight: 700, color: "var(--text-dark)", letterSpacing: "-0.025em" }}>
                  Buzón de la Comunidad
                </h2>
              </div>
              <div className="admin-subtabs" style={{ marginBottom: 0 }}>
                <button type="button" className={`admin-subtab-btn${feedbackSubTab === "pending" ? " active" : ""}`} onClick={() => setFeedbackSubTab("pending")}>
                  Activas ({pendingFeedbacks.length})
                </button>
                <button type="button" className={`admin-subtab-btn${feedbackSubTab === "archived" ? " active" : ""}`} onClick={() => setFeedbackSubTab("archived")}>
                  Archivadas ({archivedFeedbacks.length})
                </button>
              </div>
            </div>

            {((feedbackSubTab === "archived" ? archivedFeedbacks : pendingFeedbacks) || []).length === 0 ? (
              <div className="bento-card card-pad" style={{ padding: 48, textAlign: "center", "--bento-accent": "#f59e0b" }}>
                <div className="bento-icon-pill" style={{ width: 50, height: 50, borderRadius: 15, margin: "0 auto 12px", "--bento-accent": "#f59e0b" }}>
                  <LightbulbIcon size={22} />
                </div>
                <div style={{ fontFamily: "var(--font-display)", fontSize: 16.5, fontWeight: 700, color: "var(--text-dark)" }}>No hay mensajes en esta bandeja.</div>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {(feedbackSubTab === "archived" ? archivedFeedbacks : pendingFeedbacks).map(f => (
                  <div key={f.id} className="bento-card card-pad" style={{ "--bento-accent": f.respuesta ? "#10b981" : "#eab308" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, flexWrap: "wrap" }}>
                      <div style={{ flex: "1 1 260px", minWidth: 0 }}>
                        <p style={{ fontSize: 14.5, color: "var(--text-dark)", lineHeight: 1.6, marginBottom: 8, whiteSpace: "pre-wrap", background: "var(--ghost-bg)", padding: "12px 16px", borderRadius: 12 }}>
                          {f.mensaje}
                        </p>
                        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", fontSize: 12, color: "var(--text-light)", fontWeight: 600 }}>
                          <span>🕐 {formatFecha(f.createdAt)}</span>
                          {f.contacto && <span style={{ color: "var(--primary-blue)" }}>📩 Contacto: {f.contacto}</span>}
                        </div>
                        {f.respuesta && (
                          <div style={{ background: "rgba(16, 185, 129, 0.1)", padding: 12, borderRadius: 10, marginTop: 12, borderLeft: "3px solid #10b981" }}>
                            <div style={{ fontSize: 11.5, fontWeight: 800, color: "#10b981", marginBottom: 4 }}>✅ Respuesta Pública:</div>
                            <div style={{ fontSize: 13.5, color: "var(--text-dark)", whiteSpace: "pre-wrap" }}>{f.respuesta}</div>
                          </div>
                        )}
                        {replyFeedbackId === f.id && !f.respuesta && (
                          <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
                            <textarea className="textarea" placeholder="Escribe tu respuesta pública..." value={replyFeedbackText} onChange={e => setReplyFeedbackText(e.target.value)} style={{ fontSize: 13.5, padding: 12, minHeight: 70 }} />
                            <div style={{ display: "flex", gap: 8 }}>
                              <button className="btn btn-green" style={{ fontSize: 12, padding: "7px 14px" }} onClick={async () => {
                                if (!replyFeedbackText.trim()) return;
                                await responderFeedback(f.id, replyFeedbackText);
                                setReplyFeedbackId(null);
                              }}>Publicar respuesta</button>
                              <button className="btn btn-ghost" style={{ fontSize: 12, padding: "7px 14px" }} onClick={() => setReplyFeedbackId(null)}>Cancelar</button>
                            </div>
                          </div>
                        )}
                      </div>
                      <div style={{ display: "flex", gap: 8 }}>
                        {!f.respuesta && replyFeedbackId !== f.id && (
                          <button className="btn btn-blue" style={{ fontSize: 12.5, padding: "7px 14px" }} onClick={() => { setReplyFeedbackId(f.id); setReplyFeedbackText(""); }}>
                            💬 Responder
                          </button>
                        )}
                        {feedbackSubTab !== "archived" ? (
                          <button className="btn btn-ghost" style={{ fontSize: 12.5, padding: "7px 14px" }} onClick={() => eliminarFeedback(f.id)}>📦 Archivar</button>
                        ) : (
                          <button className="btn btn-red" style={{ fontSize: 12.5, padding: "7px 14px" }} onClick={() => destruirFeedback(f.id)}>🗑️ Destruir</button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 🗳️ TAB 7: SOLICITUDES */}
        {activeTab === "solicitudes" && (
          <div className="fade-in">
            <div className="admin-section-head">
              <div>
                <div className="section-kicker section-kicker--cyan" style={{ marginBottom: 4 }}>DEMANDA // SECCIONES</div>
                <h2 style={{ fontFamily: "var(--font-display)", fontSize: 24, fontWeight: 700, color: "var(--text-dark)", letterSpacing: "-0.025em" }}>
                  Solicitudes de Secciones <span className="font-mono tabular-nums" style={{ fontSize: 14, color: "var(--text-muted)" }}>({solicitudes?.length || 0})</span>
                </h2>
              </div>
            </div>
            {(!solicitudes || solicitudes.length === 0) ? (
              <div className="bento-card card-pad" style={{ padding: 48, textAlign: "center", color: "var(--text-light)", "--bento-accent": "#38bdf8" }}>No hay solicitudes activas.</div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {[...solicitudes].sort((a, b) => b.votos - a.votos).map(sol => (
                  <div key={sol.id} className="bento-card card-pad" style={{ "--bento-accent": "#38bdf8" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap", marginBottom: 12 }}>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                          <span className="pill" style={{ background: "var(--light-blue)", color: "var(--primary-blue)", fontWeight: 800 }}>📍 Sede {sol.sede}</span>
                          <span style={{ fontSize: 12, color: "var(--text-light)" }}>Último voto: {formatFecha(sol.ultimoVoto || sol.createdAt)}</span>
                        </div>
                        <h4 style={{ fontSize: 17, fontWeight: 800, color: "var(--text-dark)" }}>📚 {sol.curso}</h4>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <span style={{ fontWeight: 800, fontSize: 15, color: OR }}>🔥 {sol.votos} votos</span>
                        <button
                          className="btn btn-green"
                          style={{ padding: "7px 14px", fontSize: 12.5 }}
                          onClick={async () => {
                            if (window.confirm("¿Marcar como resuelta / eliminar esta solicitud?")) {
                              await eliminarSolicitud(sol.id);
                            }
                          }}
                        >
                          ✅ Resuelta
                        </button>
                      </div>
                    </div>
                    {sol.contactos && sol.contactos.length > 0 && (
                      <div style={{ background: "var(--ghost-bg)", padding: 12, borderRadius: 10, borderLeft: `3px solid ${B}` }}>
                        <div style={{ fontSize: 11.5, fontWeight: 800, color: "var(--text-muted)", marginBottom: 6 }}>ALUMNOS INTERESADOS ({sol.contactos.length}):</div>
                        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                          {sol.contactos.map((c, i) => (
                            <div key={i} style={{ fontSize: 12.5, color: "var(--text-dark)", display: "flex", justifyContent: "space-between", flexWrap: "wrap" }}>
                              <span><strong>{c.nombre || "Estudiante"}</strong> {c.correo ? `· ${c.correo}` : ""}</span>
                              <span style={{ color: "var(--text-light)" }}>{formatFecha(c.fecha)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 📰 TAB 8: NOTICIAS */}
        {activeTab === "noticias" && (
          <div className="fade-in">
            <div className="bento-card card-pad" style={{ marginBottom: 24, "--bento-accent": "#a855f7" }}>
              <div className="section-kicker" style={{ color: "#a855f7", marginBottom: 5 }}>DIFUSIÓN // AVISOS Y PUBLICACIONES</div>
              <h3 style={{ fontFamily: "var(--font-display)", fontSize: 20, fontWeight: 700, color: "var(--text-dark)", marginBottom: 4 }}>Publicar Aviso Principal (Inicio)</h3>
              <p style={{ fontSize: 12.5, color: "var(--text-muted)", marginBottom: 14 }}>
                Estos avisos oficiales aparecen en el banner principal del Inicio (pueden incluir enlace de WhatsApp o difusión). Las publicaciones de alumnos en la sección Publicaciones aparecen abajo para moderación.
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <input className="input" placeholder="Título de la noticia" value={notiTitulo} onChange={e => setNotiTitulo(e.target.value)} />
                <textarea className="textarea" placeholder="Contenido de la noticia..." value={notiContenido} onChange={e => setNotiContenido(e.target.value)} style={{ minHeight: 100 }} />
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <input className="input" placeholder="URL de imagen (Opcional)" value={notiImagen} onChange={e => setNotiImagen(e.target.value)} style={{ flex: 1, minWidth: 0 }} />
                    <label
                      className="btn btn-ghost"
                      style={{ fontSize: 12.5, padding: "10px 12px", cursor: notiUploadingImg ? "wait" : "pointer", flexShrink: 0 }}
                    >
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        style={{ display: "none" }}
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          setNotiUploadingImg(true);
                          try {
                            const res = await uploadNoticiaImage(file);
                            setNotiImagen(res.publicUrl);
                            showToast(`🖼️ Imagen optimizada (${res.sizeKB} KB) lista.`);
                          } catch (err) {
                            showToast(`❌ ${err?.message || "No se pudo subir la imagen."}`);
                          } finally {
                            setNotiUploadingImg(false);
                            e.target.value = "";
                          }
                        }}
                      />
                      <span>{notiUploadingImg ? "Subiendo..." : "📷 Subir"}</span>
                    </label>
                  </div>
                  <input className="input" placeholder="Link de WhatsApp / Externo (Opcional)" value={notiLink} onChange={e => setNotiLink(e.target.value)} />
                </div>
                {notiImagen && (
                  <img
                    src={notiImagen}
                    alt="Vista previa de noticia"
                    onError={(e) => { e.currentTarget.style.display = "none"; }}
                    style={{ width: 150, height: 90, objectFit: "cover", borderRadius: 10, border: "1px solid var(--border-color)" }}
                  />
                )}
                <button className="btn btn-blue" disabled={notiUploadingImg} onClick={handleCrearNoticia} style={{ alignSelf: "flex-start", padding: "11px 22px" }}>
                  🚀 Publicar en Inicio
                </button>
              </div>
            </div>

            {noticias?.length > 0 && (
              <div className="card" style={{ padding: 24 }}>
                <h4 style={{ fontSize: 16, fontWeight: 800, color: "var(--text-dark)", marginBottom: 14 }}>Noticias Activas ({noticias.length})</h4>
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {noticias.map(n => (
                    <div key={n.id} style={{ padding: 16, border: "1px solid var(--border-color)", borderRadius: 12, display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, flexWrap: "wrap" }}>
                      {n.imagenUrl && (
                        <img
                          src={n.imagenUrl}
                          alt={n.titulo}
                          onError={(e) => { e.currentTarget.style.display = "none"; }}
                          style={{ width: 92, height: 64, objectFit: "cover", borderRadius: 10, border: "1px solid var(--border-color)", flexShrink: 0 }}
                        />
                      )}
                      <div style={{ flex: 1, minWidth: 200 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 4 }}>
                          <span style={{ fontSize: 15, fontWeight: 800, color: "var(--text-dark)" }}>{n.titulo}</span>
                          <span className="pill" style={{ fontSize: 10.5, padding: "2px 8px", background: n.autorTipo === "comunidad" ? "rgba(232, 119, 34, 0.14)" : "var(--light-blue)", color: n.autorTipo === "comunidad" ? "var(--orange-text)" : "var(--blue-text)" }}>
                            {n.autorTipo === "comunidad" ? "💬 Publicación Alumno" : "📢 Aviso Inicio (Admin)"}
                          </span>
                        </div>
                        <div style={{ fontSize: 12, color: "var(--text-light)", marginBottom: 6 }}>🗓️ {formatFecha(n.createdAt)}</div>
                        <div style={{ fontSize: 13.5, color: "var(--text-muted)" }}>{n.contenido}</div>
                      </div>
                      <button className="btn btn-red" onClick={() => eliminarNoticia(n.id)} style={{ padding: "6px 12px", fontSize: 12.5, flexShrink: 0 }}>🗑️</button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 🗃️ TAB 9: HISTORIAL */}
        {activeTab === "archivo" && (
          <div className="fade-in" style={{ display: "flex", flexDirection: "column", gap: 24 }}>
            <div className="bento-card card-pad" style={{ "--bento-accent": "#ef4444" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
                <div>
                  <div className="section-kicker" style={{ color: "var(--danger-text)", marginBottom: 4 }}>ARCHIVO // REPORTES</div>
                  <h4 style={{ fontFamily: "var(--font-display)", fontSize: 19, fontWeight: 700, color: "var(--text-dark)" }}>
                    Reportes Archivados ({groupedArchivedReportes.length})
                  </h4>
                </div>
                {archivedReportes.some(r => r.estado === "borrada") && typeof verificarResenasBorradas === "function" && (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    disabled={checkingOrphanReviews || purgingOrphanReviews}
                    style={{ fontSize: 12, padding: "7px 13px" }}
                    onClick={async () => {
                      setCheckingOrphanReviews(true);
                      try {
                        const borradaIds = archivedReportes
                          .filter(r => r.estado === "borrada" && r.resId)
                          .map(r => r.resId);
                        const active = await verificarResenasBorradas(borradaIds);
                        setOrphanReviews(active);
                        if (active.length === 0) {
                          showToast("✅ Verificado: todas esas reseñas ya no existen en la base de datos.");
                        } else {
                          showToast(`⚠️ Se encontraron ${active.length} reseñas que seguían activas.`);
                        }
                      } catch (e) {
                        console.error("Error verificando reseñas archivadas:", e);
                        showToast("❌ No se pudo verificar en la base de datos.");
                      } finally {
                        setCheckingOrphanReviews(false);
                      }
                    }}
                  >
                    {checkingOrphanReviews ? "Verificando..." : "🔍 Verificar si quedan reseñas activas"}
                  </button>
                )}
              </div>

              {Array.isArray(orphanReviews) && orphanReviews.length > 0 && (
                <div style={{ marginBottom: 14, padding: 14, borderRadius: 12, background: "rgba(239, 68, 68, 0.1)", border: "1px solid rgba(239, 68, 68, 0.35)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 8 }}>
                    <span style={{ fontSize: 13, fontWeight: 800, color: "#ef4444" }}>
                      ⚠️ {orphanReviews.length} {orphanReviews.length === 1 ? "reseña marcada como borrada sigue activa" : "reseñas marcadas como borradas siguen activas"} en Supabase
                    </span>
                    <button
                      type="button"
                      className="btn btn-red"
                      disabled={purgingOrphanReviews}
                      style={{ fontSize: 12, padding: "7px 14px" }}
                      onClick={async () => {
                        if (!window.confirm(`¿Eliminar definitivamente estas ${orphanReviews.length} reseñas de Supabase?`)) return;
                        setPurgingOrphanReviews(true);
                        try {
                          const removed = await purgarResenasHuerfanas(orphanReviews);
                          setOrphanReviews([]);
                          showToast(`🗑️ ${removed} ${removed === 1 ? "reseña eliminada" : "reseñas eliminadas"} definitivamente.`);
                        } catch (e) {
                          console.error("Error purgando reseñas:", e);
                          showToast(`❌ ${e?.message || "No se pudieron eliminar todas."}`);
                        } finally {
                          setPurgingOrphanReviews(false);
                        }
                      }}
                    >
                      {purgingOrphanReviews ? "Eliminando..." : `🗑️ Eliminar las ${orphanReviews.length} ahora`}
                    </button>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 180, overflowY: "auto" }}>
                    {orphanReviews.map(item => {
                      const pName = profesores.find(p => p.id === item.prof_id)?.nombre || item.prof_id;
                      return (
                        <div key={item.id} style={{ fontSize: 12.5, color: "var(--text-dark)", background: "var(--card-bg)", padding: "8px 10px", borderRadius: 8, border: "1px solid var(--border-color)" }}>
                          <strong>{pName}:</strong> {item.texto}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {groupedArchivedReportes.length === 0 ? (
                <div style={{ color: "var(--text-light)", fontSize: 13.5 }}>No hay reportes en el historial.</div>
              ) : (
                <>
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {groupedArchivedReportes.slice(0, visibleArchivedReports).map(({ key, rep, ids, count }) => (
                      <div key={key} style={{ padding: 14, background: "var(--ghost-bg)", borderRadius: 12, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                        <div>
                          <div style={{ fontSize: 11.5, fontWeight: 800, color: rep.estado === "borrada" ? "#ef4444" : "#10b981", marginBottom: 4 }}>
                            {rep.estado === "borrada" ? "🗑️ RESEÑA BORRADA" : "✅ REPORTE DESCARTADO"}
                            {count > 1 ? ` · Reportada ${count} veces` : ""}
                          </div>
                          <div style={{ fontSize: 13.5, color: "var(--text-dark)" }}>{rep.texto}</div>
                        </div>
                        <button className="btn btn-red" style={{ fontSize: 11.5, padding: "6px 12px", flexShrink: 0 }} onClick={() => destruirReporteGrupo(ids)}>Eliminar</button>
                      </div>
                    ))}
                  </div>
                  {visibleArchivedReports < groupedArchivedReportes.length && (
                    <div style={{ textAlign: "center", marginTop: 16 }}>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{ fontSize: 13, padding: "9px 18px", fontWeight: 700, borderRadius: 999 }}
                        onClick={() => setVisibleArchivedReports(v => v + 15)}
                      >
                        ⬇️ Mostrar más reportes ({groupedArchivedReportes.length - visibleArchivedReports} restantes)
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="bento-card card-pad" style={{ "--bento-accent": "#f59e0b" }}>
              <div className="section-kicker section-kicker--amber" style={{ marginBottom: 4 }}>ARCHIVO // BUZÓN</div>
              <h4 style={{ fontFamily: "var(--font-display)", fontSize: 19, fontWeight: 700, color: "var(--text-dark)", marginBottom: 14 }}>Sugerencias Archivadas ({archivedFeedbacks.length})</h4>
              {archivedFeedbacks.length === 0 ? (
                <div style={{ color: "var(--text-light)", fontSize: 13.5 }}>No hay sugerencias archivadas.</div>
              ) : (
                <>
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {archivedFeedbacks.slice(0, visibleArchivedFeedbacks).map(f => (
                      <div key={f.id} style={{ padding: 14, background: "var(--ghost-bg)", borderRadius: 12, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                        <div style={{ fontSize: 13.5, color: "var(--text-dark)" }}>{f.mensaje}</div>
                        <button className="btn btn-red" style={{ fontSize: 11.5, padding: "6px 12px", flexShrink: 0 }} onClick={() => destruirFeedback(f.id)}>Eliminar</button>
                      </div>
                    ))}
                  </div>
                  {visibleArchivedFeedbacks < archivedFeedbacks.length && (
                    <div style={{ textAlign: "center", marginTop: 16 }}>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{ fontSize: 13, padding: "9px 18px", fontWeight: 700, borderRadius: 999 }}
                        onClick={() => setVisibleArchivedFeedbacks(v => v + 15)}
                      >
                        ⬇️ Mostrar más sugerencias ({archivedFeedbacks.length - visibleArchivedFeedbacks} restantes)
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
