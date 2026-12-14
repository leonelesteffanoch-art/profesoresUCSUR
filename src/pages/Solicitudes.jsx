import { useState, useMemo, useRef } from "react";
import { SeoHead } from "../components/SEO/SeoHead.jsx";
import { B, OR, SEDES, PERIODOS_SOLICITUD } from "../constants.js";
import {
  BallotIcon,
  FlameIcon,
  PlusIcon,
  BookIcon,
  PinIcon,
  ClockIcon,
  CalendarIcon,
  ShareIcon,
  CheckIcon,
  CloseIcon,
  UsersIcon,
  SearchIcon,
  ChevronDownIcon,
  SparklesIcon,
} from "../components/UI/Icons.jsx";
import { normalizeText, formatFechaCorta, resolveCanonicalCourse, toMillis } from "../utils/helpers.js";

export const Solicitudes = ({
  profesores,
  solicitudes,
  votarSolicitud,
  crearSolicitud,
  votadosSol,
}) => {
  const [busqueda, setBusqueda] = useState("");
  const [cursoSeleccionado, setCursoSeleccionado] = useState("");
  const [sedeSeleccionada, setSedeSeleccionada] = useState(SEDES[0]);
  const [periodoSeleccionado, setPeriodoSeleccionado] = useState(PERIODOS_SOLICITUD[0]);
  const [contactoVisible, setContactoVisible] = useState(false);
  const [nombreContacto, setNombreContacto] = useState("");
  const [correoContacto, setCorreoContacto] = useState("");
  const [filtroSedeVista, setFiltroSedeVista] = useState("Todas");
  const [filtroTextoActivas, setFiltroTextoActivas] = useState("");
  const [ordenActivas, setOrdenActivas] = useState("votos"); // "votos" | "recientes" | "contactos"
  const [soloConContactos, setSoloConContactos] = useState(false);
  const [expandedContactIds, setExpandedContactIds] = useState({});
  const [expandedPeriodoIds, setExpandedPeriodoIds] = useState({});
  const [copiedContactKey, setCopiedContactKey] = useState("");

  const [votandoId, setVotandoId] = useState(null);
  const [votoPeriodo, setVotoPeriodo] = useState(PERIODOS_SOLICITUD[0]);
  const [votoNombre, setVotoNombre] = useState("");
  const [votoCorreo, setVotoCorreo] = useState("");

  const formRef = useRef(null);
  const copyTimerRef = useRef(null);

  const toggleContactos = (solId) => {
    setExpandedContactIds((prev) => ({ ...prev, [solId]: !prev[solId] }));
  };

  const togglePeriodos = (solId) => {
    setExpandedPeriodoIds((prev) => ({ ...prev, [solId]: !prev[solId] }));
  };

  const handleCopyContacto = (key, text) => {
    if (!text || typeof navigator === "undefined" || !navigator.clipboard) return;
    navigator.clipboard.writeText(text).then(() => {
      setCopiedContactKey(key);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedContactKey(""), 1600);
    }).catch(() => {});
  };

  const todosLosCursos = useMemo(() => {
    return [...new Set(profesores.flatMap((p) => p.cursos || []))].sort();
  }, [profesores]);

  const cursosFiltrados = useMemo(() => {
    if (!busqueda.trim()) return [];
    const q = normalizeText(busqueda);
    return todosLosCursos.filter((c) => normalizeText(c).includes(q)).slice(0, 6);
  }, [busqueda, todosLosCursos]);

  const cursoNuevoFormateado = useMemo(() => {
    if (!busqueda.trim()) return "";
    return resolveCanonicalCourse(busqueda, todosLosCursos);
  }, [busqueda, todosLosCursos]);

  const handleCrear = async () => {
    if (!cursoSeleccionado) return;
    await crearSolicitud(
      cursoSeleccionado,
      sedeSeleccionada,
      {
        nombre: nombreContacto,
        correo: correoContacto
      },
      periodoSeleccionado
    );
    setBusqueda("");
    setCursoSeleccionado("");
    setPeriodoSeleccionado(PERIODOS_SOLICITUD[0]);
    setNombreContacto("");
    setCorreoContacto("");
    setContactoVisible(false);
  };

  const handleVotar = async (solId) => {
    await votarSolicitud(solId, { nombre: votoNombre, correo: votoCorreo }, votoPeriodo);
    setVotandoId(null);
    setVotoPeriodo(PERIODOS_SOLICITUD[0]);
    setVotoNombre("");
    setVotoCorreo("");
  };

  const handleShareWhatsApp = (sol) => {
    const text = `🔥 ¡Hola! Estamos juntando firmas/votos en ProfesoresUCSUR para abrir una sección adicional de *${sol.curso}* en sede *${sol.sede}* (ya vamos ${sol.votos} votos). Suma tu voto aquí 👉 ${window.location.origin}/solicitudes`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  };

  const totalVotosAcumulados = useMemo(() => {
    return (solicitudes || []).reduce((acc, s) => acc + (s.votos || 0), 0);
  }, [solicitudes]);

  const totalCoordinando = useMemo(() => {
    return (solicitudes || []).reduce((acc, s) => acc + (s.contactos?.length || 0), 0);
  }, [solicitudes]);

  const sedeCounts = useMemo(() => {
    const counts = { Todas: (solicitudes || []).length };
    SEDES.forEach((s) => { counts[s] = 0; });
    (solicitudes || []).forEach((sol) => {
      if (sol.sede) counts[sol.sede] = (counts[sol.sede] || 0) + 1;
    });
    return counts;
  }, [solicitudes]);

  const solMostradas = useMemo(() => {
    return (solicitudes || [])
      .filter((s) => filtroSedeVista === "Todas" || s.sede === filtroSedeVista)
      .filter((s) => !soloConContactos || (s.contactos?.length || 0) > 0)
      .filter((s) => normalizeText(s.curso).includes(normalizeText(filtroTextoActivas)))
      .sort((a, b) => {
        if (ordenActivas === "recientes") {
          return toMillis(b.ultimoVoto || b.createdAt) - toMillis(a.ultimoVoto || a.createdAt);
        }
        if (ordenActivas === "contactos") {
          return (b.contactos?.length || 0) - (a.contactos?.length || 0) || (b.votos || 0) - (a.votos || 0);
        }
        return (b.votos || 0) - (a.votos || 0);
      });
  }, [solicitudes, filtroSedeVista, soloConContactos, filtroTextoActivas, ordenActivas]);

  return (
    <div className="page-shell-wide">
      <SeoHead routeKey="solicitudes" />

      {/* Unified Hero Banner */}
      <section className="page-hero fade-in" aria-label="Solicitudes de secciones adicionales">
        <div className="page-hero-grid" aria-hidden="true" />
        <div className="page-hero-beam" aria-hidden="true" />
        <div className="page-hero-inner" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 20 }}>
          <div style={{ flex: "1 1 280px", minWidth: 0 }}>
            <div className="page-hero-eyebrow">
              <BallotIcon size={13} style={{ color: "#86efac" }} />
              <span>Organización estudiantil</span>
            </div>
            <h1 className="page-hero-title">
              Secciones Adicionales
            </h1>
            <p className="page-hero-subtitle">
              ¿Tu curso se cruzó o se cerraron las vacantes? Crea o apoya una solicitud para reunir alumnos interesados y sustentar la demanda de una nueva sección.
            </p>
            <div className="solicitudes-hero-steps">
              <span className="solicitudes-step-pill"><strong>1.</strong> Busca o crea tu curso</span>
              <span className="solicitudes-step-pill"><strong>2.</strong> Suma votos (meta: 15)</span>
              <span className="solicitudes-step-pill"><strong>3.</strong> Coordina con tu grupo</span>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="solicitudes-hero-stats">
            <div className="solicitudes-stat-box">
              <div className="font-mono tabular-nums solicitudes-stat-val" style={{ color: "#fff" }}>
                {(solicitudes || []).length}
              </div>
              <div className="solicitudes-stat-lbl">Cursos pedidos</div>
            </div>
            <div className="solicitudes-stat-box solicitudes-stat-box--hot">
              <div className="font-mono tabular-nums solicitudes-stat-val" style={{ color: "#fed7aa", display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 5 }}>
                <FlameIcon size={17} style={{ color: "#fb923c" }} />
                <span>{totalVotosAcumulados}</span>
              </div>
              <div className="solicitudes-stat-lbl" style={{ color: "rgba(255,255,255,0.92)" }}>Votos totales</div>
            </div>
            <div className="solicitudes-stat-box solicitudes-stat-box--coord">
              <div className="font-mono tabular-nums solicitudes-stat-val" style={{ color: "#bae6fd", display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 5 }}>
                <UsersIcon size={16} style={{ color: "#38bdf8" }} />
                <span>{totalCoordinando}</span>
              </div>
              <div className="solicitudes-stat-lbl" style={{ color: "rgba(224,242,254,0.92)" }}>Coordinando</div>
            </div>
          </div>
        </div>
      </section>

      <div className="solicitudes-layout">
        {/* Creation / Search Section */}
        <div
          className="card card-pad fade-in solicitudes-form-sticky"
          style={{ border: cursoSeleccionado ? "1.5px solid var(--primary-blue)" : "1px solid var(--border-color)" }}
          ref={formRef}
        >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16, flexWrap: "wrap", gap: 10 }}>
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: "var(--text-dark)", display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ width: 28, height: 28, borderRadius: 9, background: "var(--light-blue)", color: "var(--blue-text)", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                <PlusIcon size={15} />
              </span>
              <span>Solicitar apertura de sección</span>
            </h2>
            <p style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 5, lineHeight: 1.45 }}>
              Busca un curso del catálogo o escribe uno nuevo si aún no figura.
            </p>
          </div>
          {cursoSeleccionado && (
            <button
              type="button"
              className="btn btn-ghost"
              style={{ padding: "6px 12px", fontSize: 12, minHeight: 34 }}
              onClick={() => {
                setCursoSeleccionado("");
                setBusqueda("");
              }}
            >
              <CloseIcon size={12} />
              <span>Cambiar curso</span>
            </button>
          )}
        </div>

        <div style={{ position: "relative" }}>
          <label htmlFor="solicitud-curso-input" style={{ fontFamily: "var(--font-mono)", fontSize: 10.5, fontWeight: 700, color: "var(--text-light)", textTransform: "uppercase", letterSpacing: 0.5, display: "block", marginBottom: 6 }}>
            Nombre del curso
          </label>
          <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
            <input
              id="solicitud-curso-input"
              className="input"
              placeholder="Ej. Cálculo II, Bioquímica..."
              value={cursoSeleccionado || busqueda}
              readOnly={!!cursoSeleccionado}
              onChange={(e) => {
                setBusqueda(e.target.value);
                setCursoSeleccionado("");
              }}
              style={{
                fontSize: 14.5,
                padding: "13px 38px 13px 15px",
                borderColor: cursoSeleccionado ? "var(--primary-blue)" : "var(--input-border)",
                background: cursoSeleccionado ? "var(--light-blue)" : "var(--input-bg)",
                fontWeight: cursoSeleccionado ? 700 : 500
              }}
            />
            {!cursoSeleccionado && busqueda && (
              <button
                type="button"
                aria-label="Limpiar curso"
                onClick={() => setBusqueda("")}
                style={{ position: "absolute", right: 10, width: 24, height: 24, borderRadius: "50%", border: "none", background: "var(--ghost-bg)", color: "var(--text-muted)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
              >
                <CloseIcon size={12} />
              </button>
            )}
          </div>

          {!cursoSeleccionado && busqueda.trim().length >= 2 && (
            <div
              style={{
                position: "absolute",
                top: "100%",
                left: 0,
                right: 0,
                background: "var(--card-bg)",
                backdropFilter: "blur(16px)",
                border: "1px solid var(--border-strong)",
                borderRadius: 14,
                marginTop: 8,
                zIndex: 20,
                boxShadow: "var(--shadow-lg)",
                overflow: "hidden"
              }}
            >
              {cursosFiltrados.map((curso) => (
                <button
                  key={curso}
                  type="button"
                  style={{
                    width: "100%",
                    background: "transparent",
                    border: "none",
                    borderBottom: "1px solid var(--border-color)",
                    padding: "13px 15px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                    cursor: "pointer",
                    fontFamily: "inherit",
                    textAlign: "left",
                    transition: "background 0.15s"
                  }}
                  onClick={() => {
                    setCursoSeleccionado(curso);
                    setBusqueda("");
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = "var(--surface-subtle)")}
                  onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                >
                  <span style={{ fontWeight: 700, fontSize: 13.5, color: "var(--text-dark)", display: "inline-flex", alignItems: "center", gap: 7 }}>
                    <BookIcon size={13} style={{ color: "var(--text-light)" }} />
                    <span>{curso}</span>
                  </span>
                  <span style={{ fontSize: 12, color: "var(--blue-text)", fontWeight: 700, flexShrink: 0 }}>Elegir →</span>
                </button>
              ))}
              {!cursosFiltrados.some((c) => normalizeText(c) === normalizeText(cursoNuevoFormateado)) && (
                <button
                  type="button"
                  style={{
                    width: "100%",
                    border: "none",
                    padding: "13px 15px",
                    background: "var(--light-blue)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                    cursor: "pointer",
                    fontFamily: "inherit",
                    textAlign: "left"
                  }}
                  onClick={() => {
                    setCursoSeleccionado(cursoNuevoFormateado);
                    setBusqueda("");
                  }}
                >
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "var(--blue-text)" }}>Solicitar curso: “{cursoNuevoFormateado}”</div>
                    <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>¿No está en la lista? Créalo con formato estandarizado</div>
                  </div>
                  <span style={{ fontSize: 12, color: "var(--blue-text)", fontWeight: 700, flexShrink: 0 }}>Usar →</span>
                </button>
              )}
            </div>
          )}
        </div>

        {cursoSeleccionado && (
          <div
            className="fade-in"
            style={{
              marginTop: 18,
              padding: 18,
              background: "var(--surface-subtle)",
              border: "1px solid var(--border-color)",
              borderRadius: 16
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <div
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: 11,
                    fontWeight: 700,
                    color: "var(--text-muted)",
                    marginBottom: 9,
                    textTransform: "uppercase",
                    letterSpacing: 0.5,
                    display: "flex",
                    alignItems: "center",
                    gap: 6
                  }}
                >
                  <PinIcon size={12} />
                  <span>Selecciona la Sede / Modalidad</span>
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {SEDES.map((s) => {
                    const active = sedeSeleccionada === s;
                    return (
                      <button
                        key={s}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSedeSeleccionada(s)}
                        className="choice-pill"
                        style={
                          active
                            ? {
                                borderColor: "var(--primary-blue)",
                                background: "var(--primary-blue)",
                                color: "#fff",
                                boxShadow: "0 4px 12px rgba(21, 96, 170, 0.28)"
                              }
                            : undefined
                        }
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: 11,
                    fontWeight: 700,
                    color: "var(--text-muted)",
                    marginBottom: 9,
                    textTransform: "uppercase",
                    letterSpacing: 0.5,
                    display: "flex",
                    alignItems: "center",
                    gap: 6
                  }}
                >
                  <CalendarIcon size={12} />
                  <span>Periodo de apertura</span>
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                  {PERIODOS_SOLICITUD.map((per) => {
                    const active = periodoSeleccionado === per;
                    return (
                      <button
                        key={per}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setPeriodoSeleccionado(per)}
                        className="choice-pill"
                        style={
                          active
                            ? {
                                borderColor: "var(--primary-blue)",
                                background: "var(--primary-blue)",
                                color: "#fff",
                                boxShadow: "0 4px 12px rgba(21, 96, 170, 0.28)"
                              }
                            : undefined
                        }
                      >
                        <CalendarIcon size={12} />
                        <span>{per}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  cursor: "pointer",
                  background: "var(--card-bg)",
                  padding: "11px 14px",
                  borderRadius: 12,
                  border: "1px solid var(--border-color)"
                }}
              >
                <input type="checkbox" checked={contactoVisible} onChange={(e) => setContactoVisible(e.target.checked)} style={{ width: 16, height: 16, accentColor: "var(--primary-blue)" }} />
                <span style={{ fontSize: 13, color: "var(--text-dark)", fontWeight: 600 }}>Dejar mi contacto para coordinar (opcional)</span>
              </label>
            </div>

            {contactoVisible && (
              <div
                className="fade-in"
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                  gap: 10,
                  marginTop: 14,
                  background: "var(--card-bg)",
                  padding: 14,
                  borderRadius: 12,
                  border: "1px solid var(--border-color)"
                }}
              >
                <input
                  className="input"
                  placeholder="Tu nombre (ej: Camila R.)"
                  value={nombreContacto}
                  onChange={(e) => setNombreContacto(e.target.value)}
                />
                <input
                  className="input"
                  placeholder="WhatsApp, correo o Instagram"
                  value={correoContacto}
                  onChange={(e) => setCorreoContacto(e.target.value)}
                />
                <div style={{ gridColumn: "1 / -1", fontSize: 11.5, color: "var(--text-muted)" }}>
                  🔒 Visible para que otros alumnos interesados en el curso puedan armar el grupo y presentar la solicitud.
                </div>
              </div>
            )}

            {(() => {
              const existeSede = (solicitudes || []).find(
                (s) => normalizeText(s.curso) === normalizeText(cursoSeleccionado) && s.sede === sedeSeleccionada
              );
              if (existeSede) {
                return (
                  <div
                    style={{
                      marginTop: 16,
                      padding: 14,
                      background: "var(--warn-bg)",
                      border: "1px solid var(--warn-border)",
                      borderRadius: 12,
                      color: "var(--warn-text)",
                      fontWeight: 700,
                      fontSize: 13,
                      textAlign: "center"
                    }}
                  >
                    ⚠️ Ya existe una solicitud activa para <strong>{existeSede.curso}</strong> en <strong>{sedeSeleccionada}</strong> ({existeSede.votos} votos). ¡Búscala abajo y súmate!
                  </div>
                );
              }
              return (
                <button className="btn btn-blue fade-in" style={{ width: "100%", padding: 14, fontSize: 15, marginTop: 16 }} onClick={handleCrear}>
                  🚀 Publicar solicitud para {cursoSeleccionado} ({sedeSeleccionada})
                </button>
              );
            })()}
          </div>
        )}
      </div>

      {/* Filters and List */}
      <div style={{ minWidth: 0 }}>
      <div className="solicitudes-toolbar">
        <div className="solicitudes-toolbar-head">
          <h2 style={{ fontSize: 19, fontWeight: 800, color: "var(--text-dark)", margin: 0 }}>
            Solicitudes Activas{" "}
            <span className="tabular-nums" style={{ fontSize: 14, color: "var(--text-muted)", fontWeight: 700 }}>
              ({solMostradas.length})
            </span>
          </h2>

          <div className="solicitudes-sort-row">
            <button
              type="button"
              aria-pressed={soloConContactos}
              onClick={() => setSoloConContactos((v) => !v)}
              className={`solicitudes-mini-toggle${soloConContactos ? " is-active" : ""}`}
            >
              <UsersIcon size={13} />
              <span>Con alumnos coordinando</span>
            </button>

            <select
              className="input solicitudes-sort-select"
              aria-label="Ordenar solicitudes"
              value={ordenActivas}
              onChange={(e) => setOrdenActivas(e.target.value)}
            >
              <option value="votos">🔥 Más votados</option>
              <option value="contactos">👥 Más coordinando</option>
              <option value="recientes">🕒 Más recientes</option>
            </select>
          </div>
        </div>

        <div className="solicitudes-controls">
          <div className="solicitudes-search-wrap">
            <span style={{ position: "absolute", left: 13, color: "var(--text-light)", pointerEvents: "none", display: "flex", alignItems: "center" }}>
              <SearchIcon size={15} />
            </span>
            <input
              className="input solicitudes-search"
              aria-label="Filtrar curso solicitado"
              placeholder="Filtrar curso solicitado..."
              value={filtroTextoActivas}
              onChange={(e) => setFiltroTextoActivas(e.target.value)}
              style={{ paddingLeft: 38, paddingRight: filtroTextoActivas ? 34 : 14 }}
            />
            {filtroTextoActivas && (
              <button
                type="button"
                aria-label="Limpiar filtro"
                onClick={() => setFiltroTextoActivas("")}
                style={{ position: "absolute", right: 9, width: 22, height: 22, borderRadius: "50%", border: "none", background: "var(--ghost-bg)", color: "var(--text-muted)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
              >
                <CloseIcon size={11} />
              </button>
            )}
          </div>
          <div className="sede-filter-strip">
            {["Todas", ...SEDES].map((s) => {
              const active = filtroSedeVista === s;
              const cnt = sedeCounts[s] || 0;
              return (
                <button
                  key={s}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFiltroSedeVista(s)}
                  className="tab"
                  style={{
                    background: active ? "var(--primary-blue)" : "var(--surface-subtle)",
                    color: active ? "#fff" : "var(--text-medium)",
                    border: `1px solid ${active ? "var(--primary-blue)" : "var(--border-color)"}`,
                    whiteSpace: "nowrap",
                    padding: "8px 13px",
                    fontSize: 12.5,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6
                  }}
                >
                  <span>{s}</span>
                  {cnt > 0 && (
                    <span
                      className="font-mono tabular-nums"
                      style={{
                        fontSize: 10.5,
                        fontWeight: 700,
                        padding: "1px 6px",
                        borderRadius: 999,
                        background: active ? "rgba(255,255,255,0.22)" : "var(--card-bg)",
                        color: active ? "#fff" : "var(--text-light)",
                      }}
                    >
                      {cnt}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {solMostradas.length > 0 ? (
          solMostradas.map((sol) => {
            const yaVoto = votadosSol[sol.id];
            const metaVotos = 15;
            const progress = Math.min((sol.votos / metaVotos) * 100, 100);
            const metaAlcanzada = sol.votos >= metaVotos;
            const esAltaDemanda = !metaAlcanzada && sol.votos >= 10;
            const faltanFirmas = Math.max(metaVotos - (sol.votos || 0), 0);
            const estaVotando = votandoId === sol.id;
            const contactos = Array.isArray(sol.contactos) ? sol.contactos : [];
            const isContactsOpen = Boolean(expandedContactIds[sol.id]);
            const isPeriodoOpen = Boolean(expandedPeriodoIds[sol.id]);
            const rawPeriodos = sol.periodos && typeof sol.periodos === "object" ? sol.periodos : {};
            const periodoEntries = Object.entries(rawPeriodos)
              .map(([label, cnt]) => [label, Number(cnt || 0)])
              .filter(([, cnt]) => cnt > 0)
              .sort((a, b) => b[1] - a[1]);
            if (periodoEntries.length === 0 && sol.periodo) {
              periodoEntries.push([sol.periodo, sol.votos || 1]);
            }
            const assignedPeriodVotes = periodoEntries.reduce((sum, [, cnt]) => sum + cnt, 0);
            const unspecifiedVotes = Math.max(0, (sol.votos || 0) - assignedPeriodVotes);
            const primaryPeriodo = sol.periodo || periodoEntries[0]?.[0] || "";
            const accentGradient = metaAlcanzada
              ? "linear-gradient(90deg, #10b981, #059669)"
              : esAltaDemanda
              ? `linear-gradient(90deg, ${OR}, #ef4444)`
              : `linear-gradient(90deg, ${B}, #38bdf8)`;

            return (
              <div
                key={sol.id}
                className="card card-pad fade-in solicitud-card"
                style={{
                  position: "relative",
                  overflow: "hidden"
                }}
              >
                <div className="prof-card-accent-bar" style={{ background: accentGradient }} />
                <div style={{ flex: "1 1 250px", minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 9, flexWrap: "wrap" }}>
                    <span className="pill" style={{ background: "var(--light-blue)", color: "var(--blue-text)", textTransform: "uppercase", fontSize: 11 }}>
                      <PinIcon size={11} />
                      <span>{sol.sede}</span>
                    </span>
                    {primaryPeriodo && (
                      <span className="pill solicitudes-period-pill">
                        <CalendarIcon size={11} />
                        <span>{periodoEntries.length > 1 ? `${periodoEntries.length} periodos` : primaryPeriodo}</span>
                      </span>
                    )}
                    {metaAlcanzada && (
                      <span className="pill" style={{ background: "rgba(16, 185, 129, 0.14)", color: "var(--green-text)", border: "1px solid rgba(16, 185, 129, 0.34)", fontSize: 11 }}>
                        <SparklesIcon size={11} />
                        <span>Meta alcanzada</span>
                      </span>
                    )}
                    {esAltaDemanda && (
                      <span className="pill" style={{ background: "rgba(232,119,34,0.14)", color: "var(--orange-text)", border: "1px solid rgba(232,119,34,0.3)", fontSize: 11 }}>
                        <FlameIcon size={11} />
                        <span>Alta demanda</span>
                      </span>
                    )}
                    <span style={{ fontSize: 12, color: "var(--text-light)", fontWeight: 500, display: "inline-flex", alignItems: "center", gap: 4 }}>
                      <ClockIcon size={12} />
                      <span>{formatFechaCorta(sol.ultimoVoto || sol.createdAt)}</span>
                    </span>
                  </div>

                  <h3 style={{ fontFamily: "var(--font-display)", fontSize: 18, fontWeight: 700, color: "var(--text-dark)", marginBottom: 11, wordBreak: "break-word" }}>{sol.curso}</h3>

                  {/* Progress Bar */}
                  <div className="solicitud-progress-track">
                    <div
                      className="solicitud-progress-fill"
                      style={{
                        width: `${progress}%`,
                        background: accentGradient,
                      }}
                    />
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12.5, color: "var(--text-muted)", fontWeight: 600, gap: 8, flexWrap: "wrap" }}>
                    <span className="tabular-nums">
                      <strong className="font-mono" style={{ color: metaAlcanzada ? "var(--green-text)" : esAltaDemanda ? "var(--orange-text)" : "var(--blue-text)", fontSize: 14.5 }}>{sol.votos}</strong>{" "}
                      {sol.votos === 1 ? "estudiante interesado" : "estudiantes interesados"}
                    </span>
                    <span className="font-mono tabular-nums" style={{ fontSize: 11, color: metaAlcanzada ? "var(--green-text)" : "var(--text-light)", fontWeight: 700 }}>
                      {metaAlcanzada
                        ? `🎯 ¡${sol.votos} firmas reunidas!`
                        : `Faltan ${faltanFirmas} (${sol.votos}/${metaVotos})`}
                    </span>
                  </div>
                </div>

                <div className="solicitud-actions">
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => handleShareWhatsApp(sol)}
                    title="Compartir en grupos de WhatsApp"
                    style={{ padding: "10px 14px", fontSize: 13, fontWeight: 700, borderRadius: 12 }}
                  >
                    <ShareIcon size={14} />
                    <span>Compartir</span>
                  </button>

                  {!estaVotando && (
                    <button
                      type="button"
                      className={`btn ${yaVoto ? "pop-animation" : ""}`}
                      style={{
                        background: yaVoto ? "var(--light-blue)" : "linear-gradient(135deg, #ea580c, #c2410c)",
                        color: yaVoto ? "var(--blue-text)" : "#fff",
                        border: yaVoto ? "1.5px solid var(--primary-blue)" : "1px solid rgba(255,255,255,0.16)",
                        padding: "10px 18px",
                        borderRadius: 12,
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 7,
                        boxShadow: yaVoto ? "none" : "0 6px 16px rgba(234, 88, 12, 0.3)",
                      }}
                      onClick={() => {
                        if (!yaVoto) {
                          setVotoPeriodo(PERIODOS_SOLICITUD[0]);
                          setVotandoId(sol.id);
                        }
                      }}
                      disabled={yaVoto}
                    >
                      {yaVoto ? <CheckIcon size={15} /> : <FlameIcon size={15} />}
                      <span style={{ fontWeight: 700, fontSize: 13.5 }}>{yaVoto ? "Apoyado" : "¡Yo también!"}</span>
                    </button>
                  )}
                </div>

                {estaVotando && (
                  <div
                    className="fade-in"
                    style={{
                      width: "100%",
                      flexBasis: "100%",
                      background: "var(--surface-subtle)",
                      padding: 16,
                      borderRadius: 15,
                      border: "1.5px solid var(--primary-blue)",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 10, flexWrap: "wrap" }}>
                      <div>
                        <div style={{ fontSize: 13.5, fontWeight: 700, color: "var(--text-dark)" }}>Confirmar tu apoyo para {sol.curso}</div>
                        <div style={{ fontSize: 12, color: "var(--text-muted)" }}>Puedes votar en 1 toque o dejar tu contacto para coordinar</div>
                      </div>
                      <button
                        type="button"
                        aria-label="Cerrar confirmación"
                        className="btn btn-ghost"
                        style={{ padding: "6px 10px", fontSize: 12, minHeight: 32 }}
                        onClick={() => setVotandoId(null)}
                      >
                        <CloseIcon size={12} />
                        <span>Cancelar</span>
                      </button>
                    </div>

                    <div style={{ marginBottom: 11 }}>
                      <div style={{ fontFamily: "var(--font-mono)", fontSize: 10.5, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: 0.45, marginBottom: 7, display: "flex", alignItems: "center", gap: 5 }}>
                        <CalendarIcon size={12} />
                        <span>¿Para qué periodo solicitas la sección?</span>
                      </div>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        {PERIODOS_SOLICITUD.map((per) => {
                          const active = votoPeriodo === per;
                          return (
                            <button
                              key={per}
                              type="button"
                              aria-pressed={active}
                              onClick={() => setVotoPeriodo(per)}
                              className="choice-pill"
                              style={
                                active
                                  ? {
                                      borderColor: "var(--primary-blue)",
                                      background: "var(--primary-blue)",
                                      color: "#fff",
                                      padding: "6px 14px",
                                      minHeight: 34,
                                      fontSize: 12.5,
                                    }
                                  : { padding: "6px 14px", minHeight: 34, fontSize: 12.5 }
                              }
                            >
                              <CalendarIcon size={12} />
                              <span>{per}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 8, marginBottom: 11 }}>
                      <input
                        className="input"
                        placeholder="Tu nombre (opcional)"
                        value={votoNombre}
                        onChange={(e) => setVotoNombre(e.target.value)}
                        style={{ padding: "9px 12px", fontSize: 13 }}
                      />
                      <input
                        className="input"
                        placeholder="WhatsApp o correo (opcional)"
                        value={votoCorreo}
                        onChange={(e) => setVotoCorreo(e.target.value)}
                        style={{ padding: "9px 12px", fontSize: 13 }}
                      />
                    </div>

                    <button type="button" className="btn btn-blue" style={{ width: "100%", padding: "11px 16px", fontSize: 13.5 }} onClick={() => handleVotar(sol.id)}>
                      <CheckIcon size={15} />
                      <span>{votoNombre || votoCorreo ? `Confirmar firma (${votoPeriodo}) con contacto` : `Confirmar firma (${votoPeriodo}) anónima`}</span>
                    </button>
                  </div>
                )}

                {/* Desglose colapsable por periodo solicitado */}
                <div className="solicitudes-period-wrap">
                  <button
                    type="button"
                    className={`solicitudes-period-toggle${isPeriodoOpen ? " is-open" : ""}`}
                    onClick={() => togglePeriodos(sol.id)}
                    aria-expanded={isPeriodoOpen}
                  >
                    <span className="solicitudes-period-toggle-left">
                      <CalendarIcon size={13} />
                      <span>Periodo solicitado:</span>
                      <strong className="solicitudes-period-summary">
                        {primaryPeriodo
                          ? periodoEntries.length > 1
                            ? periodoEntries.map(([lbl, cnt]) => `${lbl} (${cnt})`).join(" · ")
                            : `${primaryPeriodo}${assignedPeriodVotes > 0 ? ` · ${assignedPeriodVotes} ${assignedPeriodVotes === 1 ? "firma" : "firmas"}` : ""}`
                          : "Sin periodo registrado aún"}
                      </strong>
                    </span>
                    <span className="solicitudes-period-toggle-right">
                      <span>{isPeriodoOpen ? "Ocultar" : "Ver detalle"}</span>
                      <span className={`solicitudes-coord-chevron${isPeriodoOpen ? " is-open" : ""}`} aria-hidden="true">
                        <ChevronDownIcon size={13} />
                      </span>
                    </span>
                  </button>

                  {isPeriodoOpen && (
                    <div className="solicitudes-period-panel fade-in">
                      {periodoEntries.length > 0 ? (
                        <div className="solicitudes-period-list">
                          {periodoEntries.map(([perLabel, cnt]) => {
                            const pct = sol.votos > 0 ? Math.min(100, Math.round((cnt / sol.votos) * 100)) : 0;
                            return (
                              <div key={perLabel} className="solicitudes-period-row">
                                <div className="solicitudes-period-row-top">
                                  <span className="solicitudes-period-tag font-mono">
                                    <CalendarIcon size={11} />
                                    <span>{perLabel}</span>
                                  </span>
                                  <span className="font-mono tabular-nums solicitudes-period-count">
                                    {cnt} {cnt === 1 ? "firma" : "firmas"} ({pct}%)
                                  </span>
                                </div>
                                <div className="solicitudes-period-bar">
                                  <div className="solicitudes-period-bar-fill" style={{ width: `${pct}%` }} />
                                </div>
                              </div>
                            );
                          })}
                          {unspecifiedVotes > 0 && (
                            <div className="solicitudes-period-legacy">
                              <span>Firmas previas sin periodo especificado:</span>
                              <strong className="font-mono tabular-nums">
                                {unspecifiedVotes} {unspecifiedVotes === 1 ? "firma" : "firmas"}
                              </strong>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="solicitudes-period-empty">
                          Estas {sol.votos} {sol.votos === 1 ? "firma se registró" : "firmas se registraron"} antes de habilitar la selección de periodo. Las próximas firmas mostrarán su ciclo aquí (ej. {PERIODOS_SOLICITUD[0]}).
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Contactos: barra llamativa colapsable + lista completa */}
                {contactos.length > 0 && (
                  <div className="solicitudes-coord-wrap">
                    <button
                      type="button"
                      className={`solicitudes-coord-toggle${isContactsOpen ? " is-open" : ""}`}
                      onClick={() => toggleContactos(sol.id)}
                      aria-expanded={isContactsOpen}
                    >
                      <div className="solicitudes-coord-toggle-left">
                        <div className="solicitudes-coord-avatars" aria-hidden="true">
                          {contactos.slice(0, 3).map((c, idx) => {
                            const letter = ((c.nombre || "").trim() || "E").charAt(0).toUpperCase();
                            return (
                              <span key={idx} className="solicitudes-coord-stack-dot">
                                {letter}
                              </span>
                            );
                          })}
                          {contactos.length > 3 && (
                            <span className="solicitudes-coord-stack-more">+{contactos.length - 3}</span>
                          )}
                        </div>
                        <div className="solicitudes-coord-toggle-copy">
                          <span className="solicitudes-coord-toggle-title">
                            {contactos.length} {contactos.length === 1 ? "alumno dejó su contacto" : "alumnos dejaron su contacto"} para coordinar
                          </span>
                          <span className="solicitudes-coord-toggle-sub">
                            {isContactsOpen ? "Toca un contacto para copiarlo y armar grupo" : "Toca para ver todos los nombres y usuarios"}
                          </span>
                        </div>
                      </div>

                      <span className={`solicitudes-coord-cta${isContactsOpen ? " is-open" : ""}`}>
                        <span>{isContactsOpen ? "Ocultar" : `Ver lista (${contactos.length})`}</span>
                        <span className={`solicitudes-coord-chevron${isContactsOpen ? " is-open" : ""}`} aria-hidden="true">
                          <ChevronDownIcon size={14} />
                        </span>
                      </span>
                    </button>

                    {isContactsOpen && (
                      <div className="solicitudes-coord-grid fade-in">
                        {contactos.map((c, idx) => {
                          const displayName = (c.nombre || "").trim() || "Estudiante";
                          const displayContact = (c.correo || "").trim();
                          const initial = displayName.charAt(0).toUpperCase();
                          const copyVal = displayContact || displayName;
                          const itemKey = `${sol.id}_${idx}`;
                          const isCopied = copiedContactKey === itemKey;
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => handleCopyContacto(itemKey, copyVal)}
                              title={`Copiar ${copyVal}`}
                              className={`solicitudes-coord-card${isCopied ? " is-copied" : ""}`}
                            >
                              <span className="solicitudes-coord-avatar" aria-hidden="true">
                                {isCopied ? <CheckIcon size={13} /> : initial}
                              </span>
                              <div className="solicitudes-coord-info">
                                <span className="solicitudes-coord-name">
                                  {displayName}
                                  {c.periodo && (
                                    <span className="solicitudes-coord-period font-mono">{c.periodo}</span>
                                  )}
                                </span>
                                {displayContact && (
                                  <span className="solicitudes-coord-contact">
                                    {isCopied ? "✓ Copiado al portapapeles" : displayContact}
                                  </span>
                                )}
                                {!displayContact && isCopied && (
                                  <span className="solicitudes-coord-contact">✓ Copiado</span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="card card-pad" style={{ textAlign: "center", padding: "44px 20px", color: "var(--text-light)" }}>
            <div style={{ fontSize: 42, marginBottom: 12 }}>🌱</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: "var(--text-dark)" }}>No hay solicitudes activas con este filtro</div>
            <div style={{ fontSize: 13, marginTop: 6, color: "var(--text-muted)" }}>
              Busca un curso en el panel de arriba y sé el primero en abrir la convocatoria.
            </div>
          </div>
        )}
      </div>
      </div>
      </div>
    </div>
  );
};
