import { useState, useEffect, useRef, useCallback, useMemo, Suspense } from "react";
import { Routes, Route, Navigate, useNavigate, useParams, useLocation } from "react-router-dom";
import { supabase } from "./services/supabase.js";
import {
  fromDbProfesor,
  fetchProfesores,
  fetchProfesorById,
  fetchExistingResenaIds,
  fetchResenasByProf,
  fetchTodasLasResenas,
  fetchCarreras,
  fetchNoticias,
  fetchSolicitudes,
  subscribeSolicitudes,
  fetchFeedbacks,
  fetchReportes,
  insertProfesor,
  insertResena,
  voteResenaRpc,
  incrementVelaRpc,
  addCursoRpc,
  recommendFacultadRpc,
  insertReporte,
  insertFeedback,
  insertSolicitud,
  voteSolicitudRpc,
  updateProfesorAdmin,
  deleteProfesorAdmin,
  deleteResenaAdmin,
  mergeProfesoresRpc,
  updateProfesoresCursosBatch,
  updateSolicitudesCursoBatch,
  insertNoticiaPublic,
  insertNoticiaAdmin,
  deleteNoticiaAdmin,
  updateFeedbackAdmin,
  deleteFeedbackAdmin,
  updateReportesEstadoAdmin,
  deleteReporteAdmin,
  deleteSolicitudAdmin,
} from "./services/dataService.js";
import { FORM_EMPTY, ADD_EMPTY, FRASES_INICIO, TITULOS_INICIO, CRIT } from "./constants.js";
import { calcRating, isScoredReview, similarity, capitalizeName, normalizeCourseKey, resolveCanonicalCourse, validateCourseInput } from "./utils/helpers.js";
import {
  CACHE_TTL_MS,
  fetchCached,
  invalidateCache,
} from "./utils/localCache.js";

import "./index.css";
import { Header } from "./components/Header.jsx";
import { Footer } from "./components/Footer.jsx";
import { Toast } from "./components/UI/Toast.jsx";
import { ScrollToTop } from "./components/UI/ScrollToTop.jsx";
import { ErrorBoundary } from "./components/UI/ErrorBoundary.jsx";
import { lazyWithRetry } from "./utils/lazyWithRetry.js";
import { Home } from "./pages/Home.jsx";
const Ranking = lazyWithRetry(() => import("./pages/Ranking.jsx").then((m) => ({ default: m.Ranking })));
const Agregar = lazyWithRetry(() => import("./pages/Agregar.jsx").then((m) => ({ default: m.Agregar })));
const Perfil = lazyWithRetry(() => import("./pages/Perfil.jsx").then((m) => ({ default: m.Perfil })));
const Feedback = lazyWithRetry(() => import("./pages/Feedback.jsx").then((m) => ({ default: m.Feedback })));
const Solicitudes = lazyWithRetry(() => import("./pages/Solicitudes.jsx").then((m) => ({ default: m.Solicitudes })));
const Noticias = lazyWithRetry(() => import("./pages/Noticias.jsx").then((m) => ({ default: m.Noticias })));
const Acerca = lazyWithRetry(() => import("./pages/Acerca.jsx").then((m) => ({ default: m.Acerca })));
const Admin = lazyWithRetry(() => import("./pages/Admin.jsx"));

function RouteLoadingFallback() {
  return (
    <div className="route-loading-shell" role="status" aria-live="polite">
      <div className="card route-loading-card fade-in">
        <div className="route-loading-spinner" aria-hidden="true" />
        <div style={{ fontFamily: "var(--font-display)", fontSize: 15, fontWeight: 700, color: "var(--text-dark)" }}>
          Cargando sección...
        </div>
        <div style={{ fontSize: 12.5, color: "var(--text-light)" }}>
          Preparando vista
        </div>
      </div>
    </div>
  );
}

// Wrapper that resolves profesor from URL param and resets form state cleanly on profId change
function PerfilRoute(props) {
  const { profId } = useParams();
  return <PerfilRouteContent key={profId} profId={profId} {...props} />;
}

