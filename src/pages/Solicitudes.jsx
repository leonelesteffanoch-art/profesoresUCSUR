import { useState, useMemo, useRef } from "react";
import { Helmet } from "react-helmet-async";
import { B, OR, SEDES } from "../constants.js";
import { BallotIcon, FlameIcon, PlusIcon, BookIcon, PinIcon, ClockIcon, ShareIcon, CheckIcon, CloseIcon, UsersIcon, SearchIcon } from "../components/UI/Icons.jsx";
import { normalizeText, formatFechaCorta, resolveCanonicalCourse } from "../utils/helpers.js";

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
  const [contactoVisible, setContactoVisible] = useState(false);
  const [nombreContacto, setNombreContacto] = useState("");
  const [correoContacto, setCorreoContacto] = useState("");
  const [filtroSedeVista, setFiltroSedeVista] = useState("Todas");
  const [filtroTextoActivas, setFiltroTextoActivas] = useState("");

  const [votandoId, setVotandoId] = useState(null);
  const [votoNombre, setVotoNombre] = useState("");
  const [votoCorreo, setVotoCorreo] = useState("");

  const formRef = useRef(null);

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
    await crearSolicitud(cursoSeleccionado, sedeSeleccionada, {
      nombre: nombreContacto,
      correo: correoContacto
    });
    setBusqueda("");
    setCursoSeleccionado("");
    setNombreContacto("");
    setCorreoContacto("");
    setContactoVisible(false);
  };

  const handleVotar = async (solId) => {
    await votarSolicitud(solId, { nombre: votoNombre, correo: votoCorreo });
    setVotandoId(null);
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

  const solMostradas = (solicitudes || [])
    .filter((s) => filtroSedeVista === "Todas" || s.sede === filtroSedeVista)
    .filter((s) => normalizeText(s.curso).includes(normalizeText(filtroTextoActivas)))
    .sort((a, b) => b.votos - a.votos);

  return (
    <div className="page-shell-wide">
      <Helmet>
        <title>Secciones Adicionales | ProfesoresUCSUR</title>
        <meta
          name="description"
          content="Solicita la apertura de nuevos cursos o secciones adicionales por cruce de horarios en la Universidad Científica del Sur."
        />
      </Helmet>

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
          </div>

          {/* Quick Stats */}
          <div className="solicitudes-hero-stats">
            <div
              style={{
                background: "rgba(255,255,255,0.11)",
                backdropFilter: "blur(10px)",
                WebkitBackdropFilter: "blur(10px)",
                border: "1px solid rgba(255,255,255,0.18)",
                borderRadius: 16,
                padding: "14px 12px",
                textAlign: "center"
              }}
            >
              <div className="font-mono tabular-nums" style={{ fontSize: 24, fontWeight: 700, color: "#fff", lineHeight: 1 }}>
                {(solicitudes || []).length}
              </div>
              <div style={{ fontSize: 11.5, fontWeight: 600, color: "rgba(226,232,240,0.85)", marginTop: 6 }}>
                Cursos pedidos
              </div>
            </div>
            <div
              style={{
                background: "rgba(249, 115, 22, 0.22)",
                backdropFilter: "blur(10px)",
                WebkitBackdropFilter: "blur(10px)",
                border: "1px solid rgba(253, 186, 116, 0.42)",
                borderRadius: 16,
                padding: "14px 12px",
                textAlign: "center"
              }}
            >
              <div className="font-mono tabular-nums" style={{ fontSize: 24, fontWeight: 700, color: "#fed7aa", lineHeight: 1, display: "inline-flex", alignItems: "center", gap: 5 }}>
                <FlameIcon size={18} style={{ color: "#fb923c" }} />
                <span>{totalVotosAcumulados}</span>
              </div>
              <div style={{ fontSize: 11.5, fontWeight: 600, color: "rgba(255,255,255,0.92)", marginTop: 6 }}>
                Votos totales
              </div>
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
        <div>
          <h2 style={{ fontSize: 19, fontWeight: 800, color: "var(--text-dark)" }}>
            Solicitudes Activas{" "}
            <span className="tabular-nums" style={{ fontSize: 14, color: "var(--text-muted)", fontWeight: 700 }}>
              ({solMostradas.length})
            </span>
          </h2>
        </div>

        <div className="solicitudes-controls">
          <div style={{ position: "relative", display: "flex", alignItems: "center", width: "100%", maxWidth: 380 }}>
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
            {["Todas", ...SEDES].map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={filtroSedeVista === s}
                onClick={() => setFiltroSedeVista(s)}
                className="tab"
                style={{
                  background: filtroSedeVista === s ? "var(--primary-blue)" : "var(--surface-subtle)",
                  color: filtroSedeVista === s ? "#fff" : "var(--text-medium)",
                  border: `1px solid ${filtroSedeVista === s ? "var(--primary-blue)" : "var(--border-color)"}`,
                  whiteSpace: "nowrap",
                  padding: "8px 14px",
                  fontSize: 12.5
                }}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {solMostradas.length > 0 ? (
          solMostradas.map((sol) => {
            const yaVoto = votadosSol[sol.id];
            const metaVotos = 15;
            const progress = Math.min((sol.votos / metaVotos) * 100, 100);
            const esAltaDemanda = sol.votos >= 10;
            const estaVotando = votandoId === sol.id;

            return (
              <div
                key={sol.id}
                className="card card-pad fade-in solicitud-card"
                style={{
                  position: "relative",
                  overflow: "hidden"
                }}
              >
                <div
                  className="prof-card-accent-bar"
                  style={{
                    background: esAltaDemanda
                      ? `linear-gradient(90deg, ${OR}, #ef4444)`
                      : `linear-gradient(90deg, ${B}, #38bdf8)`
                  }}
                />
                <div style={{ flex: "1 1 250px", minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 9, flexWrap: "wrap" }}>
                    <span className="pill" style={{ background: "var(--light-blue)", color: "var(--blue-text)", textTransform: "uppercase", fontSize: 11 }}>
                      <PinIcon size={11} />
                      <span>{sol.sede}</span>
                    </span>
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
                        background: esAltaDemanda ? `linear-gradient(90deg, ${OR}, #ef4444)` : "linear-gradient(90deg, var(--primary-blue), #38bdf8)",
                      }}
                    />
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12.5, color: "var(--text-muted)", fontWeight: 600, gap: 8 }}>
                    <span className="tabular-nums">
                      <strong className="font-mono" style={{ color: esAltaDemanda ? "var(--orange-text)" : "var(--blue-text)", fontSize: 14.5 }}>{sol.votos}</strong>{" "}
                      {sol.votos === 1 ? "estudiante interesado" : "estudiantes interesados"}
                    </span>
                    <span className="font-mono tabular-nums" style={{ fontSize: 11, color: "var(--text-light)", fontWeight: 600 }}>
                      {sol.votos}/{metaVotos} firmas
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
                        if (!yaVoto) setVotandoId(sol.id);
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
                      <span>Confirmar voto {votoNombre || votoCorreo ? "con contacto" : "anónimo"}</span>
                    </button>
                  </div>
                )}

                {/* Contactos */}
                {sol.contactos && sol.contactos.length > 0 && (
                  <div style={{ width: "100%", marginTop: 4, paddingTop: 12, borderTop: "1px dashed var(--border-color)" }}>
                    <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 700, color: "var(--text-muted)", marginBottom: 8, textTransform: "uppercase", letterSpacing: 0.4, display: "flex", alignItems: "center", gap: 6 }}>
                      <UsersIcon size={13} />
                      <span>Alumnos coordinando ({sol.contactos.length})</span>
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                      {sol.contactos.slice(0, 8).map((c, idx) => (
                        <span
                          key={idx}
                          className="pill"
                          style={{
                            fontSize: 11.5,
                            background: "var(--surface-subtle)",
                            border: "1px solid var(--border-color)",
                            padding: "4px 10px",
                            color: "var(--text-dark)",
                            wordBreak: "break-word"
                          }}
                        >
                          {c.nombre || "Estudiante"} {c.correo ? `· ${c.correo}` : ""}
                        </span>
                      ))}
                      {sol.contactos.length > 8 && (
                        <span className="pill font-mono" style={{ fontSize: 11, background: "var(--surface-subtle)", border: "1px solid var(--border-color)", padding: "4px 10px", color: "var(--text-muted)" }}>
                          +{sol.contactos.length - 8} más
                        </span>
                      )}
                    </div>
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
