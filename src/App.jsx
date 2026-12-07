import { useState, useEffect, useRef, useCallback, useMemo, Suspense } from "react";
import { Routes, Route, useNavigate, useParams, useLocation } from "react-router-dom";
import { collection, addDoc, doc, updateDoc, deleteDoc, getDocs, onSnapshot, query, orderBy, serverTimestamp, increment, writeBatch, deleteField, where } from "firebase/firestore";
import { onAuthStateChanged, signInAnonymously } from "firebase/auth";
import { db, auth, COL_RESENAS } from "./services/firebase.js";
import { FORM_EMPTY, ADD_EMPTY, FRASES_INICIO, TITULOS_INICIO, CRIT } from "./constants.js";
import { calcRating, isScoredReview, similarity, capitalizeName, normalizeText, normalizeCourseKey, resolveCanonicalCourse, validateCourseInput } from "./utils/helpers.js";
import {
  CACHE_TTL_MS,
  fetchCollectionCached,
  fetchDocCached,
  invalidateCache,
} from "./utils/firestoreCache.js";

import "./index.css";
import { Header } from "./components/Header.jsx";
import { Footer } from "./components/Footer.jsx";
import { Toast } from "./components/UI/Toast.jsx";
import { ScrollToTop } from "./components/UI/ScrollToTop.jsx";
import { ErrorBoundary } from "./components/UI/ErrorBoundary.jsx";
import { lazyWithRetry } from "./utils/lazyWithRetry.js";
import { Home } from "./pages/Home.jsx";
import { Ranking } from "./pages/Ranking.jsx";
import { Agregar } from "./pages/Agregar.jsx";
import { Perfil } from "./pages/Perfil.jsx";
import { Feedback } from "./pages/Feedback.jsx";
import { Solicitudes } from "./pages/Solicitudes.jsx";
const Admin = lazyWithRetry(() => import("./pages/Admin.jsx"));

function mapProfesorDoc(id, data, existingRandomOrder) {
  const facultades = Array.isArray(data.facultad)
    ? data.facultad
    : Array.isArray(data.facultades)
      ? data.facultades
      : [data.facultad].filter(Boolean);
  let parsedSedes = [];
  if (data.sedes && Array.isArray(data.sedes)) {
    parsedSedes = data.sedes;
  } else if (data.sede) {
    parsedSedes = [data.sede];
  }
  const cursos = Array.isArray(data.cursos) ? data.cursos : [];

  return {
    id,
    _randomOrder: existingRandomOrder ?? Math.random(),
    ...data,
    cursos,
    facultad: facultades[0] || "",
    facultades,
    sede: parsedSedes[0] || "",
    sedes: parsedSedes,
    _searchText: normalizeText(`${data.nombre || ""} | ${cursos.join(" | ")}`),
  };
}

// Wrapper that resolves profesor from URL param and resets form state cleanly on profId change
function PerfilRoute(props) {
  const { profId } = useParams();
  return <PerfilRouteContent key={profId} profId={profId} {...props} />;
}