function PerfilRouteContent({ profId, profesores, setProfesores, loading, resenas, setResenas, carreras, showToast, reportes, reportadosLocal, setReportadosLocal, votados, setVotados, velasEncendidas, encenderVela, formRef, recomendarFacultad, savedIds, toggleSaveProf, setRankCursoFiltro, setRankFacFiltro, setRankSedeFiltro, navigate }) {
  const nav = useNavigate();
  const [form, setForm] = useState(FORM_EMPTY);
  const [formErr, setFormErr] = useState("");
  
  const selProf = profesores.find(p => p.id === profId) || null;

  const rawCursos = selProf?.cursos;
  const profCourses = useMemo(() => {
    if (!Array.isArray(rawCursos)) return [];
    const seen = new Set();
    const result = [];
    for (const raw of rawCursos) {
      if (typeof raw !== "string") continue;
      const trimmed = raw.trim();
      if (!trimmed || seen.has(trimmed)) continue;
      seen.add(trimmed);
      result.push(raw);
    }
    return result;
  }, [rawCursos]);

  const effectiveCurso = form.curso && profCourses.includes(form.curso) ? form.curso : "";

  // Fetch reviews for this professor using 5-min SWR cache
  useEffect(() => {
    if (!profId) return;
    let cancelled = false;
    const applyResenas = (items) => {
      if (!cancelled) {
        setResenas(prev => ({ ...prev, [profId]: items }));
      }
    };
    fetchCached(`resenas_${profId}`, () => fetchResenasByProf(profId), CACHE_TTL_MS, { onRevalidate: applyResenas })
      .then(applyResenas)
      .catch(e => {
        console.error("Error al cargar reseñas del profesor:", e);
      });
    return () => { cancelled = true; };
  }, [profId, setResenas]);

  const allR = resenas[profId] || [];
  const scoredR = allR.filter(isScoredReview);
  const critAvg = CRIT.reduce((acc, c) => ({ ...acc, [c]: scoredR.length ? (scoredR.reduce((a, b) => a + Number(b.criterios?.[c] || 0), 0) / scoredR.length) : 0 }), {});
  const globalRating = calcRating(allR);
  const carrerasForm = form.facultadAlumno ? (carreras[form.facultadAlumno] || []) : [...new Set(Object.values(carreras).flat())].sort();

  const submitResena = async () => {
    const isMemorial = Boolean(selProf?.enMemoria);
    if (isMemorial) {
      if (form.texto.trim().length < 10) {
        setFormErr("Escribe al menos 10 caracteres en tu recuerdo o mensaje.");
        return false;
      }
      try {
        const localResena = await insertResena(profId, {
          tipo: "homenaje",
          texto: form.texto.trim(),
          facultadAlumno: form.facultadAlumno || "",
          carrera: form.carrera || "",
          ciclo: form.ciclo || "",
          semestre: form.semestre || "",
          ...(effectiveCurso ? { curso: effectiveCurso } : {}),
        });
        const updatedR = [localResena, ...allR];
        setResenas(prev => ({ ...prev, [profId]: updatedR }));
        invalidateCache(`resenas_${profId}`);
        setForm(FORM_EMPTY); setFormErr("");
        showToast("🕯️ ¡Gracias por compartir tu recuerdo!");
        return true;
      } catch (e) {
        console.error("Error al publicar recuerdo:", e);
        showToast("❌ Error al publicar. Verifica tu conexión.");
        return false;
      }
    }

    if (!form.texto.trim() || CRIT.some(c => form[c] === 0)) {
      setFormErr("Completa todos los criterios y escribe un comentario.");
      return false;
    }
    try {
      const localResena = await insertResena(profId, {
        texto: form.texto,
        criterios: { claridad: form.claridad, puntualidad: form.puntualidad, trato: form.trato, examenes: form.examenes },
        facultadAlumno: form.facultadAlumno || "",
        carrera: form.carrera || "",
        ciclo: form.ciclo || "",
        semestre: form.semestre || "",
        ...(effectiveCurso ? { curso: effectiveCurso } : {}),
      });
      const updatedR = [localResena, ...allR];
      const newRating = calcRating(updatedR);
      const scoredCount = updatedR.filter(isScoredReview).length;
      setResenas(prev => ({ ...prev, [profId]: updatedR }));
      setProfesores(prev => prev.map(p => p.id === profId ? { ...p, rating: newRating, totalReseñas: scoredCount } : p));
      invalidateCache(`resenas_${profId}`, "profesores");
      setForm(FORM_EMPTY); setFormErr("");
      showToast("✅ ¡Reseña publicada de forma anónima!");
      return true;
    } catch (e) {
      console.error("Error al publicar reseña:", e);
      showToast("❌ Error al publicar. Verifica tu conexión.");
      return false;
    }
  };

  const toggleUtil = async (pId, resId, tipo) => {
    if (votados[resId]) return;
    const r = resenas[pId]?.find(x => x.id === resId); if (!r) return;
    try {
      await voteResenaRpc(resId, tipo);
      setResenas(prev => ({
        ...prev,
        [pId]: (prev[pId] || []).map(x => x.id === resId ? { ...x, [tipo]: (x[tipo] || 0) + 1 } : x),
      }));
      invalidateCache(`resenas_${pId}`);
      const nuevos = { ...votados, [resId]: tipo };
      setVotados(nuevos);
      localStorage.setItem("rmp_votes", JSON.stringify(nuevos));
    } catch (e) {
      console.error("Error al registrar voto:", e);
      showToast("❌ Error al registrar tu voto.");
    }
  };

  const reportarResena = async (pId, resId, texto, profNombre) => {
    if (reportadosLocal[resId] || reportes.some(r => r.resId === resId)) {
      showToast("⚠️ Esta reseña ya fue reportada.");
      return;
    }
    if (!window.confirm("¿Reportar esta reseña como inapropiada o falsa?")) return;
    try {
      await insertReporte({ profId: pId, resId, texto, profNombre });
      const nuevosRep = { ...reportadosLocal, [resId]: true };
      setReportadosLocal(nuevosRep);
      localStorage.setItem("rmp_reported", JSON.stringify(nuevosRep));
      showToast("⚠️ Reseña reportada. La revisaremos pronto.");
    } catch (e) {
      console.error("Error al enviar reporte:", e);
      showToast("❌ Error al enviar el reporte. Verifica tu conexión.");
    }
  };

  if (!selProf && loading) {
    return (
      <div className="page-transition" style={{ maxWidth: 600, margin: "80px auto", padding: "0 16px", textAlign: "center" }}>
        <div className="card" style={{ padding: 44 }}>
          <div style={{ fontSize: 16, fontWeight: 700, color: "var(--text-muted)" }}>Cargando perfil del profesor...</div>
        </div>
      </div>
    );
  }

  if (!selProf) {
    return (
      <div className="page-transition" style={{ maxWidth: 600, margin: "80px auto", padding: "0 16px", textAlign: "center" }}>
        <div className="card" style={{ padding: 48 }}>
          <div style={{ fontSize: 56, marginBottom: 16 }}>🔍</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: "var(--text-dark)", marginBottom: 8 }}>Profesor no encontrado</div>
          <div style={{ fontSize: 14, color: "var(--text-muted)", marginBottom: 24 }}>Es posible que haya sido eliminado o que el enlace sea incorrecto.</div>
          <button className="btn btn-blue" onClick={() => nav("/")}>← Volver al inicio</button>
        </div>
      </div>
    );
  }

  return (
    <div className="page-transition">
      <Perfil
        profesores={profesores}
        selProf={selProf}
        navigate={navigate}
        allR={allR}
        globalRating={globalRating}
        critAvg={critAvg}
        form={form} setForm={setForm}
        profCourses={profCourses}
        effectiveCurso={effectiveCurso}
        formErr={formErr} setFormErr={setFormErr}
        submitResena={submitResena}
        carrerasForm={carrerasForm}
        carreras={carreras}
        votados={votados} toggleUtil={toggleUtil}
        reportes={reportes} reportadosLocal={reportadosLocal} reportarResena={reportarResena}
        formRef={formRef}
        recomendarFacultad={recomendarFacultad}
        velasEncendidas={velasEncendidas}
        encenderVela={encenderVela}
        savedIds={savedIds}
        toggleSaveProf={toggleSaveProf}
        onSelectCourse={(curso) => {
          setRankFacFiltro?.("Todas");
          setRankSedeFiltro?.("Todas");
          setRankCursoFiltro?.(curso);
          nav("/ranking");
        }}
      />
    </div>
  );
}

