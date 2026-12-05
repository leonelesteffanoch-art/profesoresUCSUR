import { useState, useMemo } from "react";
import { Helmet } from "react-helmet-async";
import { B } from "../constants.js";
import {
  SparklesIcon,
  ShieldIcon,
  LightbulbIcon,
  BookIcon,
  BugIcon,
  MessageIcon,
  PenIcon,
  GraduationCapIcon,
  CheckIcon,
} from "../components/UI/Icons.jsx";
import { formatFecha } from "../utils/helpers.js";

const CATEGORIAS_SUGERENCIA = [
  { id: "Idea / Mejora", icon: <LightbulbIcon size={15} />, label: "Nueva función", desc: "Propón mejoras para la web" },
  { id: "Datos / Cursos", icon: <BookIcon size={15} />, label: "Corregir datos", desc: "Curso duplicado o facultad" },
  { id: "Error / Bug", icon: <BugIcon size={15} />, label: "Reportar fallo", desc: "Algo no carga o falla" },
  { id: "Comentario", icon: <MessageIcon size={15} />, label: "Otro mensaje", desc: "Duda o saludo al equipo" }
];

const parseMensajeCategoria = (rawMensaje = "") => {
  const match = rawMensaje.match(/^\[([^\]]+)\]\s*(.*)$/s);
  if (!match) return { cat: null, body: rawMensaje };
  return { cat: match[1], body: match[2] };
};

