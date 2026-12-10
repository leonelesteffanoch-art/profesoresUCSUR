import { useState, useEffect, useRef, useCallback } from "react";
import { OR } from "../constants.js";
import { ThemeToggle } from "./UI/ThemeToggle.jsx";
import { BrandLogo } from "./UI/BrandLogo.jsx";
import {
  HomeIcon,
  TrophyIcon,
  BallotIcon,
  PlusIcon,
  LightbulbIcon,
  SettingsIcon,
  CloseIcon,
  NewsIcon,
  InfoIcon,
  ChevronUpIcon,
} from "./UI/Icons.jsx";

export const Header = ({ page, navigate, darkMode, setDarkMode }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [peekState, setPeekState] = useState("idle"); // "idle" | "open" | "closing"
  const [hidden, setHidden] = useState(false);
  const [isScrolled, setIsScrolled] = useState(() => (typeof window !== "undefined" ? window.scrollY > 24 : false));
  const peekTimersRef = useRef([]);
  const userInteractedRef = useRef(false);

  const cancelAutoPeek = useCallback(() => {
    userInteractedRef.current = true;
    peekTimersRef.current.forEach((id) => clearTimeout(id));
    peekTimersRef.current = [];
    setPeekState("idle");
  }, []);

  // Animación introductoria cada vez que inicia la página en móvil: abre y cierra el menú de la flechita
  useEffect(() => {
    if (typeof window === "undefined") return;
    const isMobile = window.matchMedia?.("(max-width: 720px)")?.matches;
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (!isMobile || reduceMotion) return;

    const tOpen = setTimeout(() => {
      if (userInteractedRef.current) return;
      setPeekState("open");
    }, 420);

    const tClosing = setTimeout(() => {
      if (userInteractedRef.current) return;
      setPeekState("closing");
    }, 1420);

    const tEnd = setTimeout(() => {
      if (userInteractedRef.current) return;
      setPeekState("idle");
    }, 1660);

    peekTimersRef.current = [tOpen, tClosing, tEnd];
    return () => {
      peekTimersRef.current.forEach((id) => clearTimeout(id));
      peekTimersRef.current = [];
    };
  }, []);

  useEffect(() => {
    let lastScroll = window.scrollY;
    let ticking = false;

    const updateScrollState = () => {
      const currentScroll = window.scrollY;
      setIsScrolled(currentScroll > 24);
      if (currentScroll <= 60) {
        setHidden(false);
      } else if (currentScroll > lastScroll + 6) {
        setHidden(true);
        setMoreOpen(false);
        cancelAutoPeek();
      } else if (currentScroll < lastScroll - 4) {
        setHidden(false);
      }
      lastScroll = currentScroll;
      ticking = false;
    };

    const handleScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateScrollState);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [cancelAutoPeek]);

  const isHeroOverlay = page === "home" && !isScrolled;

  const links = [
    ["home", HomeIcon, "Inicio"],
    ["ranking", TrophyIcon, "Ranking"],
    ["noticias", NewsIcon, "Publicaciones"],
    ["solicitudes", BallotIcon, "Secciones Adicionales"],
    ["agregar", PlusIcon, "Agregar Profesor"],
    ["feedback", LightbulbIcon, "Sugerencias"],
    ["admin", SettingsIcon, "Admin"]
  ];

  const drawerLinks = [
    ["home", HomeIcon, "Inicio"],
    ["ranking", TrophyIcon, "Ranking"],
    ["noticias", NewsIcon, "Publicaciones"],
    ["solicitudes", BallotIcon, "Secciones Adicionales"],
    ["agregar", PlusIcon, "Agregar Profesor"],
    ["feedback", LightbulbIcon, "Sugerencias"],
    ["acerca", InfoIcon, "Sobre la plataforma"],
    ["admin", SettingsIcon, "Admin"]
  ];

  const mobileTabs = [
    ["home", HomeIcon, "Inicio"],
    ["ranking", TrophyIcon, "Ranking"],
    ["noticias", NewsIcon, "Publicaciones"],
    ["agregar", PlusIcon, "Agregar"],
    ["feedback", LightbulbIcon, "Sugerir"]
  ];

  const mobileExtraLinks = [
    { route: "acerca", icon: InfoIcon, label: "Sobre la plataforma", desc: "Historia, principios y descargo" },
    { route: "solicitudes", icon: BallotIcon, label: "Secciones Adicionales", desc: "Pide o vota cursos y secciones" },
    { route: "admin", icon: SettingsIcon, label: "Administración", desc: "Panel de moderación" },
  ];

  const hasActiveExtra = mobileExtraLinks.some((item) => item.route === page);
  const drawerVisible = moreOpen || peekState !== "idle";
  const drawerExpanded = moreOpen || peekState === "open";

  const handleNav = (p) => {
    cancelAutoPeek();
    navigate(p);
    setMenuOpen(false);
    setMoreOpen(false);
  };

  return (
    <>
      <header
        className={`site-header${isHeroOverlay ? " site-header--transparent" : ""}`}
        style={{
          background: isHeroOverlay
            ? "linear-gradient(180deg, rgba(4, 18, 38, 0.52) 0%, rgba(4, 18, 38, 0) 100%)"
            : darkMode
              ? "linear-gradient(135deg, rgba(7, 17, 38, 0.94) 0%, rgba(12, 46, 94, 0.92) 100%)"
              : "linear-gradient(135deg, rgba(10, 56, 107, 0.96) 0%, rgba(21, 96, 170, 0.94) 100%)",
          backdropFilter: isHeroOverlay ? "blur(6px)" : "blur(16px)",
          WebkitBackdropFilter: isHeroOverlay ? "blur(6px)" : "blur(16px)",
          borderBottom: isHeroOverlay
            ? "1px solid rgba(255, 255, 255, 0.08)"
            : "1px solid rgba(255, 255, 255, 0.12)",
          display: "flex",
          alignItems: "center",
          boxShadow: isHeroOverlay ? "none" : "0 6px 28px rgba(7, 25, 52, 0.25)",
          position: "sticky",
          top: 0,
          zIndex: 100,
          transition: "background 0.22s ease, box-shadow 0.22s ease, border-color 0.22s ease"
        }}
      >
        <div className="site-header-inner">
          <button
            type="button"
            className="brand-btn"
            onClick={() => handleNav("home")}
            aria-label="Ir a inicio"
          >
            <BrandLogo size="md" variant="light" showSubtitle={true} />
          </button>

          <span style={{ flex: 1 }} />

          {/* Desktop nav */}
          <nav className="desktop-nav" aria-label="Navegación principal">
            {links.map(([p, IconComp, label, isBeta]) => {
              const isActive = page === p;
              const isFeedback = p === "feedback";
              const isAdmin = p === "admin";
              return (
                <button
                  key={p}
                  type="button"
                  className={`nav-link${isActive ? " active" : ""}${isFeedback ? " nav-link-feedback" : ""}${isAdmin ? " nav-link-admin" : ""}`}
                  onClick={() => handleNav(p)}
                  aria-current={isActive ? "page" : undefined}
                >
                  <IconComp size={15} />
                  <span>{label}</span>
                  {isBeta && <span className="beta-badge" style={{ fontSize: 8.5, padding: "1px 5px" }}>BETA</span>}
                </button>
              );
            })}
          </nav>

          <ThemeToggle isDark={darkMode} onToggle={() => setDarkMode((d) => !d)} />

          {/* Mobile hamburger */}
          <button
            type="button"
            className="hamburger-btn"
            onClick={() => { setMoreOpen(false); setMenuOpen(true); }}
            aria-label="Abrir menú"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <line x1="4" y1="6" x2="20" y2="6" />
              <line x1="4" y1="12" x2="20" y2="12" />
              <line x1="4" y1="18" x2="20" y2="18" />
            </svg>
          </button>
        </div>
      </header>

      {/* Mobile drawer overlay */}
      <div className={`mobile-menu-overlay${menuOpen ? " open" : ""}`} onClick={() => setMenuOpen(false)} />
      <div className={`mobile-drawer${menuOpen ? " open" : ""}`}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, paddingBottom: 14, borderBottom: "1px solid var(--border-color)" }}>
          <BrandLogo size="sm" variant={darkMode ? "light" : "dark"} showSubtitle={false} />
          <button
            type="button"
            onClick={() => setMenuOpen(false)}
            style={{ background: "var(--ghost-bg)", border: "1px solid var(--border-color)", borderRadius: 10, width: 36, height: 36, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "var(--text-muted)" }}
            aria-label="Cerrar menú"
          >
            <CloseIcon size={16} />
          </button>
        </div>

        {drawerLinks.map(([p, IconComp, label, isBeta]) => {
          const isActive = page === p;
          const isFeedback = p === "feedback";
          return (
            <button
              key={p}
              type="button"
              className={`mobile-nav-link${isActive ? " active" : ""}`}
              onClick={() => handleNav(p)}
              style={{
                width: "100%",
                border: isFeedback ? "1px solid rgba(232, 119, 34, 0.35)" : "1px solid transparent",
                background: isFeedback ? (isActive ? OR : "rgba(232, 119, 34, 0.14)") : undefined,
                color: isFeedback ? (isActive ? "#fff" : "var(--orange-text)") : undefined,
                fontWeight: isFeedback ? 800 : undefined,
                marginTop: isFeedback ? 6 : 0,
                fontFamily: "inherit",
                textAlign: "left"
              }}
            >
              <IconComp size={18} />
              <span style={isFeedback && isActive ? { color: "#fff" } : {}}>{label}</span>
              {isBeta && <span className="beta-badge" style={{ marginLeft: "auto" }}>BETA</span>}
            </button>
          );
        })}

        <div style={{ marginTop: "auto", paddingTop: 20, borderTop: "1px solid var(--border-color)" }}>
          <button
            type="button"
            className="mobile-nav-link"
            onClick={() => setDarkMode((d) => !d)}
            style={{ width: "100%", border: "none", background: "transparent", color: "var(--text-muted)", fontFamily: "inherit", textAlign: "left" }}
          >
            <span style={{ fontSize: 18 }}>{darkMode ? "☀️" : "🌙"}</span>
            <span>{darkMode ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}</span>
          </button>
        </div>
      </div>

      {/* Backdrop al abrir las opciones extra desde la flechita inferior */}
      {moreOpen && (
        <div
          className="bottom-nav-more-backdrop"
          onClick={() => setMoreOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Mobile Bottom Navigation */}
      <nav
        className={`mobile-bottom-nav${drawerExpanded ? " is-expanded" : ""}`}
        aria-label="Navegación móvil"
        style={{
          transition: "transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
          transform: hidden ? "translateY(160%)" : "translateY(0)"
        }}
      >
        {/* Menú desplegable sobre la cinta inferior */}
        {drawerVisible && (
          <div
            className={`bottom-nav-more-drawer${!moreOpen && peekState === "closing" ? " is-closing" : ""}${!moreOpen && peekState === "open" ? " is-peeking" : ""}`}
            role="menu"
            aria-label="Más secciones"
          >
            <div className="bottom-nav-more-head">
              <span>Más opciones</span>
              <button
                type="button"
                className="bottom-nav-more-close"
                onClick={() => { cancelAutoPeek(); setMoreOpen(false); }}
                aria-label="Cerrar más opciones"
              >
                <CloseIcon size={12} />
              </button>
            </div>
            <div className="bottom-nav-more-list">
              {mobileExtraLinks.map((item) => {
                const IconComp = item.icon;
                const active = page === item.route;
                return (
                  <button
                    key={item.route}
                    type="button"
                    role="menuitem"
                    className={`bottom-nav-more-item${active ? " active" : ""}`}
                    onClick={() => handleNav(item.route)}
                  >
                    <span className="bottom-nav-more-icon">
                      <IconComp size={16} />
                    </span>
                    <span className="bottom-nav-more-copy">
                      <span className="bottom-nav-more-label">{item.label}</span>
                      <span className="bottom-nav-more-desc">{item.desc}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Pestaña de flechita centrada unida al borde superior de la cinta */}
        <button
          type="button"
          className={`bottom-nav-more-tab${drawerExpanded ? " is-open" : ""}${!moreOpen && peekState !== "idle" ? " is-peeking" : ""}${hasActiveExtra ? " has-active" : ""}`}
          onClick={() => {
            if (peekState !== "idle") {
              cancelAutoPeek();
              setMoreOpen(true);
              return;
            }
            cancelAutoPeek();
            setMoreOpen((v) => !v);
          }}
          aria-expanded={drawerExpanded}
          aria-label={drawerExpanded ? "Ocultar más secciones" : "Mostrar más secciones"}
        >
          <span className="bottom-nav-more-chevron">
            <ChevronUpIcon size={14} />
          </span>
          {hasActiveExtra && !drawerExpanded && <span className="bottom-nav-more-active-dot" aria-hidden="true" />}
        </button>

        {mobileTabs.map(([p, IconComp, label, isBeta]) => {
          const isActive = page === p;
          const isFeedback = p === "feedback";
          return (
            <button
              key={p}
              type="button"
              className={`bottom-nav-item${isActive ? " active" : ""}${isFeedback ? " bottom-nav-item--feedback" : ""}`}
              onClick={() => handleNav(p)}
              aria-current={isActive ? "page" : undefined}
            >
              {isFeedback && !isActive && (
                <span aria-hidden="true" className="bottom-nav-dot" />
              )}
              {isBeta && (
                <span aria-hidden="true" className="bottom-nav-beta-pill">BETA</span>
              )}
              <IconComp size={19} />
              <span
                style={{
                  fontSize: "clamp(8.5px, 2.35vw, 10.5px)",
                  fontWeight: 700,
                  color: "inherit",
                  whiteSpace: "nowrap",
                  textAlign: "center",
                  lineHeight: 1.1
                }}
              >
                {label}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
