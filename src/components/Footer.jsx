import { BrandLogo } from "./UI/BrandLogo.jsx";
import {
  ArrowRightIcon,
  BallotIcon,
  HomeIcon,
  InfoIcon,
  LightbulbIcon,
  NewsIcon,
  PlusIcon,
  SettingsIcon,
  ShieldIcon,
  TrophyIcon,
} from "./UI/Icons.jsx";

export const Footer = ({ onNavigate }) => {
  const currentYear = new Date().getFullYear();

  const plataformaLinks = [
    { route: "home", icon: HomeIcon, label: "Inicio / Directorio" },
    { route: "ranking", icon: TrophyIcon, label: "Ranking de Profesores" },
    { route: "noticias", icon: NewsIcon, label: "Noticias UCSUR", badge: "BETA" },
    { route: "solicitudes", icon: BallotIcon, label: "Secciones Adicionales" },
  ];

  const comunidadLinks = [
    { route: "agregar", icon: PlusIcon, label: "Agregar Profesor o Curso" },
    { route: "feedback", icon: LightbulbIcon, label: "Buzón de Sugerencias" },
    { route: "acerca", icon: InfoIcon, label: "Sobre la plataforma" },
    { route: "admin", icon: SettingsIcon, label: "Administración" },
  ];

  return (
    <footer className="site-footer footer-modern">
      <div className="footer-beam" aria-hidden="true" />
      <div className="footer-glow footer-glow--left" aria-hidden="true" />
      <div className="footer-glow footer-glow--right" aria-hidden="true" />

      <div className="footer-inner">
        <div className="footer-grid">
          {/* Columna 1: Identidad */}
          <div className="footer-brand-col">
            <button
              type="button"
              className="footer-logo-btn"
              onClick={() => onNavigate("home")}
              aria-label="Ir al inicio"
            >
              <BrandLogo size="sm" variant="light" showSubtitle={true} />
            </button>
            <p className="footer-tagline">
              Guía colaborativa creada por estudiantes de la Universidad Científica del Sur para elegir cursos con
              referencias reales.
            </p>
            <div className="footer-privacy-pill">
              <ShieldIcon size={13} style={{ color: "#34d399", flexShrink: 0 }} />
              <span>100% Anónimo · Sin registro obligatorio</span>
            </div>
          </div>

          {/* Columna 2: Plataforma */}
          <div className="footer-col">
            <h3 className="footer-col-title">Plataforma</h3>
            <ul className="footer-link-list">
              {plataformaLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.route}>
                    <button
                      type="button"
                      className="footer-nav-link"
                      onClick={() => onNavigate(item.route)}
                    >
                      <span className="footer-nav-icon">
                        <Icon size={15} />
                      </span>
                      <span>{item.label}</span>
                      {item.badge && <span className="footer-mini-badge">{item.badge}</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Columna 3: Comunidad */}
          <div className="footer-col">
            <h3 className="footer-col-title">Comunidad</h3>
            <ul className="footer-link-list">
              {comunidadLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.route}>
                    <button
                      type="button"
                      className="footer-nav-link"
                      onClick={() => onNavigate(item.route)}
                    >
                      <span className="footer-nav-icon">
                        <Icon size={15} />
                      </span>
                      <span>{item.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Columna 4: Tarjeta rápida de contribución */}
          <div className="footer-cta-card">
            <div className="footer-cta-eyebrow">APORTA A LA GUÍA</div>
            <div className="footer-cta-title">¿Falta tu profesor o curso?</div>
            <p className="footer-cta-desc">
              Agrégalo en segundos para ayudar a otros alumnos en su matrícula.
            </p>
            <button
              type="button"
              className="footer-cta-btn"
              onClick={() => onNavigate("agregar")}
            >
              <PlusIcon size={14} />
              <span>Agregar ahora</span>
              <ArrowRightIcon size={13} />
            </button>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {currentYear} ProfesoresUCSUR · Universidad Científica del Sur</span>
          <button
            type="button"
            className="footer-bottom-link"
            onClick={() => onNavigate("acerca")}
          >
            <span>Plataforma estudiantil independiente</span>
            <ArrowRightIcon size={12} />
          </button>
        </div>
      </div>
    </footer>
  );
};