export const Feedback = ({ navigate, crearFeedback, feedbacks }) => {
  const [categoria, setCategoria] = useState(CATEGORIAS_SUGERENCIA[0].id);
  const [mensaje, setMensaje] = useState("");
  const [contacto, setContacto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [enviadoExito, setEnviadoExito] = useState(false);

  const publicFeedbacks = useMemo(() => {
    return (feedbacks || [])
      .filter((f) => f.respuesta && f.esPublico)
      .sort((a, b) => (b.respondidoAt?.seconds || 0) - (a.respondidoAt?.seconds || 0));
  }, [feedbacks]);

  const handleSubmit = async () => {
    if (!mensaje.trim()) return;
    setEnviando(true);
    const mensajeFinal = `[${categoria}] ${mensaje.trim()}`;
    await crearFeedback({ mensaje: mensajeFinal, contacto: contacto.trim() });
    setMensaje("");
    setContacto("");
    setEnviando(false);
    setEnviadoExito(true);
  };

  return (
    <div className="page-shell-wide">
      <Helmet>
        <title>Buzón de Sugerencias | ProfesoresUCSUR</title>
        <meta
          name="description"
          content="Envía tus sugerencias, ideas o reporta problemas de forma 100% anónima en ProfesoresUCSUR."
        />
      </Helmet>

      {/* Unified Hero Banner */}
      <section className="page-hero fade-in" aria-label="Buzón de ideas y sugerencias">
        <div className="page-hero-grid" aria-hidden="true" />
        <div className="page-hero-beam" aria-hidden="true" />
        <div className="page-hero-inner" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 20 }}>
          <div style={{ flex: "1 1 300px", maxWidth: 640 }}>
            <div className="page-hero-eyebrow">
              <SparklesIcon size={13} style={{ color: "#fde68a" }} />
              <span>Construido por y para estudiantes</span>
            </div>
            <h1 className="page-hero-title">
              Buzón de Ideas y Sugerencias
            </h1>
            <p className="page-hero-subtitle">
              ¿Qué te gustaría ver en la próxima actualización de <strong>ProfesoresUCSUR</strong>? Tu mensaje llega directo al panel de administración y podemos responderte aquí mismo en el mural público.
            </p>
          </div>

          <div className="feedback-hero-trust">
            <span style={{ width: 34, height: 34, borderRadius: 10, background: "rgba(74, 222, 128, 0.16)", color: "#86efac", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, border: "1px solid rgba(134, 239, 172, 0.3)" }}>
              <ShieldIcon size={18} />
            </span>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontFamily: "var(--font-display)", fontSize: 14.5, fontWeight: 700, color: "#fff" }}>100% Anónimo</div>
              <div style={{ fontSize: 12, color: "rgba(226, 232, 240, 0.85)", marginTop: 1 }}>Sin registros ni correos obligatorios</div>
            </div>
          </div>
        </div>
      </section>

      <div className="feedback-layout">
        {/* Columna Formulario */}
        <div className="feedback-form">
          <div className="card card-pad fade-in" style={{ border: "1px solid var(--border-color)" }}>
            {enviadoExito ? (
              <div className="fade-in" style={{ textAlign: "center", padding: "24px 10px" }}>
                <div style={{ width: 52, height: 52, borderRadius: 16, background: "rgba(16, 185, 129, 0.14)", color: "var(--green-text)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 14px", border: "1px solid rgba(16, 185, 129, 0.3)" }}>
                  <CheckIcon size={26} />
                </div>
                <h2 style={{ fontSize: 20, fontWeight: 700, color: "var(--text-dark)", marginBottom: 8 }}>
                  ¡Gracias por tu aporte!
                </h2>
                <p style={{ fontSize: 14, color: "var(--text-muted)", lineHeight: 1.6, marginBottom: 22 }}>
                  Hemos recibido tu sugerencia. Si requiere una respuesta para toda la comunidad, la publicaremos en el mural de respuestas.
                </p>
                <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
                  <button type="button" className="btn btn-ghost" onClick={() => setEnviadoExito(false)} style={{ padding: "10px 18px", fontSize: 13 }}>
                    <PenIcon size={14} />
                    <span>Enviar otra idea</span>
                  </button>
                  <button type="button" className="btn btn-blue" onClick={() => navigate("home")} style={{ padding: "10px 18px", fontSize: 13 }}>
                    Volver al inicio
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div style={{ marginBottom: 18 }}>
                  <h2 style={{ fontSize: 18.5, fontWeight: 700, color: "var(--text-dark)", display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ width: 28, height: 28, borderRadius: 9, background: "var(--light-blue)", color: "var(--blue-text)", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                      <PenIcon size={14} />
                    </span>
                    <span>Envíanos tu mensaje</span>
                  </h2>
                  <p style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 4 }}>
                    Elige una categoría para ayudarnos a priorizarlo
                  </p>
                </div>

                {/* Selector de categoría */}
                <div className="cat-select-grid">
                  {CATEGORIAS_SUGERENCIA.map((cat) => {
                    const active = categoria === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setCategoria(cat.id)}
                        className={`cat-select-card${active ? " active" : ""}`}
                      >
                        {active && (
                          <span style={{ position: "absolute", top: 9, right: 9, color: "var(--blue-text)", display: "inline-flex" }}>
                            <CheckIcon size={13} />
                          </span>
                        )}
                        <div style={{ fontSize: 13, fontWeight: 700, color: active ? "var(--blue-text)" : "var(--text-dark)", display: "flex", alignItems: "center", gap: 6, paddingRight: active ? 16 : 0 }}>
                          <span style={{ color: active ? "var(--blue-text)" : "var(--text-muted)", display: "inline-flex" }}>{cat.icon}</span>
                          <span>{cat.label}</span>
                        </div>
                        <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 3, lineHeight: 1.35 }}>{cat.desc}</div>
                      </button>
                    );
                  })}
                </div>

                <div style={{ marginBottom: 16 }}>
                  <label
                    htmlFor="feedback-msg"
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: 11,
                      color: "var(--text-muted)",
                      display: "block",
                      marginBottom: 7,
                      fontWeight: 700,
                      textTransform: "uppercase",
                      letterSpacing: 0.5
                    }}
                  >
                    Tu Mensaje <span style={{ color: "var(--orange-text)" }}>*</span>
                  </label>
                  <textarea
                    id="feedback-msg"
                    className="textarea"
                    placeholder={
                      categoria === "Idea / Mejora"
                        ? "Ej: Sería genial poder filtrar profesores por ciclo o ver horarios..."
                        : categoria === "Datos / Cursos"
                        ? "Ej: El curso 'Biología Celular' aparece con dos nombres distintos en Medicina..."
                        : "Cuéntanos los detalles aquí..."
                    }
                    value={mensaje}
                    onChange={(e) => setMensaje(e.target.value)}
                    style={{ padding: 14, minHeight: 118, fontSize: 14 }}
                  />
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 5 }}>
                    <span className="font-mono tabular-nums" style={{ fontSize: 11, color: "var(--text-light)", fontWeight: 600 }}>
                      {mensaje.length} caracteres
                    </span>
                  </div>
                </div>

                <div style={{ marginBottom: 18 }}>
                  <label
                    htmlFor="feedback-contact"
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: 11,
                      color: "var(--text-muted)",
                      display: "block",
                      marginBottom: 7,
                      fontWeight: 700,
                      textTransform: "uppercase",
                      letterSpacing: 0.5
                    }}
                  >
                    Contacto <span style={{ fontFamily: "var(--font-body)", fontWeight: 500, textTransform: "none" }}>(opcional, privado)</span>
                  </label>
                  <input
                    id="feedback-contact"
                    className="input"
                    placeholder="Instagram, correo o WhatsApp"
                    value={contacto}
                    onChange={(e) => setContacto(e.target.value)}
                    style={{ padding: "12px 14px", fontSize: 14 }}
                  />
                </div>

                <button
                  type="button"
                  className="btn-cta"
                  onClick={handleSubmit}
                  disabled={!mensaje.trim() || enviando}
                  style={{
                    width: "100%",
                    padding: 15,
                    fontSize: 15,
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    gap: 8,
                    opacity: !mensaje.trim() || enviando ? 0.6 : 1
                  }}
                >
                  <span>{enviando ? "Enviando..." : "Enviar al equipo"}</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Columna Mural de Respuestas a la Comunidad */}
        <div className="feedback-answers">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18, flexWrap: "wrap", gap: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
              <span
                style={{
                  background: "var(--light-blue)",
                  color: "var(--blue-text)",
                  borderRadius: 12,
                  width: 40,
                  height: 40,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                  border: "1px solid rgba(21, 96, 170, 0.2)"
                }}
              >
                <MessageIcon size={19} />
              </span>
              <div>
                <h2 style={{ fontSize: 19, fontWeight: 700, color: "var(--text-dark)" }}>
                  Mural de Respuestas Oficiales
                </h2>
                <p style={{ fontSize: 12.5, color: "var(--text-muted)" }}>Sugerencias de alumnos respondidas por administración</p>
              </div>
            </div>
            <span className="pill font-mono tabular-nums" style={{ fontSize: 11.5, background: "var(--surface-subtle)", color: "var(--text-medium)", border: "1px solid var(--border-color)", padding: "5px 12px" }}>
              {publicFeedbacks.length} {publicFeedbacks.length === 1 ? "respuesta" : "respuestas"}
            </span>
          </div>

          {publicFeedbacks.length > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {publicFeedbacks.map((f) => {
                const { cat, body } = parseMensajeCategoria(f.mensaje);
                return (
                  <div
                    key={f.id}
                    className="card card-pad fade-in"
                    style={{
                      position: "relative",
                      overflow: "hidden",
                      display: "flex",
                      flexDirection: "column",
                      gap: 14
                    }}
                  >
                    <div className="prof-card-accent-bar" style={{ background: `linear-gradient(90deg, ${B}, #38bdf8)` }} />
                    {/* Pregunta del estudiante */}
                    <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                      <div
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: 11,
                          background: "var(--surface-subtle)",
                          border: "1px solid var(--border-color)",
                          color: "var(--text-muted)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0
                        }}
                      >
                        <GraduationCapIcon size={17} />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6, gap: 8, flexWrap: "wrap" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
                            <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase" }}>
                              Estudiante anónimo
                            </span>
                            {cat && (
                              <span className="pill" style={{ background: "var(--surface-subtle)", border: "1px solid var(--border-color)", color: "var(--text-medium)", fontSize: 10.5, padding: "2px 9px" }}>
                                {cat}
                              </span>
                            )}
                          </div>
                          {f.createdAt && <span className="font-mono" style={{ fontSize: 11, color: "var(--text-light)" }}>{formatFecha(f.createdAt)}</span>}
                        </div>
                        <div style={{ fontSize: 14.5, color: "var(--text-dark)", fontWeight: 600, lineHeight: 1.55, wordBreak: "break-word" }}>
                          “{body}”
                        </div>
                      </div>
                    </div>

                    {/* Respuesta de Admin */}
                    <div
                      style={{
                        background: "var(--light-blue)",
                        padding: "14px 16px",
                        borderRadius: 14,
                        border: "1px solid rgba(59, 130, 246, 0.25)"
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 6 }}>
                        <ShieldIcon size={14} style={{ color: "var(--blue-text)" }} />
                        <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 700, color: "var(--blue-text)", textTransform: "uppercase", letterSpacing: 0.5 }}>
                          Respuesta de Administración
                        </span>
                      </div>
                      <div style={{ fontSize: 14, color: "var(--text-dark)", lineHeight: 1.65, whiteSpace: "pre-wrap", fontWeight: 500 }}>
                        {f.respuesta}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="card card-pad" style={{ textAlign: "center", padding: "48px 20px", color: "var(--text-muted)" }}>
              <div style={{ width: 48, height: 48, borderRadius: 14, background: "var(--surface-subtle)", color: "var(--text-light)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px", border: "1px solid var(--border-color)" }}>
                <MessageIcon size={22} />
              </div>
              <div style={{ fontFamily: "var(--font-display)", fontSize: 17, fontWeight: 700, color: "var(--text-dark)" }}>Aún no hay respuestas públicas</div>
              <div style={{ fontSize: 13.5, color: "var(--text-muted)", marginTop: 6 }}>
                Envía la primera sugerencia desde el formulario y las respuestas importantes aparecerán aquí.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