export default function App() {
  const nav = useNavigate();
  const location = useLocation();
  const [profesores, setProfesores] = useState([]);
  const [resenas, setResenas] = useState({});
  const [carreras, setCarreras] = useState({});
  const [busqueda, setBusqueda] = useState("");
  const [facFiltro, setFacFiltro] = useState("Todas");
  const [sedeFiltro, setSedeFiltro] = useState([]);
  const [sortBy, setSortBy] = useState("aleatorio");
  const [addProf, setAddProf] = useState(ADD_EMPTY);
  const [addMode, setAddMode] = useState("nuevo");
  const [addProfSel, setAddProfSel] = useState(null);
  const [addCurso, setAddCurso] = useState("");
  const [addCursosPend, setAddCursosPend] = useState([]);
  const [addCursoSede, setAddCursoSede] = useState([]);
  const [addCursoFac, setAddCursoFac] = useState([]);
  const [toast, setToast] = useState(null);
  const showToast = useCallback(msg => setToast(msg), []);
  const [rankTab, setRankTab] = useState(() => sessionStorage.getItem("rankTab") || "top");
  const [rankCursoFiltro, setRankCursoFiltro] = useState(() => sessionStorage.getItem("rankCurso") || "");
  const [rankFacFiltro, setRankFacFiltro] = useState(() => sessionStorage.getItem("rankFac") || "Todas");
  const [rankSedeFiltro, setRankSedeFiltro] = useState(() => sessionStorage.getItem("rankSede") || "Todas");
  const [loading, setLoading] = useState(true);
  const [adminUser, setAdminUser] = useState(null);
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPass, setAdminPass] = useState("");
  const [adminLoading, setAdminLoading] = useState(false);
  const [reportesState, setReportesState] = useState({ uid: null, items: [] });
  const [noticias, setNoticias] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);
  const [fraseSeed] = useState(() => Math.floor(Math.random() * FRASES_INICIO.length));
  const fraseInicio = useMemo(() => {
    const keyHash = (location.key || "").split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    return FRASES_INICIO[(fraseSeed + keyHash) % FRASES_INICIO.length];
  }, [fraseSeed, location.key]);
  const [tituloSeed] = useState(() => Math.floor(Math.random() * TITULOS_INICIO.length));
  const tituloInicio = useMemo(() => {
    const keyHash = (location.key || "").split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    return TITULOS_INICIO[(tituloSeed + keyHash) % TITULOS_INICIO.length];
  }, [tituloSeed, location.key]);
  const [editCursoProf, setEditCursoProf] = useState(null);
  const [editCursoVal, setEditCursoVal] = useState("");
  const [todasResenas, setTodasResenas] = useState([]);
  const [solicitudes, setSolicitudes] = useState([]);
  const carrerasLoadedRef = useRef(false);
  
  // Dark mode
  const [darkMode, setDarkMode] = useState(() => {
    try { return localStorage.getItem("rmp_theme") === "dark"; }
    catch { return false; }
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", darkMode ? "dark" : "light");
    localStorage.setItem("rmp_theme", darkMode ? "dark" : "light");
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) themeMeta.setAttribute("content", darkMode ? "#071126" : "#0C447C");
  }, [darkMode]);

  const [savedIds, setSavedIds] = useState(() => {
    try { return JSON.parse(localStorage.getItem("rmp_saved_profs") || "[]"); }
    catch { return []; }
  });

  const toggleSaveProf = useCallback((profId, profNombre) => {
    setSavedIds(prev => {
      const exists = prev.includes(profId);
      const next = exists ? prev.filter(id => id !== profId) : [...prev, profId];
      try { localStorage.setItem("rmp_saved_profs", JSON.stringify(next)); } catch (err) { console.warn("No se pudo guardar profesores favoritos:", err); }
      showToast(exists ? `🔖 Quitaste a ${profNombre || "profesor"} de tu lista` : `🔖 Guardaste a ${profNombre || "profesor"} en tu lista`);
      return next;
    });
  }, [showToast]);

  const [votados, setVotados] = useState(() => {
    try { return JSON.parse(localStorage.getItem("rmp_votes") || "{}"); }
    catch { return {}; }
  });

  const [velasEncendidas, setVelasEncendidas] = useState(() => {
    try { return JSON.parse(localStorage.getItem("rmp_candles") || "{}"); }
    catch { return {}; }
  });

  const encenderVela = useCallback(async (profId) => {
    if (!profId || velasEncendidas[profId]) return;
    try {
      const nextVelas = await incrementVelaRpc(profId);
      setProfesores(prev => prev.map(p => p.id === profId ? { ...p, velas: Number(nextVelas ?? (Number(p.velas) || 0) + 1) } : p));
      invalidateCache("profesores");
      const next = { ...velasEncendidas, [profId]: true };
      setVelasEncendidas(next);
      try { localStorage.setItem("rmp_candles", JSON.stringify(next)); } catch (err) { console.warn("No se pudo guardar vela local:", err); }
      showToast("🕯️ Encendiste una vela en su memoria.");
    } catch (e) {
      console.error("Error al encender vela:", e);
      showToast("❌ No se pudo registrar tu vela. Intenta de nuevo.");
    }
  }, [velasEncendidas, showToast]);

  const [votadosSol, setVotadosSol] = useState(() => {
    try { return JSON.parse(localStorage.getItem("rmp_votes_sol") || "{}"); }
    catch { return {}; }
  });

  const [reportadosLocal, setReportadosLocal] = useState(() => {
    try { return JSON.parse(localStorage.getItem("rmp_reported") || "{}"); }
    catch { return {}; }
  });
  
  const formRef = useRef();

  useEffect(() => {
    let cancelled = false;
    if (adminUser) {
      fetchProfesores({ bypassEdge: true })
        .then(rows => {
          if (!cancelled) {
            setProfesores(rows.map(r => fromDbProfesor(r)));
            setLoading(false);
          }
        })
        .catch(e => {
          console.error("Error al cargar profesores (admin):", e);
          if (!cancelled) setLoading(false);
        });
      return () => { cancelled = true; };
    }

    const applyProfesoresRows = (rows) => {
      if (!cancelled) {
        setProfesores(rows.map(r => fromDbProfesor(r)));
        setLoading(false);
      }
    };
    fetchCached("profesores", () => fetchProfesores(), CACHE_TTL_MS, { onRevalidate: applyProfesoresRows })
      .then(applyProfesoresRows)
      .catch(e => {
        console.error("Error al cargar profesores:", e);
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [adminUser]);

  const needsCarreras = location.pathname.startsWith("/agregar") || location.pathname.startsWith("/profesor/");

  useEffect(() => {
    if (!needsCarreras || carrerasLoadedRef.current) return;
    let cancelled = false;
    const applyCarreras = (data) => {
      if (!cancelled && data && Object.keys(data).length > 0) {
        carrerasLoadedRef.current = true;
        setCarreras(data);
      }
    };
    fetchCached("carreras", () => fetchCarreras(), CACHE_TTL_MS, { onRevalidate: applyCarreras })
      .then(applyCarreras)
      .catch(e => {
        console.error("Error al cargar carreras:", e);
      });
    return () => { cancelled = true; };
  }, [needsCarreras]);

  const cargarTodasLasResenas = async () => {
    if (!adminUser) return false;
    showToast("Cargando todas las reseñas...", 2500);
    try {
      const raw = await fetchTodasLasResenas();
      const profMap = new Map(profesores.map(p => [p.id, p]));
      const resenasMap = {};
      const allResenas = raw.map(r => {
        const p = profMap.get(r.profId);
        if (!resenasMap[r.profId]) resenasMap[r.profId] = [];
        resenasMap[r.profId].push(r);
        return {
          ...r,
          profNombre: r.profNombre || p?.nombre || "",
          profFac: r.profFac || p?.facultad || "",
        };
      });

      setTodasResenas(allResenas);
      setResenas(prev => ({ ...prev, ...resenasMap }));
      showToast(`✅ ${allResenas.length} reseñas cargadas correctamente.`);
      return true;
    } catch (e) {
      console.error("Error al cargar reseñas:", e);
      showToast("❌ Error al cargar reseñas.");
      return false;
    }
  };

  useEffect(() => {
    if (!adminUser) return;
    let cancelled = false;
    const uid = adminUser.id;
    fetchReportes()
      .then(items => {
        if (!cancelled) setReportesState({ uid, items });
      })
      .catch(e => console.error("Error al cargar reportes:", e));
    return () => { cancelled = true; };
  }, [adminUser]);

  const reportes = useMemo(
    () => (adminUser && reportesState.uid === adminUser.id ? reportesState.items : []),
    [adminUser, reportesState]
  );

  useEffect(() => {
    let cancelled = false;
    if (adminUser) {
      fetchNoticias()
        .then(items => { if (!cancelled) setNoticias(items); })
        .catch(e => console.error("Error al cargar noticias:", e));
      return () => { cancelled = true; };
    }

    if (location.pathname !== "/" && !location.pathname.startsWith("/noticias")) return;
    const applyNoticias = (items) => {
      if (!cancelled) setNoticias(items);
    };
    fetchCached("noticias", () => fetchNoticias(), CACHE_TTL_MS, { onRevalidate: applyNoticias })
      .then(applyNoticias)
      .catch(e => {
        console.error("Error al cargar noticias:", e);
      });
    return () => { cancelled = true; };
  }, [adminUser, location.pathname]);

  const needsFullSolicitudes = Boolean(adminUser) || location.pathname.startsWith("/solicitudes");

  useEffect(() => {
    let cancelled = false;
    if (needsFullSolicitudes) {
      fetchSolicitudes()
        .then(items => { if (!cancelled) setSolicitudes(items); })
        .catch(e => console.error("Error al cargar solicitudes:", e));
      const unsub = subscribeSolicitudes(items => {
        if (!cancelled) setSolicitudes(items);
      });
      return () => {
        cancelled = true;
        unsub();
      };
    }

    if (location.pathname !== "/" && !location.pathname.startsWith("/noticias")) return;
    const applySolicitudes = (items) => {
      if (!cancelled) setSolicitudes(items);
    };
    fetchCached("solicitudes", () => fetchSolicitudes(), CACHE_TTL_MS, { onRevalidate: applySolicitudes })
      .then(applySolicitudes)
      .catch(e => {
        console.warn("No se pudieron cargar solicitudes:", e);
      });
    return () => { cancelled = true; };
  }, [needsFullSolicitudes, location.pathname]);

  useEffect(() => {
    let cancelled = false;
    if (adminUser) {
      fetchFeedbacks({ isAdmin: true })
        .then(items => { if (!cancelled) setFeedbacks(items); })
        .catch(e => console.error("Error al cargar feedbacks:", e));
      return () => { cancelled = true; };
    }

    if (!location.pathname.startsWith("/feedback")) return;
    const applyFeedbacks = (items) => {
      if (!cancelled) setFeedbacks(items);
    };
    fetchCached("feedbacks_public", () => fetchFeedbacks({ isAdmin: false }), CACHE_TTL_MS, { onRevalidate: applyFeedbacks })
      .then(applyFeedbacks)
      .catch(e => {
        console.error("Error al cargar feedbacks:", e);
      });
    return () => { cancelled = true; };
  }, [adminUser, location.pathname]);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setAdminUser(data?.session?.user || null);
    });
    const { data: authSub } = supabase.auth.onAuthStateChange((_event, session) => {
      setAdminUser(session?.user || null);
    });
    return () => authSub?.subscription?.unsubscribe();
  }, []);

  // Scroll to top immediately on route changes
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [location.pathname]);

  // Persist ranking filters
  useEffect(() => {
    sessionStorage.setItem("rankTab", rankTab);
    sessionStorage.setItem("rankCurso", rankCursoFiltro);
    sessionStorage.setItem("rankFac", rankFacFiltro);
    sessionStorage.setItem("rankSede", rankSedeFiltro);
  }, [rankTab, rankCursoFiltro, rankFacFiltro, rankSedeFiltro]);

  // Universal navigate function that maps old page names to routes
  const navigate = useCallback((p, prof = null) => {
    setAddProf(ADD_EMPTY); setAddMode("nuevo"); setAddProfSel(null); setAddCurso(""); setAddCursosPend([]); setAddCursoSede([]); setAddCursoFac([]);
    
    if (p === "home") nav("/");
    else if (p === "perfil" && prof) nav(`/profesor/${prof.id}`);
    else if (p === "ranking") nav("/ranking");
    else if (p === "agregar") {
      if (prof) {
        setAddMode("curso");
        setAddProfSel(prof);
      }
      nav("/agregar");
    }
    else if (p === "feedback") nav("/feedback");
    else if (p === "solicitudes") nav("/solicitudes");
    else if (p === "noticias") nav("/noticias");
    else if (p === "acerca") nav("/acerca");
    else if (p === "admin") nav("/admin");
    else nav(`/${p}`);
  }, [nav]);

  // Determine active page from current pathname for Header
  const currentPage = (() => {
    const p = location.pathname;
    if (p === "/") return "home";
    if (p.startsWith("/ranking")) return "ranking";
    if (p.startsWith("/agregar")) return "agregar";
    if (p.startsWith("/feedback")) return "feedback";
    if (p.startsWith("/solicitudes")) return "solicitudes";
    if (p.startsWith("/noticias")) return "noticias";
    if (p.startsWith("/acerca")) return "acerca";
    if (p.startsWith("/profesor")) return "perfil";
    if (p.startsWith("/admin")) return "admin";
    return "home";
  })();

  const submitAddProf = async () => {
    if (!addProf.nombre.trim()) { showToast("⚠️ Escribe el nombre del profesor."); return; }
    const courseCheck = validateCourseInput(addProf.curso);
    if (!courseCheck.valid) { showToast(courseCheck.error); return; }
    if (addProf.incluirResena && (CRIT.some(c => addProf[c] === 0) || !addProf.texto.trim())) {
      showToast("⚠️ Completa todos los criterios y escribe un comentario de reseña.");
      return;
    }
    
    const similar = profesores.find(p => similarity(p.nombre, addProf.nombre) > 0.85);
    if (similar) { 
      showToast(`⚠️ Ya existe "${similar.nombre}". ¿Quisiste agregar un curso?`); 
      setAddProfSel(similar); 
      setAddMode("curso"); 
      setAddCurso(addProf.curso); 
      return; 
    }
    try {
      const hasReview = addProf.incluirResena;
      const avgReview = hasReview ? (addProf.claridad + addProf.puntualidad + addProf.trato + addProf.examenes) / 4 : 0;
      const initialRating = hasReview ? parseFloat(avgReview.toFixed(1)) : 0;

      // Resolver curso canónico contra el catálogo existente para evitar duplicados desde la creación
      const allGlobal = [...new Set(profesores.flatMap(p => p.cursos || []))];
      const canonicalCurso = resolveCanonicalCourse(addProf.curso, allGlobal);
      const facultadesList = addProf.facultades ? addProf.facultades : [addProf.facultad].filter(Boolean);
      const sedesList = addProf.sedes ? addProf.sedes : [addProf.sede].filter(Boolean);

      const createdRow = await insertProfesor({
        nombre: capitalizeName(addProf.nombre.trim()),
        facultades: facultadesList,
        sedes: sedesList,
        cursos: [canonicalCurso],
        bio: addProf.bio.trim() || "Profesor de la Universidad Científica del Sur.",
      });

      if (hasReview) {
        await insertResena(createdRow.id, {
          texto: addProf.texto,
          criterios: { claridad: addProf.claridad, puntualidad: addProf.puntualidad, trato: addProf.trato, examenes: addProf.examenes },
          facultadAlumno: addProf.facultadAlumno || "",
          carrera: addProf.carrera || "",
          ciclo: addProf.ciclo || "",
          semestre: addProf.semestre || "",
          ...(canonicalCurso ? { curso: canonicalCurso } : {}),
        });
      }

      const mappedProf = fromDbProfesor({
        ...createdRow,
        rating: initialRating,
        total_resenas: hasReview ? 1 : 0,
      });
      setProfesores(prev => [mappedProf, ...prev]);
      invalidateCache("profesores", `resenas_${createdRow.id}`);
      showToast(hasReview ? "✅ ¡Profesor agregado con tu primera reseña!" : "✅ ¡Profesor registrado exitosamente!");
      setTimeout(() => nav("/"), 1200);
    } catch (e) {
      console.error("Error al agregar profesor:", e);
      showToast("❌ Error al agregar. Verifica tu conexión.");
    }
  };

  // Guarda en una sola operación todos los cursos en cola (más el que esté escrito en el input)
  // y se queda en la página para poder seguir añadiendo sin repetir todo el flujo.
  const submitAgregarCurso = async (nuevaSede, nuevaFac) => {
    if (!addProfSel) return;
    const allGlobal = [...new Set(profesores.flatMap(p => p.cursos || []))];
    const existingKeys = new Set((addProfSel.cursos || []).map(c => normalizeCourseKey(c)));

    const candidatos = [...addCursosPend];
    if (addCurso.trim()) {
      const courseCheck = validateCourseInput(addCurso);
      if (!courseCheck.valid) { showToast(courseCheck.error); return; }
      candidatos.push(resolveCanonicalCourse(addCurso, allGlobal));
    }

    const aGuardar = [];
    const keysVistas = new Set();
    let duplicados = 0;
    for (const c of candidatos) {
      const key = normalizeCourseKey(c);
      if (!key || existingKeys.has(key) || keysVistas.has(key)) { duplicados += 1; continue; }
      keysVistas.add(key);
      aGuardar.push(c);
    }

    if (aGuardar.length === 0) {
      showToast(duplicados > 0 ? "⚠️ Esos cursos ya están registrados en este profesor." : "⚠️ Añade al menos un curso a la lista.");
      return;
    }

    const guardados = [];
    let ultimaFila = null;
    try {
      for (let i = 0; i < aGuardar.length; i += 1) {
        // Sedes y facultades nuevas solo hacen falta en la primera llamada (el RPC las fusiona)
        ultimaFila = await addCursoRpc(
          addProfSel.id,
          aGuardar[i],
          i === 0 ? (nuevaSede || []) : [],
          i === 0 ? (nuevaFac || []) : []
        );
        guardados.push(aGuardar[i]);
      }
      const actualizado = fromDbProfesor(ultimaFila, addProfSel._randomOrder);
      setProfesores(prev => prev.map(p => p.id === addProfSel.id ? fromDbProfesor(ultimaFila, p._randomOrder) : p));
      setAddProfSel(actualizado);
      setAddCursosPend([]);
      setAddCurso("");
      setAddCursoSede([]);
      setAddCursoFac([]);
      invalidateCache("profesores");
      showToast(
        guardados.length === 1
          ? `✅ Curso "${guardados[0]}" agregado a ${addProfSel.nombre}`
          : `✅ ${guardados.length} cursos agregados a ${addProfSel.nombre}`
      );
    } catch (e) {
      console.error("Error al agregar cursos:", e);
      if (guardados.length > 0 && ultimaFila) {
        // Guardado parcial: reflejamos lo que sí se guardó y dejamos en cola solo lo pendiente
        setProfesores(prev => prev.map(p => p.id === addProfSel.id ? fromDbProfesor(ultimaFila, p._randomOrder) : p));
        setAddProfSel(fromDbProfesor(ultimaFila, addProfSel._randomOrder));
        setAddCursosPend(aGuardar.filter(c => !guardados.includes(c)));
        setAddCurso("");
        invalidateCache("profesores");
        showToast(`⚠️ Se guardaron ${guardados.length} de ${aGuardar.length} cursos. Reintenta con los restantes.`);
      } else {
        showToast("❌ Error al agregar el curso.");
      }
    }
  };

  const editarProfesor = async (id, nombre, bio, sede, alerta = "", facultades = [], sedes = [], memorialData = null) => {
    try {
      const updates = { nombre: capitalizeName(nombre.trim()), bio: bio.trim(), alerta: alerta.trim() };

      if (facultades && facultades.length > 0) {
        updates.facultades = facultades;
        updates.facultad = facultades[0];
      }
      if (sedes && sedes.length > 0) {
        updates.sedes = sedes;
        updates.sede = sedes[0];
      } else {
        updates.sede = sede;
      }
      if (memorialData !== null) {
        updates.enMemoria = Boolean(memorialData.enMemoria);
        updates.mensajeHomenaje = (memorialData.mensajeHomenaje || "").trim();
        updates.fechasHomenaje = (memorialData.fechasHomenaje || "").trim();
      }
      await updateProfesorAdmin(id, updates);
      setProfesores(prev => prev.map(p => p.id === id ? fromDbProfesor({ ...p, ...updates }, p._randomOrder) : p));
      invalidateCache("profesores");
      showToast("✅ Profesor actualizado.");
    } catch (e) {
      console.error("Error al editar el profesor:", e);
      showToast("❌ Error al editar el profesor.");
    }
  };

  const recomendarFacultad = async (id, facultad) => {
    try {
      const nextRecs = await recommendFacultadRpc(id, facultad);
      setProfesores(prev => prev.map(p => p.id === id ? { ...p, recomendacionesFacultad: nextRecs } : p));
      localStorage.setItem(`rec_fac_${id}_${facultad}`, "true");
      invalidateCache("profesores");
      showToast(`✅ Sugerencia para ${facultad} enviada.`);
    } catch (e) {
      console.error("Error al enviar la sugerencia de facultad:", e);
      showToast("❌ Error al enviar la sugerencia.");
    }
  };

  const aplicarSugerenciaFacultad = async (prof, facultad) => {
    try {
      const combinedFacs = [...new Set([...(prof.facultades || [prof.facultad]), facultad])];
      const nextRecs = { ...(prof.recomendacionesFacultad || {}) };
      delete nextRecs[facultad];
      const updates = {
        facultades: combinedFacs,
        facultad: combinedFacs[0],
        recomendacionesFacultad: nextRecs,
      };
      await updateProfesorAdmin(prof.id, updates);
      setProfesores(prev => prev.map(p => p.id === prof.id ? fromDbProfesor({ ...p, ...updates }, p._randomOrder) : p));
      invalidateCache("profesores");
      showToast(`✅ Facultad ${facultad} agregada a ${prof.nombre}.`);
    } catch (e) {
      console.error("Error al aplicar sugerencia de facultad:", e);
      showToast("❌ Error al aplicar sugerencia.");
    }
  };

  const rechazarSugerenciaFacultad = async (profId, facultad) => {
    try {
      const target = profesores.find(p => p.id === profId);
      const nextRecs = { ...(target?.recomendacionesFacultad || {}) };
      delete nextRecs[facultad];
      await updateProfesorAdmin(profId, { recomendacionesFacultad: nextRecs });
      setProfesores(prev => prev.map(p => p.id === profId ? { ...p, recomendacionesFacultad: nextRecs } : p));
      invalidateCache("profesores");
      showToast("✅ Sugerencia rechazada.");
    } catch (e) {
      console.error("Error al rechazar sugerencia de facultad:", e);
      showToast("❌ Error al rechazar sugerencia.");
    }
  };

  const limpiarTodasSugerencias = async (profId) => {
    try {
      await updateProfesorAdmin(profId, { recomendacionesFacultad: {} });
      setProfesores(prev => prev.map(p => p.id === profId ? { ...p, recomendacionesFacultad: {} } : p));
      invalidateCache("profesores");
      showToast("✅ Sugerencias limpiadas.");
    } catch (e) {
      console.error("Error al limpiar sugerencias:", e);
      showToast("❌ Error al limpiar sugerencias.");
    }
  };

  const eliminarCurso = async (prof, curso) => {
    if (!window.confirm(`¿Eliminar el curso "${curso}" de ${prof.nombre}?`)) return;
    try {
      const nextCursos = (prof.cursos || []).filter(c => c !== curso);
      await updateProfesorAdmin(prof.id, { cursos: nextCursos });
      setProfesores(prev => prev.map(p => p.id === prof.id ? fromDbProfesor({ ...p, cursos: nextCursos }, p._randomOrder) : p));
      invalidateCache("profesores");
      showToast("✅ Curso eliminado.");
    } catch (e) {
      console.error("Error al eliminar el curso:", e);
      showToast("❌ Error al eliminar el curso.");
    }
  };

  const adminAgregarCurso = async (prof) => {
    const courseCheck = validateCourseInput(editCursoVal);
    if (!courseCheck.valid) { showToast(courseCheck.error); return; }

    const allGlobal = [...new Set(profesores.flatMap(p => p.cursos || []))];
    const newCurso = resolveCanonicalCourse(editCursoVal, allGlobal);
    const newCursoKey = normalizeCourseKey(newCurso);

    if ((prof.cursos || []).some(c => normalizeCourseKey(c) === newCursoKey)) {
      showToast("⚠️ Ese curso ya existe en este profesor.");
      return;
    }
    try {
      const nextCursos = [...(prof.cursos || []), newCurso];
      await updateProfesorAdmin(prof.id, { cursos: nextCursos });
      setProfesores(prev => prev.map(p => p.id === prof.id ? fromDbProfesor({ ...p, cursos: nextCursos }, p._randomOrder) : p));
      invalidateCache("profesores");
      setEditCursoProf(null); setEditCursoVal("");
      showToast(`✅ Curso "${newCurso}" agregado.`);
    } catch (e) {
      console.error("Error al agregar el curso (admin):", e);
      showToast("❌ Error al agregar el curso.");
    }
  };

  const eliminarProfesor = async (p) => {
    if (!window.confirm(`¿Eliminar a ${p.nombre} y todas sus reseñas?`)) return;
    try {
      await deleteProfesorAdmin(p.id);
      setProfesores(prev => prev.filter(x => x.id !== p.id));
      setTodasResenas(prev => prev.filter(r => r.profId !== p.id));
      invalidateCache("profesores", `resenas_${p.id}`);
      showToast(`🗑️ ${p.nombre} eliminado.`);
    } catch (e) {
      console.error("Error al eliminar profesor:", e);
      showToast("❌ Error al eliminar.");
    }
  };

  const fusionarCursosGlobal = async (cursoMalo, cursoBueno, skipConfirm = false) => {
    if (!cursoMalo || !cursoBueno) {
      showToast("⚠️ Debes seleccionar un curso incorrecto y escribir el correcto.");
      return false;
    }

    if (cursoMalo === cursoBueno) {
      showToast("⚠️ El curso incorrecto y el correcto son exactamente iguales.");
      return false;
    }

    const profesAfectados = profesores.filter(p => (p.cursos || []).includes(cursoMalo));
    if (profesAfectados.length === 0) {
      showToast(`⚠️ No se encontró a ningún profesor con el curso "${cursoMalo}".`);
      return false;
    }

    if (!skipConfirm && !window.confirm(`¿Reemplazar "${cursoMalo}" por "${cursoBueno}" en ${profesAfectados.length} profesor(es)?`)) return false;

    try {
      const profUpdates = profesAfectados.map(p => ({
        id: p.id,
        cursos: [...new Set((p.cursos || []).map(c => c === cursoMalo ? cursoBueno : c))],
      }));
      const solAfectadas = (solicitudes || []).filter(s => s.curso === cursoMalo);
      const solUpdates = solAfectadas.map(s => ({ id: s.id, curso: cursoBueno }));

      await updateProfesoresCursosBatch(profUpdates);
      if (solUpdates.length > 0) await updateSolicitudesCursoBatch(solUpdates);

      const profMap = new Map(profUpdates.map(u => [u.id, u.cursos]));
      setProfesores(prev => prev.map(p => profMap.has(p.id) ? fromDbProfesor({ ...p, cursos: profMap.get(p.id) }, p._randomOrder) : p));
      if (solUpdates.length > 0) {
        const solIds = new Set(solUpdates.map(s => s.id));
        setSolicitudes(prev => prev.map(s => solIds.has(s.id) ? { ...s, curso: cursoBueno } : s));
      }
      invalidateCache("profesores", "solicitudes");
      showToast(`✅ "${cursoMalo}" → "${cursoBueno}" en ${profesAfectados.length} profesor(es).`);
      return true;
    } catch (e) {
      console.error("Error fusionando cursos:", e);
      showToast("❌ Error al fusionar cursos.");
      return false;
    }
  };

  // Unifica múltiples variaciones de cursos en una sola operación
  const autoUnificarCursosGlobal = async (reemplazosMap, mensajeConfirm) => {
    const entries = Object.entries(reemplazosMap || {}).filter(([malo, bueno]) => malo && bueno && malo !== bueno);
    if (entries.length === 0) {
      showToast("✅ No hay cursos duplicados o mal formateados por unificar.");
      return false;
    }

    const profesAfectados = profesores.filter(p => {
      const orig = p.cursos || [];
      const mapped = [...new Set(orig.map(c => reemplazosMap[c] || c))];
      return orig.length !== mapped.length || orig.some((c, i) => c !== mapped[i]);
    });

    if (profesAfectados.length === 0) {
      showToast("✅ Todos los profesores ya tienen sus cursos limpios.");
      return false;
    }

    if (mensajeConfirm && !window.confirm(mensajeConfirm)) return false;

    try {
      const profUpdates = profesAfectados.map(p => ({
        id: p.id,
        cursos: [...new Set((p.cursos || []).map(c => reemplazosMap[c] || c))],
      }));
      const solAfectadas = (solicitudes || []).filter(s => reemplazosMap[s.curso] && reemplazosMap[s.curso] !== s.curso);
      const solUpdates = solAfectadas.map(s => ({ id: s.id, curso: reemplazosMap[s.curso] }));

      await updateProfesoresCursosBatch(profUpdates);
      if (solUpdates.length > 0) await updateSolicitudesCursoBatch(solUpdates);

      const profMap = new Map(profUpdates.map(u => [u.id, u.cursos]));
      setProfesores(prev => prev.map(p => profMap.has(p.id) ? fromDbProfesor({ ...p, cursos: profMap.get(p.id) }, p._randomOrder) : p));
      if (solUpdates.length > 0) {
        setSolicitudes(prev => prev.map(s => reemplazosMap[s.curso] ? { ...s, curso: reemplazosMap[s.curso] } : s));
      }
      invalidateCache("profesores", "solicitudes");
      showToast(`🪄 ¡Magia completada! Cursos unificados en ${profesAfectados.length} profesor(es).`);
      return true;
    } catch (e) {
      console.error("Error en auto-unificación:", e);
      showToast("❌ Error al unificar cursos.");
      return false;
    }
  };

  const eliminarCursoGlobal = async (cursoBorrar) => {
    if (!cursoBorrar) return false;
    const profesAfectados = profesores.filter(p => (p.cursos || []).includes(cursoBorrar));
    if (profesAfectados.length === 0) return false;
    if (!window.confirm(`¿Eliminar el curso "${cursoBorrar}" de los ${profesAfectados.length} profesor(es) que lo tienen?`)) return false;
    try {
      const profUpdates = profesAfectados.map(p => ({
        id: p.id,
        cursos: (p.cursos || []).filter(c => c !== cursoBorrar),
      }));
      await updateProfesoresCursosBatch(profUpdates);
      const profMap = new Map(profUpdates.map(u => [u.id, u.cursos]));
      setProfesores(prev => prev.map(p => profMap.has(p.id) ? fromDbProfesor({ ...p, cursos: profMap.get(p.id) }, p._randomOrder) : p));
      invalidateCache("profesores");
      showToast(`🗑️ Curso "${cursoBorrar}" eliminado de ${profesAfectados.length} profesor(es).`);
      return true;
    } catch (e) {
      console.error("Error eliminando curso global:", e);
      showToast("❌ Error al eliminar el curso globalmente.");
      return false;
    }
  };

  const dividirCursoGlobal = async (cursoMalo, cursosNuevos) => {
    if (!cursoMalo || !cursosNuevos || cursosNuevos.length === 0) {
      showToast("⚠️ Debes seleccionar el curso a dividir y escribir los cursos correctos.");
      return false;
    }
    const profesAfectados = profesores.filter(p => (p.cursos || []).includes(cursoMalo));
    if (profesAfectados.length === 0) {
      showToast(`⚠️ No se encontró a ningún profesor con el curso "${cursoMalo}".`);
      return false;
    }
    if (!window.confirm(`¿Dividir "${cursoMalo}" en ${cursosNuevos.map(c => `"${c}"`).join(" + ")} en ${profesAfectados.length} profesor(es)?`)) return false;
    try {
      const profUpdates = profesAfectados.map(p => ({
        id: p.id,
        cursos: [...new Set([...(p.cursos || []).filter(c => c !== cursoMalo), ...cursosNuevos])],
      }));
      await updateProfesoresCursosBatch(profUpdates);
      const profMap = new Map(profUpdates.map(u => [u.id, u.cursos]));
      setProfesores(prev => prev.map(p => profMap.has(p.id) ? fromDbProfesor({ ...p, cursos: profMap.get(p.id) }, p._randomOrder) : p));
      invalidateCache("profesores");
      showToast(`✅ "${cursoMalo}" dividido en ${cursosNuevos.length} cursos en ${profesAfectados.length} profesor(es).`);
      return true;
    } catch (e) {
      console.error("Error dividiendo curso:", e);
      showToast("❌ Error al dividir curso.");
      return false;
    }
  };

  const eliminarResena = async (p, r) => {
    const resId = typeof r === "string" ? r : r?.id;
    const profId = typeof p === "string" ? p : (p?.id || r?.profId || "");
    if (!resId) return false;
    if (!window.confirm("¿Eliminar esta reseña permanentemente de la plataforma?")) return false;
    try {
      await deleteResenaAdmin(resId);
      const cachedList = profId ? resenas[profId] : null;
      if (profId && Array.isArray(cachedList)) {
        const remaining = cachedList.filter(x => x.id !== resId);
        const scoredRemaining = remaining.filter(isScoredReview);
        const newRating = calcRating(remaining);
        setResenas(prev => ({ ...prev, [profId]: remaining }));
        setProfesores(prev => prev.map(x => x.id === profId ? { ...x, rating: newRating, totalReseñas: scoredRemaining.length } : x));
      } else if (profId) {
        const updatedRow = await fetchProfesorById(profId).catch(() => null);
        if (updatedRow) {
          setProfesores(prev => prev.map(x => x.id === profId ? fromDbProfesor(updatedRow, x._randomOrder) : x));
        }
      }
      setTodasResenas(prev => prev.filter(x => x.id !== resId));
      invalidateCache("profesores", profId ? `resenas_${profId}` : null);
      showToast("🗑️ Reseña eliminada de la base de datos.");
      return true;
    } catch (e) {
      console.error("Error al eliminar reseña:", e);
      showToast(`❌ ${e?.message || "Error al eliminar la reseña."}`);
      return false;
    }
  };

  const verificarResenasBorradas = async (resIds) => {
    return await fetchExistingResenaIds(resIds);
  };

  const purgarResenasHuerfanas = async (items) => {
    const list = items || [];
    if (list.length === 0) return 0;
    let deletedCount = 0;
    const affectedProfIds = new Set();
    const deletedIds = new Set();
    for (const item of list) {
      if (!item?.id) continue;
      await deleteResenaAdmin(item.id);
      deletedIds.add(item.id);
      if (item.prof_id) affectedProfIds.add(item.prof_id);
      deletedCount += 1;
    }
    setTodasResenas(prev => prev.filter(x => !deletedIds.has(x.id)));
    for (const pid of affectedProfIds) {
      if (Array.isArray(resenas[pid])) {
        const remaining = resenas[pid].filter(x => !deletedIds.has(x.id));
        const scoredRemaining = remaining.filter(isScoredReview);
        const newRating = calcRating(remaining);
        setResenas(prev => ({ ...prev, [pid]: remaining }));
        setProfesores(prev => prev.map(x => x.id === pid ? { ...x, rating: newRating, totalReseñas: scoredRemaining.length } : x));
      } else {
        const updatedRow = await fetchProfesorById(pid).catch(() => null);
        if (updatedRow) {
          setProfesores(prev => prev.map(x => x.id === pid ? fromDbProfesor(updatedRow, x._randomOrder) : x));
        }
      }
      invalidateCache(`resenas_${pid}`);
    }
    invalidateCache("profesores");
    return deletedCount;
  };

  const fusionarProfesores = async (profEliminar, profDestino) => {
    if (!profEliminar || !profDestino) return false;
    if (!window.confirm(`¿Estás seguro de fusionar a "${profEliminar.nombre}" hacia "${profDestino.nombre}"?\n\nEsto moverá todas sus reseñas al profesor destino y ELIMINARÁ permanentemente al profesor duplicado.`)) return false;

    try {
      const updatedDestRow = await mergeProfesoresRpc(profEliminar.id, profDestino.id);
      setProfesores(prev => prev
        .filter(p => p.id !== profEliminar.id)
        .map(p => p.id === profDestino.id ? fromDbProfesor(updatedDestRow, p._randomOrder) : p)
      );
      setTodasResenas(prev => prev.map(r => r.profId === profEliminar.id
        ? { ...r, profId: profDestino.id, profNombre: profDestino.nombre, profFac: profDestino.facultad }
        : r
      ));
      invalidateCache("profesores", `resenas_${profEliminar.id}`, `resenas_${profDestino.id}`);
      showToast(`✅ Profesores fusionados correctamente.`);
      return true;
    } catch (error) {
      console.error("Error al fusionar profesores:", error);
      showToast("❌ Error al fusionar profesores.");
      return false;
    }
  };

  const crearNoticia = async (titulo, contenido, imagenUrl, link = "") => {
    try {
      const created = await insertNoticiaAdmin({ titulo, contenido, imagenUrl, link });
      setNoticias(prev => [created, ...prev]);
      invalidateCache("noticias");
      showToast("✅ Noticia publicada.");
    } catch (e) {
      console.error("Error al publicar noticia:", e);
      showToast("❌ Error al publicar noticia.");
    }
  };

  const crearNoticiaComunidad = async ({ titulo, contenido, imagenUrl, link = "" }) => {
    try {
      const created = await insertNoticiaPublic({ titulo, contenido, imagenUrl, link });
      setNoticias(prev => [created, ...prev]);
      invalidateCache("noticias");
      showToast("📢 ¡Publicación compartida con la comunidad!");
      return true;
    } catch (e) {
      console.error("Error al publicar en comunidad:", e);
      showToast("❌ No se pudo guardar tu publicación. Verifica los campos.");
      return false;
    }
  };

  const eliminarNoticia = async (id) => {
    if (!window.confirm("¿Seguro que deseas eliminar esta noticia?")) return;
    try {
      const target = noticias.find(n => n.id === id);
      await deleteNoticiaAdmin(id, target?.imagenUrl || "");
      setNoticias(prev => prev.filter(n => n.id !== id));
      invalidateCache("noticias");
      showToast("🗑️ Noticia eliminada.");
    } catch (e) {
      console.error("Error al eliminar noticia:", e);
      showToast("❌ Error al eliminar noticia.");
    }
  };

  const crearFeedback = async (formFeedback) => {
    try {
      const created = await insertFeedback(formFeedback);
      setFeedbacks(prev => [created, ...prev]);
      showToast("✅ ¡Gracias por tu sugerencia!");
    } catch (e) {
      console.error("Error al enviar feedback:", e);
      showToast("❌ Error al enviar. Verifica tu conexión.");
    }
  };

  const eliminarFeedback = async (id) => {
    try {
      await updateFeedbackAdmin(id, { estado: "archivado" });
      setFeedbacks(prev => prev.map(f => f.id === id ? { ...f, estado: "archivado" } : f));
      showToast("📦 Sugerencia archivada.");
    } catch (e) {
      console.error("Error al archivar feedback:", e);
      showToast("❌ Error.");
    }
  };

  const destruirFeedback = async (id) => {
    try {
      await deleteFeedbackAdmin(id);
      setFeedbacks(prev => prev.filter(f => f.id !== id));
      showToast("🗑️ Sugerencia eliminada permanentemente.");
    } catch (e) {
      console.error("Error al eliminar feedback:", e);
      showToast("❌ Error.");
    }
  };

  const responderFeedback = async (id, respuesta) => {
    try {
      const respondidoAt = new Date().toISOString();
      await updateFeedbackAdmin(id, { respuesta, esPublico: true, respondidoAt });
      setFeedbacks(prev => prev.map(f => f.id === id ? { ...f, respuesta, esPublico: true, respondidoAt } : f));
      invalidateCache("feedbacks_public");
      showToast("💬 Respuesta publicada en el inicio.");
    } catch (e) {
      console.error("Error al publicar respuesta de feedback:", e);
      showToast("❌ Error al publicar.");
    }
  };

  const crearSolicitud = async (curso, sede, contactoData, periodo = "") => {
    const existe = solicitudes.find(s => normalizeCourseKey(s.curso) === normalizeCourseKey(curso) && s.sede === sede);
    if (existe) {
      showToast("⚠️ Este curso ya tiene una solicitud activa.");
      return;
    }
    try {
      const cleanPeriodo = (periodo || "").trim();
      const contactos = [];
      if (contactoData.nombre || contactoData.correo) {
        contactos.push({ ...contactoData, ...(cleanPeriodo ? { periodo: cleanPeriodo } : {}), fecha: new Date().toISOString() });
      }
      const created = await insertSolicitud({ curso, sede, contactos, periodo: cleanPeriodo });
      setSolicitudes(prev => [created, ...prev]);
      const nuevos = { ...votadosSol, [created.id]: true };
      setVotadosSol(nuevos);
      invalidateCache("solicitudes");
      localStorage.setItem("rmp_votes_sol", JSON.stringify(nuevos));
      showToast(`✅ Solicitud para ${curso} creada con tu voto.`);
    } catch (e) {
      console.error("Error al crear solicitud:", e);
      showToast("❌ Error al crear solicitud.");
    }
  };

  const votarSolicitud = async (id, contactoData, periodo = "") => {
    if (votadosSol[id]) return;
    try {
      const cleanPeriodo = (periodo || "").trim();
      const contactoPayload = (contactoData.nombre || contactoData.correo)
        ? { ...contactoData, ...(cleanPeriodo ? { periodo: cleanPeriodo } : {}), fecha: new Date().toISOString() }
        : null;
      const updated = await voteSolicitudRpc(id, contactoPayload, cleanPeriodo);
      setSolicitudes(prev => prev.map(s => s.id === id ? updated : s));
      const nuevos = { ...votadosSol, [id]: true };
      setVotadosSol(nuevos);
      invalidateCache("solicitudes");
      localStorage.setItem("rmp_votes_sol", JSON.stringify(nuevos));
      showToast("🔥 ¡Voto registrado!");
    } catch (e) {
      console.error("Error al votar solicitud:", e);
      showToast("❌ Error al votar.");
    }
  };

  const actualizarEstadoReportes = async (reportIds, estado) => {
    await updateReportesEstadoAdmin(reportIds, estado);
    const idSet = new Set(reportIds);
    setReportesState(prev => ({
      ...prev,
      items: prev.items.map(r => idSet.has(r.id) ? { ...r, estado } : r),
    }));
  };

  const destruirReporte = async (id) => {
    await deleteReporteAdmin(id);
    setReportesState(prev => ({
      ...prev,
      items: prev.items.filter(r => r.id !== id),
    }));
  };

  const eliminarSolicitud = async (id) => {
    try {
      await deleteSolicitudAdmin(id);
      setSolicitudes(prev => prev.filter(s => s.id !== id));
      invalidateCache("solicitudes");
      showToast("✅ Solicitud resuelta.");
    } catch (e) {
      console.error("Error al resolver solicitud:", e);
      showToast("❌ Error al eliminar.");
    }
  };

  return (
    <div style={{ fontFamily: "var(--font-body)", minHeight: "100vh", background: "transparent", display: "flex", flexDirection: "column" }}>
      <Header page={currentPage} navigate={navigate} darkMode={darkMode} setDarkMode={setDarkMode} />
      
      <main style={{ flex: 1 }}>
        <ErrorBoundary key={location.pathname} onGoHome={() => nav("/")}>
        <Suspense fallback={<RouteLoadingFallback />}>
        <Routes>
          <Route path="/" element={
            <div className="page-transition">
              <Home 
                tituloInicio={tituloInicio}
                fraseInicio={fraseInicio}
                busqueda={busqueda} setBusqueda={setBusqueda}
                profesores={profesores}
                facFiltro={facFiltro} setFacFiltro={setFacFiltro}
                sedeFiltro={sedeFiltro} setSedeFiltro={setSedeFiltro}
                sortBy={sortBy} setSortBy={setSortBy}
                loading={loading}
                navigate={navigate}
                noticias={noticias}
                solicitudesCount={solicitudes.length}
                savedIds={savedIds}
              />
            </div>
          } />

          <Route path="/ranking" element={
            <div className="page-transition">
              <Ranking 
                profesores={profesores}
                rankTab={rankTab} setRankTab={setRankTab}
                rankCursoFiltro={rankCursoFiltro} setRankCursoFiltro={setRankCursoFiltro}
                rankFacFiltro={rankFacFiltro} setRankFacFiltro={setRankFacFiltro}
                rankSedeFiltro={rankSedeFiltro} setRankSedeFiltro={setRankSedeFiltro}
              />
            </div>
          } />

          <Route path="/agregar" element={
            <div className="page-transition">
              <Agregar 
                profesores={profesores}
                addMode={addMode} setAddMode={setAddMode}
                addProf={addProf} setAddProf={setAddProf}
                addProfSel={addProfSel} setAddProfSel={setAddProfSel}
                addCurso={addCurso} setAddCurso={setAddCurso}
                addCursosPend={addCursosPend} setAddCursosPend={setAddCursosPend}
                addCursoSede={addCursoSede} setAddCursoSede={setAddCursoSede}
                addCursoFac={addCursoFac} setAddCursoFac={setAddCursoFac}
                submitAddProf={submitAddProf}
                submitAgregarCurso={() => submitAgregarCurso(addCursoSede, addCursoFac)}
                carreras={carreras}
              />
            </div>
          } />

          <Route path="/feedback" element={
            <div className="page-transition">
              <Feedback 
                navigate={navigate}
                crearFeedback={crearFeedback}
                feedbacks={feedbacks}
              />
            </div>
          } />

          <Route path="/solicitudes" element={
            <div className="page-transition">
              <Solicitudes
                profesores={profesores}
                solicitudes={solicitudes}
                votadosSol={votadosSol}
                votarSolicitud={votarSolicitud}
                crearSolicitud={crearSolicitud}
                navigate={navigate}
              />
            </div>
          } />

          <Route path="/noticias" element={
            <div className="page-transition">
              <Noticias
                noticias={noticias}
                navigate={navigate}
                crearNoticiaComunidad={crearNoticiaComunidad}
                showToast={showToast}
              />
            </div>
          } />

          <Route path="/acerca" element={
            <div className="page-transition">
              <Acerca navigate={navigate} profesores={profesores} />
            </div>
          } />

          <Route path="/acerca.html" element={<Navigate to="/acerca" replace />} />
          <Route path="/ranking.html" element={<Navigate to="/ranking" replace />} />
          <Route path="/solicitudes.html" element={<Navigate to="/solicitudes" replace />} />
          <Route path="/feedback.html" element={<Navigate to="/feedback" replace />} />
          <Route path="/noticias.html" element={<Navigate to="/noticias" replace />} />
          <Route path="/publicaciones" element={<Navigate to="/noticias" replace />} />
          <Route path="/agregar.html" element={<Navigate to="/agregar" replace />} />

          <Route path="/profesor/:profId" element={
            <PerfilRoute 
              profesores={profesores}
              setProfesores={setProfesores}
              loading={loading}
              resenas={resenas} setResenas={setResenas}
              carreras={carreras}
              showToast={showToast}
              reportes={reportes}
              reportadosLocal={reportadosLocal} setReportadosLocal={setReportadosLocal}
              votados={votados} setVotados={setVotados}
              velasEncendidas={velasEncendidas}
              encenderVela={encenderVela}
              formRef={formRef} recomendarFacultad={recomendarFacultad}
              savedIds={savedIds}
              toggleSaveProf={toggleSaveProf}
              setRankCursoFiltro={setRankCursoFiltro}
              setRankFacFiltro={setRankFacFiltro}
              setRankSedeFiltro={setRankSedeFiltro}
              navigate={navigate}
            />
          } />

          <Route path="/admin" element={
              <div className="page-transition">
              <Admin 
                adminUser={adminUser}
                adminEmail={adminEmail} setAdminEmail={setAdminEmail}
                adminPass={adminPass} setAdminPass={setAdminPass}
                adminLoading={adminLoading} setAdminLoading={setAdminLoading}
                profesores={profesores}
                todasResenas={todasResenas}
                cargarTodasLasResenas={cargarTodasLasResenas}
                reportes={reportes}
                noticias={noticias}
                feedbacks={feedbacks}
                solicitudes={solicitudes}
                navigate={navigate}
                showToast={showToast}
                eliminarResena={eliminarResena}
                eliminarProfesor={eliminarProfesor}
                eliminarCurso={eliminarCurso}
                adminAgregarCurso={adminAgregarCurso}
                fusionarCursosGlobal={fusionarCursosGlobal}
                autoUnificarCursosGlobal={autoUnificarCursosGlobal}
                eliminarCursoGlobal={eliminarCursoGlobal}
                fusionarProfesores={fusionarProfesores}
                dividirCursoGlobal={dividirCursoGlobal}
                crearNoticia={crearNoticia} eliminarNoticia={eliminarNoticia}
                eliminarFeedback={eliminarFeedback} destruirFeedback={destruirFeedback} responderFeedback={responderFeedback}
                editarProfesor={editarProfesor}
                editCursoProf={editCursoProf} setEditCursoProf={setEditCursoProf}
                editCursoVal={editCursoVal} setEditCursoVal={setEditCursoVal}
                aplicarSugerenciaFacultad={aplicarSugerenciaFacultad}
                rechazarSugerenciaFacultad={rechazarSugerenciaFacultad}
                limpiarTodasSugerencias={limpiarTodasSugerencias}
                actualizarEstadoReportes={actualizarEstadoReportes}
                destruirReporte={destruirReporte}
                verificarResenasBorradas={verificarResenasBorradas}
                purgarResenasHuerfanas={purgarResenasHuerfanas}
                eliminarSolicitud={eliminarSolicitud}
              />
            </div>
          } />

          {/* Fallback: redirect to home */}
          <Route path="*" element={
            <div className="page-transition" style={{ maxWidth: 600, margin: "80px auto", padding: "0 16px", textAlign: "center" }}>
              <div className="card" style={{ padding: 48 }}>
                <div style={{ fontSize: 56, marginBottom: 16 }}>🤔</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: "var(--text-dark)", marginBottom: 8 }}>Página no encontrada</div>
                <button className="btn btn-blue" onClick={() => nav("/")}>← Volver al inicio</button>
              </div>
            </div>
          } />
        </Routes>
        </Suspense>
        </ErrorBoundary>
      </main>

      <ScrollToTop />

      <Footer onNavigate={navigate} />

      {toast && <Toast msg={toast} onDone={() => setToast(null)} />}
    </div>
  );
}