function PerfilRouteContent({ profId, profesores, setProfesores, loading, resenas, setResenas, carreras, showToast, reportes, reportadosLocal, setReportadosLocal, votados, setVotados, velasEncendidas, encenderVela, formRef, recomendarFacultad, savedIds, toggleSaveProf, setRankCursoFiltro }) {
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

  // Fetch reviews for this professor using 5-min Firestore cache (stale-while-revalidate)
  useEffect(() => {
    if (!profId) return;
    let cancelled = false;
    const q = query(collection(db, "profesores", profId, COL_RESENAS), orderBy("createdAt", "desc"));
    const applySnap = (snap) => {
      if (!cancelled) {
        setResenas(prev => ({ ...prev, [profId]: snap.docs.map(d => ({ id: d.id, ...d.data() })) }));
      }
    };
    fetchCollectionCached(`resenas_${profId}`, q, CACHE_TTL_MS, { onRevalidate: applySnap })
      .then(applySnap)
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
        const r = {
          tipo: "homenaje",
          texto: form.texto.trim(),
          facultadAlumno: form.facultadAlumno || "",
          carrera: form.carrera || "",
          ciclo: form.ciclo || "",
          semestre: form.semestre || "",
          ...(effectiveCurso ? { curso: effectiveCurso } : {}),
          util: 0, noUtil: 0, createdAt: serverTimestamp()
        };
        const docRef = await addDoc(collection(db, "profesores", profId, COL_RESENAS), r);
        const localResena = { id: docRef.id, ...r, createdAt: new Date() };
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
      const r = {
        texto: form.texto,
        criterios: { claridad: form.claridad, puntualidad: form.puntualidad, trato: form.trato, examenes: form.examenes },
        facultadAlumno: form.facultadAlumno || "",
        carrera: form.carrera || "",
        ciclo: form.ciclo || "",
        semestre: form.semestre || "",
        ...(effectiveCurso ? { curso: effectiveCurso } : {}),
        util: 0, noUtil: 0, createdAt: serverTimestamp()
      };
      const docRef = await addDoc(collection(db, "profesores", profId, COL_RESENAS), r);
      const localResena = { id: docRef.id, ...r, createdAt: new Date() };
      const updatedR = [localResena, ...allR];
      const newRating = calcRating(updatedR);
      const scoredCount = updatedR.filter(isScoredReview).length;
      await updateDoc(doc(db, "profesores", profId), { rating: newRating, totalReseñas: scoredCount });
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
      await updateDoc(doc(db, "profesores", pId, COL_RESENAS, resId), { [tipo]: increment(1) });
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
      await addDoc(collection(db, "reportes"), { profId: pId, resId, texto, profNombre, fecha: serverTimestamp(), estado: "pendiente" });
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
        navigate={(p, prof) => {
          if (p === "home") nav("/");
          else if (p === "perfil" && prof) nav(`/profesor/${prof.id}`);
          else nav(`/${p}`);
        }}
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
  const [addCursoSede, setAddCursoSede] = useState([]);
  const [addCursoFac, setAddCursoFac] = useState([]);
  const [toast, setToast] = useState(null);
  const showToast = useCallback(msg => setToast(msg), []);
  const [rankTab, setRankTab] = useState(() => sessionStorage.getItem("rankTab") || "top");
  const [rankCursoFiltro, setRankCursoFiltro] = useState(() => sessionStorage.getItem("rankCurso") || "");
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
      await updateDoc(doc(db, "profesores", profId), { velas: increment(1) });
      setProfesores(prev => prev.map(p => p.id === profId ? { ...p, velas: (Number(p.velas) || 0) + 1 } : p));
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
    if (adminUser) {
      const unsub = onSnapshot(collection(db, "profesores"), snap => {
        setProfesores(snap.docs.map(d => mapProfesorDoc(d.id, d.data())));
        setLoading(false);
      });
      return () => unsub();
    }

    let cancelled = false;
    const applyProfesoresSnap = (snap) => {
      if (!cancelled) {
        setProfesores(snap.docs.map(d => mapProfesorDoc(d.id, d.data())));
        setLoading(false);
      }
    };
    fetchCollectionCached("profesores", collection(db, "profesores"), CACHE_TTL_MS, { onRevalidate: applyProfesoresSnap })
      .then(applyProfesoresSnap)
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
    const applyCarrerasSnap = (snap) => {
      if (!cancelled && snap.exists()) {
        carrerasLoadedRef.current = true;
        setCarreras(snap.data());
      }
    };
    fetchDocCached("carreras", doc(db, "config", "carreras"), CACHE_TTL_MS, { onRevalidate: applyCarrerasSnap })
      .then(applyCarrerasSnap)
      .catch(e => {
        console.error("Error al cargar carreras:", e);
      });
    return () => { cancelled = true; };
  }, [needsCarreras]);

  const cargarTodasLasResenas = async () => {
    if (!adminUser || profesores.length === 0) return false;
    showToast("Cargando todas las reseñas...", 2500);
    try {
      const allResenas = [];
      const resenasMap = {};
      
      // Carga en paralelo (Promise.all) para máxima velocidad sin bloquear la red
      const snaps = await Promise.all(
        profesores.map(p => getDocs(query(collection(db, "profesores", p.id, COL_RESENAS))))
      );
      
      snaps.forEach((snap, idx) => {
        const p = profesores[idx];
        const rs = snap.docs.map(d => ({ id: d.id, profId: p.id, profNombre: p.nombre, profFac: p.facultad, ...d.data() }));
        allResenas.push(...rs);
        resenasMap[p.id] = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      });
      
      allResenas.sort((a, b) => {
        const ta = a.createdAt?.toDate?.()?.getTime() || 0;
        const tb = b.createdAt?.toDate?.()?.getTime() || 0;
        return tb - ta;
      });
      
      setTodasResenas(allResenas);
      setResenas(prev => ({ ...prev, ...resenasMap }));
      showToast("✅ Reseñas cargadas correctamente.");
      return true;
    } catch (e) {
      console.error("Error al cargar reseñas:", e);
      showToast("❌ Error al cargar reseñas.");
      return false;
    }
  };

  useEffect(() => {
    if (!adminUser) return;
    const uid = adminUser.uid;
    const unsub = onSnapshot(collection(db, "reportes"), snap => {
      setReportesState({ uid, items: snap.docs.map(d => ({ id: d.id, ...d.data() })) });
    });
    return () => unsub();
  }, [adminUser]);

  const reportes = useMemo(
    () => (adminUser && reportesState.uid === adminUser.uid ? reportesState.items : []),
    [adminUser, reportesState]
  );

  useEffect(() => {
    const q = query(collection(db, "noticias"), orderBy("createdAt", "desc"));
    if (adminUser) {
      const unsub = onSnapshot(q, snap => {
        setNoticias(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      });
      return () => unsub();
    }

    if (location.pathname !== "/") return;
    let cancelled = false;
    const applyNoticiasSnap = (snap) => {
      if (!cancelled) setNoticias(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    };
    fetchCollectionCached("noticias", q, CACHE_TTL_MS, { onRevalidate: applyNoticiasSnap })
      .then(applyNoticiasSnap)
      .catch(e => {
        console.error("Error al cargar noticias:", e);
      });
    return () => { cancelled = true; };
  }, [adminUser, location.pathname]);

  const needsFullSolicitudes = Boolean(adminUser) || location.pathname.startsWith("/solicitudes");

  useEffect(() => {
    if (needsFullSolicitudes) {
      const unsub = onSnapshot(collection(db, "solicitudes"), snap => {
        setSolicitudes(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      });
      return () => unsub();
    }

    if (location.pathname !== "/") return;
    let cancelled = false;
    const applySolicitudesSnap = (snap) => {
      if (!cancelled) setSolicitudes(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    };
    fetchCollectionCached("solicitudes", collection(db, "solicitudes"), CACHE_TTL_MS, { onRevalidate: applySolicitudesSnap })
      .then(applySolicitudesSnap)
      .catch(e => {
        console.warn("No se pudieron cargar solicitudes:", e);
      });
    return () => { cancelled = true; };
  }, [needsFullSolicitudes, location.pathname]);

  useEffect(() => {
    if (adminUser) {
      // Admin ve todo en tiempo real
      const q = query(collection(db, "feedbacks"), orderBy("createdAt", "desc"));
      const unsub = onSnapshot(q, snap => {
        setFeedbacks(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      });
      return () => unsub();
    }

    if (!location.pathname.startsWith("/feedback")) return;
    let cancelled = false;
    const q = query(collection(db, "feedbacks"), where("esPublico", "==", true));
    const applyFeedbacksSnap = (snap) => {
      if (!cancelled) setFeedbacks(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    };
    fetchCollectionCached("feedbacks_public", q, CACHE_TTL_MS, { onRevalidate: applyFeedbacksSnap })
      .then(applyFeedbacksSnap)
      .catch(e => {
        console.error("Error al cargar feedbacks:", e);
      });
    return () => { cancelled = true; };
  }, [adminUser, location.pathname]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, user => {
      if (user) {
        if (!user.isAnonymous) setAdminUser(user);
        else setAdminUser(null);
      } else {
        setAdminUser(null);
        signInAnonymously(auth).catch(e => console.error("Error en auth anónimo", e));
      }
    });
    return () => unsub();
  }, []);

  // Scroll to top immediately on route changes
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [location.pathname]);

  // Persist ranking filters
  useEffect(() => {
    sessionStorage.setItem("rankTab", rankTab);
    sessionStorage.setItem("rankCurso", rankCursoFiltro);
  }, [rankTab, rankCursoFiltro]);

  // Universal navigate function that maps old page names to routes
  const navigate = useCallback((p, prof = null) => {
    setAddProf(ADD_EMPTY); setAddMode("nuevo"); setAddProfSel(null); setAddCurso(""); setAddCursoSede([]); setAddCursoFac([]);
    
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

      const nuevoProfData = {
        nombre: capitalizeName(addProf.nombre.trim()),
        facultad: addProf.facultades ? addProf.facultades : [addProf.facultad],
        cursos: [canonicalCurso],
        sede: addProf.sedes ? addProf.sedes[0] : addProf.sede,
        sedes: addProf.sedes ? addProf.sedes : [addProf.sede].filter(Boolean),
        bio: addProf.bio.trim() || "Profesor de la Universidad Científica del Sur.",
        rating: initialRating,
        totalReseñas: hasReview ? 1 : 0,
        createdAt: serverTimestamp()
      };
      const profRef = await addDoc(collection(db, "profesores"), nuevoProfData);

      if (hasReview) {
        await addDoc(collection(db, "profesores", profRef.id, COL_RESENAS), {
          texto: addProf.texto,
          criterios: { claridad: addProf.claridad, puntualidad: addProf.puntualidad, trato: addProf.trato, examenes: addProf.examenes },
          facultadAlumno: addProf.facultadAlumno || "",
          carrera: addProf.carrera || "",
          ciclo: addProf.ciclo || "",
          semestre: addProf.semestre || "",
          ...(canonicalCurso ? { curso: canonicalCurso } : {}),
          util: 0, noUtil: 0, createdAt: serverTimestamp()
        });
      }

      setProfesores(prev => [mapProfesorDoc(profRef.id, { ...nuevoProfData, createdAt: new Date() }), ...prev]);
      invalidateCache("profesores", `resenas_${profRef.id}`);
      showToast(hasReview ? "✅ ¡Profesor agregado con tu primera reseña!" : "✅ ¡Profesor registrado exitosamente!");
      setTimeout(() => nav("/"), 1200);
    } catch (e) { 
      if (e.message.includes("permission-denied")) {
        showToast("❌ No tienes permiso. (Falta activar Auth Anónima en Firebase)");
      } else {
        showToast("❌ Error al agregar. Verifica tu conexión."); 
      }
    }
  };

  const submitAgregarCurso = async (nuevaSede, nuevaFac) => {
    if (!addProfSel) return;
    const courseCheck = validateCourseInput(addCurso);
    if (!courseCheck.valid) { showToast(courseCheck.error); return; }

    const allGlobal = [...new Set(profesores.flatMap(p => p.cursos || []))];
    const newCurso = resolveCanonicalCourse(addCurso, allGlobal);
    const newCursoKey = normalizeCourseKey(newCurso);

    if ((addProfSel.cursos || []).some(c => normalizeCourseKey(c) === newCursoKey)) {
      showToast("⚠️ Ese curso ya está registrado en este profesor.");
      return;
    }
    try {
      const updates = { cursos: [...(addProfSel.cursos || []), newCurso] };
      if (nuevaSede && nuevaSede.length > 0) {
        const combinedSedes = [...new Set([...(addProfSel.sedes || []), ...nuevaSede])];
        updates.sedes = combinedSedes;
        updates.sede = combinedSedes[0];
      }
      if (nuevaFac && nuevaFac.length > 0) {
        const combinedFacs = [...new Set([...(addProfSel.facultades || [addProfSel.facultad]), ...nuevaFac])];
        updates.facultades = combinedFacs;
        updates.facultad = combinedFacs[0];
      }
      
      await updateDoc(doc(db, "profesores", addProfSel.id), updates);
      setProfesores(prev => prev.map(p => p.id === addProfSel.id ? mapProfesorDoc(p.id, { ...p, ...updates }, p._randomOrder) : p));
      invalidateCache("profesores");
      showToast(`✅ Curso "${newCurso}" agregado a ${addProfSel.nombre}`);
      setTimeout(() => nav("/"), 1200);
    } catch (e) {
      console.error("Error al agregar el curso:", e);
      showToast("❌ Error al agregar el curso.");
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
      await updateDoc(doc(db, "profesores", id), updates);
      setProfesores(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p));
      invalidateCache("profesores");
      showToast("✅ Profesor actualizado.");
    } catch (e) {
      console.error("Error al editar el profesor:", e);
      showToast("❌ Error al editar el profesor.");
    }
  };

  const recomendarFacultad = async (id, facultad) => {
    try {
      await updateDoc(doc(db, "profesores", id), {
        [`recomendacionesFacultad.${facultad}`]: increment(1)
      });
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
      await updateDoc(doc(db, "profesores", prof.id), {
        facultades: combinedFacs,
        facultad: combinedFacs[0],
        [`recomendacionesFacultad.${facultad}`]: deleteField()
      });
      invalidateCache("profesores");
      showToast(`✅ Facultad ${facultad} agregada a ${prof.nombre}.`);
    } catch (e) {
      console.error("Error al aplicar sugerencia de facultad:", e);
      showToast("❌ Error al aplicar sugerencia.");
    }
  };

  const rechazarSugerenciaFacultad = async (profId, facultad) => {
    try {
      await updateDoc(doc(db, "profesores", profId), {
        [`recomendacionesFacultad.${facultad}`]: deleteField()
      });
      invalidateCache("profesores");
      showToast("✅ Sugerencia rechazada.");
    } catch (e) {
      console.error("Error al rechazar sugerencia de facultad:", e);
      showToast("❌ Error al rechazar sugerencia.");
    }
  };

  const limpiarTodasSugerencias = async (profId) => {
    try {
      await updateDoc(doc(db, "profesores", profId), {
        recomendacionesFacultad: deleteField()
      });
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
      await updateDoc(doc(db, "profesores", prof.id), { cursos: (prof.cursos || []).filter(c => c !== curso) });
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
      await updateDoc(doc(db, "profesores", prof.id), { cursos: [...(prof.cursos || []), newCurso] });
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
      const rSnap = await getDocs(collection(db, "profesores", p.id, COL_RESENAS));
      for (const r of rSnap.docs) await deleteDoc(doc(db, "profesores", p.id, COL_RESENAS, r.id));
      await deleteDoc(doc(db, "profesores", p.id));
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
      const batch = writeBatch(db);
      for (const p of profesAfectados) {
        const nuevosCursos = [...new Set((p.cursos || []).map(c => c === cursoMalo ? cursoBueno : c))];
        batch.update(doc(db, "profesores", p.id), { cursos: nuevosCursos });
      }
      // También actualizar solicitudes activas que tengan ese nombre de curso
      const solAfectadas = (solicitudes || []).filter(s => s.curso === cursoMalo);
      for (const s of solAfectadas) {
        batch.update(doc(db, "solicitudes", s.id), { curso: cursoBueno });
      }
      await batch.commit();
      invalidateCache("profesores", "solicitudes");
      showToast(`✅ "${cursoMalo}" → "${cursoBueno}" en ${profesAfectados.length} profesor(es).`);
      return true;
    } catch (e) {
      console.error("Error fusionando cursos:", e);
      showToast("❌ Error al fusionar cursos.");
      return false;
    }
  };

  // Unifica múltiples variaciones de cursos en una sola operación Batch (1-Click Magic)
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
      const batch = writeBatch(db);
      for (const p of profesAfectados) {
        const nuevosCursos = [...new Set((p.cursos || []).map(c => reemplazosMap[c] || c))];
        batch.update(doc(db, "profesores", p.id), { cursos: nuevosCursos });
      }
      const solAfectadas = (solicitudes || []).filter(s => reemplazosMap[s.curso] && reemplazosMap[s.curso] !== s.curso);
      for (const s of solAfectadas) {
        batch.update(doc(db, "solicitudes", s.id), { curso: reemplazosMap[s.curso] });
      }
      await batch.commit();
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
      const batch = writeBatch(db);
      for (const p of profesAfectados) {
        batch.update(doc(db, "profesores", p.id), { cursos: (p.cursos || []).filter(c => c !== cursoBorrar) });
      }
      await batch.commit();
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
      const batch = writeBatch(db);
      for (const p of profesAfectados) {
        const nuevosCursos = [...new Set([...(p.cursos || []).filter(c => c !== cursoMalo), ...cursosNuevos])];
        batch.update(doc(db, "profesores", p.id), { cursos: nuevosCursos });
      }
      await batch.commit();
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
    if (!window.confirm("¿Eliminar esta reseña?")) return;
    try {
      const profObj = typeof p === "string" ? profesores.find(x => x.id === p) : p;
      if (!profObj) return;
      await deleteDoc(doc(db, "profesores", profObj.id, COL_RESENAS, r.id));
      const remaining = (resenas[profObj.id] || []).filter(x => x.id !== r.id);
      const scoredRemaining = remaining.filter(isScoredReview);
      const newRating = calcRating(remaining);
      await updateDoc(doc(db, "profesores", profObj.id), { rating: newRating, totalReseñas: scoredRemaining.length });
      setResenas(prev => ({ ...prev, [profObj.id]: remaining }));
      setTodasResenas(prev => prev.filter(x => x.id !== r.id));
      setProfesores(prev => prev.map(x => x.id === profObj.id ? { ...x, rating: newRating, totalReseñas: scoredRemaining.length } : x));
      invalidateCache("profesores", `resenas_${profObj.id}`);
      showToast("🗑️ Reseña eliminada.");
    } catch (e) {
      console.error("Error al eliminar reseña:", e);
      showToast("❌ Error al eliminar.");
    }
  };

  const fusionarProfesores = async (profEliminar, profDestino) => {
    if (!profEliminar || !profDestino) return false;
    if (!window.confirm(`¿Estás seguro de fusionar a "${profEliminar.nombre}" hacia "${profDestino.nombre}"?\n\nEsto moverá todas sus reseñas al profesor destino y ELIMINARÁ permanentemente al profesor duplicado.`)) return false;
    
    try {
      const batch = writeBatch(db);
      
      // 1. Mover todas las reseñas de profEliminar a profDestino
      const resenasQuery = query(collection(db, "profesores", profEliminar.id, COL_RESENAS));
      const resenasSnapshot = await getDocs(resenasQuery);
      
      resenasSnapshot.forEach(docSnap => {
        const oldRef = docSnap.ref;
        const newRef = doc(db, "profesores", profDestino.id, COL_RESENAS, docSnap.id);
        const data = docSnap.data();
        
        batch.set(newRef, {
          ...data,
          profNombre: profDestino.nombre,
          profFac: profDestino.facultad
        });
        batch.delete(oldRef);
      });
      
      // 2. Combinar cursos, facultades y sedes sin duplicados
      const mergedCursos = [...new Set([...(profDestino.cursos || []), ...(profEliminar.cursos || [])])].sort();
      const mergedFacultades = [...new Set([...(profDestino.facultades || [profDestino.facultad]), ...(profEliminar.facultades || [profEliminar.facultad])])];
      const mergedSedes = [...new Set([...(profDestino.sedes || (profDestino.sede ? [profDestino.sede] : [])), ...(profEliminar.sedes || (profEliminar.sede ? [profEliminar.sede] : []))])];
      
      // 3. Actualizar profesor destino
      batch.update(doc(db, "profesores", profDestino.id), {
        cursos: mergedCursos,
        facultades: mergedFacultades,
        sedes: mergedSedes
      });
      
      // 4. Eliminar al profesor duplicado (profEliminar)
      batch.delete(doc(db, "profesores", profEliminar.id));
      
      await batch.commit();
      
      // 5. Recalcular el rating del profesor destino con sus nuevas reseñas consolidadas
      const destQuery = query(collection(db, "profesores", profDestino.id, COL_RESENAS));
      const destSnap = await getDocs(destQuery);
      const mergedReviews = destSnap.docs.map(d => d.data());
      const newRating = calcRating(mergedReviews);
      await updateDoc(doc(db, "profesores", profDestino.id), { rating: newRating, totalReseñas: mergedReviews.length });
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
      await addDoc(collection(db, "noticias"), { titulo, contenido, imagenUrl: imagenUrl || "", link: link || "", createdAt: serverTimestamp() });
      invalidateCache("noticias");
      showToast("✅ Noticia publicada.");
    } catch (e) {
      console.error("Error al publicar noticia:", e);
      showToast("❌ Error al publicar noticia.");
    }
  };

  const eliminarNoticia = async (id) => {
    if (!window.confirm("¿Seguro que deseas eliminar esta noticia?")) return;
    try {
      await deleteDoc(doc(db, "noticias", id));
      invalidateCache("noticias");
      showToast("🗑️ Noticia eliminada.");
    } catch (e) {
      console.error("Error al eliminar noticia:", e);
      showToast("❌ Error al eliminar noticia.");
    }
  };

  const crearFeedback = async (formFeedback) => {
    try {
      await addDoc(collection(db, "feedbacks"), { ...formFeedback, createdAt: serverTimestamp() });
      showToast("✅ ¡Gracias por tu sugerencia!");
    } catch (e) {
      console.error("Error al enviar feedback:", e);
      showToast("❌ Error al enviar. Verifica tu conexión.");
    }
  };

  const eliminarFeedback = async (id) => {
    try {
      await updateDoc(doc(db, "feedbacks", id), { estado: "archivado" });
      showToast("📦 Sugerencia archivada.");
    } catch (e) {
      console.error("Error al archivar feedback:", e);
      showToast("❌ Error.");
    }
  };

  const destruirFeedback = async (id) => {
    try {
      await deleteDoc(doc(db, "feedbacks", id));
      showToast("🗑️ Sugerencia eliminada permanentemente.");
    } catch (e) {
      console.error("Error al eliminar feedback:", e);
      showToast("❌ Error.");
    }
  };

  const responderFeedback = async (id, respuesta) => {
    try {
      await updateDoc(doc(db, "feedbacks", id), { respuesta, esPublico: true, respondidoAt: serverTimestamp() });
      invalidateCache("feedbacks_public");
      showToast("💬 Respuesta publicada en el inicio.");
    } catch (e) {
      console.error("Error al publicar respuesta de feedback:", e);
      showToast("❌ Error al publicar.");
    }
  };

  const crearSolicitud = async (curso, sede, contactoData) => {
    const existe = solicitudes.find(s => normalizeCourseKey(s.curso) === normalizeCourseKey(curso) && s.sede === sede);
    if (existe) {
      showToast("⚠️ Este curso ya tiene una solicitud activa.");
      return;
    }
    try {
      const contactos = [];
      if (contactoData.nombre || contactoData.correo) {
        contactos.push({ ...contactoData, fecha: new Date().toISOString() });
      }
      const ref = await addDoc(collection(db, "solicitudes"), {
        curso,
        sede,
        votos: 1,
        contactos,
        createdAt: serverTimestamp(),
        ultimoVoto: serverTimestamp()
      });
      const nuevos = { ...votadosSol, [ref.id]: true };
      setVotadosSol(nuevos);
      invalidateCache("solicitudes");
      localStorage.setItem("rmp_votes_sol", JSON.stringify(nuevos));
      showToast(`✅ Solicitud para ${curso} creada con tu voto.`);
    } catch (e) {
      console.error("Error al crear solicitud:", e);
      showToast("❌ Error al crear solicitud.");
    }
  };

  const votarSolicitud = async (id, contactoData) => {
    if (votadosSol[id]) return;
    try {
      const sol = solicitudes.find(s => s.id === id);
      const updates = { 
        votos: increment(1),
        ultimoVoto: serverTimestamp() 
      };
      
      if (contactoData.nombre || contactoData.correo) {
        const nuevosContactos = [...(sol.contactos || []), { ...contactoData, fecha: new Date().toISOString() }];
        updates.contactos = nuevosContactos;
      }
      
      await updateDoc(doc(db, "solicitudes", id), updates);
      
      const nuevos = { ...votadosSol, [id]: true };
      setVotadosSol(nuevos);
      localStorage.setItem("rmp_votes_sol", JSON.stringify(nuevos));
      showToast("🔥 ¡Voto registrado!");
    } catch (e) {
      console.error("Error al votar solicitud:", e);
      showToast("❌ Error al votar.");
    }
  };

  return (
    <div style={{ fontFamily: "var(--font-body)", minHeight: "100vh", background: "transparent", display: "flex", flexDirection: "column" }}>
      <Header page={currentPage} navigate={navigate} darkMode={darkMode} setDarkMode={setDarkMode} />
      
      <main style={{ flex: 1 }}>
        <ErrorBoundary key={location.pathname} onGoHome={() => nav("/")}>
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
            />
          } />

          <Route path="/admin" element={
            <Suspense fallback={<div style={{ textAlign: "center", padding: "50px", color: "var(--text-light)" }}>Cargando panel de administración...</div>}>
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
              />
            </div>
            </Suspense>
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
        </ErrorBoundary>
      </main>

      <ScrollToTop />

      <Footer onNavigate={navigate} />

      {toast && <Toast msg={toast} onDone={() => setToast(null)} />}
    </div>
  );
}
