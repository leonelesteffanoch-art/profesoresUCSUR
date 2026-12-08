import { Helmet } from "react-helmet-async";
import {
  InfoIcon,
  SparklesIcon,
  ShieldIcon,
  UsersIcon,
  LightbulbIcon,
  BookIcon,
} from "../components/UI/Icons.jsx";

/**
 * Contenido centralizado de la sección "Sobre la plataforma" (/acerca).
 * Preparado para reemplazar los textos cuando se defina la redacción definitiva.
 */
const ACERCA_SECCIONES = [
  {
    id: "creacion",
    titulo: "Creación e historia del proyecto",
    etiqueta: "Origen",
    icono: SparklesIcon,
    color: "#E87722",
    parrafos: [
      "[Espacio reservado para explicar cómo nació ProfesoresUCSUR, con qué motivación estudiantil se creó y cuál es su propósito principal dentro de la comunidad universitaria.]",
    ],
  },
  {
    id: "responsabilidad",
    titulo: "Responsabilidad y alcance de las reseñas",
    etiqueta: "Responsabilidad",
    icono: BookIcon,
    color: "#1560AA",
    parrafos: [
      "[Espacio reservado para aclarar el carácter independiente de la plataforma respecto a la universidad, el rol de las opiniones individuales de estudiantes y el compromiso con reseñas respetuosas y constructivas.]",
    ],
  },
  {
    id: "privacidad",
    titulo: "Privacidad, anonimato y moderación",
    etiqueta: "Anonimato",
    icono: ShieldIcon,
    color: "#059669",
    parrafos: [
      "[Espacio reservado para detallar cómo se protege el anonimato (sin cuentas obligatorias ni publicación de datos personales) y cómo funciona la moderación ante reportes.]",
    ],
  },
  {
    id: "detalles",
    titulo: "Detalles del proyecto y participación",
    etiqueta: "Detalles",
    icono: UsersIcon,
    color: "#7C3AED",
    parrafos: [
      "[Espacio reservado para describir quién mantiene la plataforma, cómo colaborar agregando docentes o cursos y los canales de contacto/sugerencias.]",
    ],
  },
];

export const Acerca = ({ navigate }) => {
  return (
    <div className="page-shell-wide">
      <Helmet>
        <title>Sobre la plataforma | ProfesoresUCSUR</title>
        <meta
          name="description"
          content="Información sobre la creación, responsabilidad, privacidad y detalles de ProfesoresUCSUR."
        />
      </Helmet>

      {/* Hero Banner */}
      <section className="page-hero fade-in" aria-label="Sobre ProfesoresUCSUR">
        <div className="page-hero-grid" aria-hidden="true" />
        <div className="page-hero-beam" aria-hidden="true" />
        <div className="page-hero-inner">
          <div className="page-hero-eyebrow">
            <InfoIcon size={13} style={{ color: "#fde68a" }} />
            <span>Transparencia y comunidad</span>
          </div>
          <h1 className="page-hero-title">Sobre ProfesoresUCSUR</h1>
          <p className="page-hero-subtitle">
            Conoce los detalles sobre la creación de esta iniciativa estudiantil, sus criterios de responsabilidad y cómo cuidamos el anonimato de la comunidad.
          </p>
        </div>
      </section>

      {/* Aviso de sección preparada */}
      <div
        className="card fade-in"
        style={{
          padding: "14px 18px",
          marginBottom: 22,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
          background: "var(--surface-subtle)",
          borderLeft: "4px solid var(--primary-blue)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0, flex: "1 1 240px" }}>
          <InfoIcon size={17} style={{ color: "var(--blue-text)" }} />
          <span style={{ fontSize: 13.5, color: "var(--text-muted)", fontWeight: 500 }}>
            <strong style={{ color: "var(--text-dark)" }}>Sección preparada:</strong> aquí se publicará la información oficial sobre creación, responsabilidad y detalles de la plataforma.
          </span>
        </div>
      </div>

      {/* Tarjetas preparadas */}
      <div className="acerca-grid">
        {ACERCA_SECCIONES.map((sec, idx) => {
          const IconComp = sec.icono;
          return (
            <section
              key={sec.id}
              className="card card-pad fade-in"
              style={{
                animationDelay: `${idx * 0.05}s`,
                display: "flex",
                flexDirection: "column",
                gap: 12,
                borderTop: `3.5px solid ${sec.color}`,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 12,
                      background: `${sec.color}18`,
                      border: `1px solid ${sec.color}38`,
                      color: sec.color,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <IconComp size={19} />
                  </div>
                  <h2 style={{ fontFamily: "var(--font-display)", fontSize: 18, fontWeight: 700, color: "var(--text-dark)", margin: 0 }}>
                    {sec.titulo}
                  </h2>
                </div>
                <span className="pill font-mono" style={{ fontSize: 10.5, background: "var(--surface-subtle)", color: "var(--text-muted)", border: "1px solid var(--border-color)" }}>
                  {sec.etiqueta}
                </span>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {sec.parrafos.map((p, pIdx) => (
                  <p key={pIdx} style={{ margin: 0, fontSize: 14.5, color: "var(--text-muted)", lineHeight: 1.68 }}>
                    {p}
                  </p>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {/* CTA hacia Feedback */}
      <div
        className="card card-pad fade-in"
        style={{
          marginTop: 24,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          flexWrap: "wrap",
          background: "var(--surface-subtle)",
        }}
      >
        <div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 17, fontWeight: 700, color: "var(--text-dark)", marginBottom: 4 }}>
            ¿Tienes dudas, sugerencias o deseas reportar algo?
          </div>
          <div style={{ fontSize: 13.5, color: "var(--text-muted)" }}>
            Puedes escribirnos de forma anónima a través del buzón de sugerencias.
          </div>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button type="button" className="btn btn-blue" onClick={() => navigate("feedback")}>
            <LightbulbIcon size={15} />
            <span>Ir a Sugerencias</span>
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => navigate("home")}>
            Volver al inicio
          </button>
        </div>
      </div>
    </div>
  );
};
