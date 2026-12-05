import { useState, useEffect } from "react";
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
} from "./UI/Icons.jsx";

export const Header = ({ page, navigate, darkMode, setDarkMode }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [isScrolled, setIsScrolled] = useState(() => (typeof window !== "undefined" ? window.scrollY > 24 : false));

  useEffect(() => {
    let lastScroll = window.scrollY;

    const handleScroll = () => {
      const currentScroll = window.scrollY;
      setIsScrolled(currentScroll > 24);
      if (currentScroll <= 60) {
        setHidden(false);
      } else if (currentScroll > lastScroll + 6) {
        setHidden(true);
      } else if (currentScroll < lastScroll - 4) {
        setHidden(false);
      }
      lastScroll = currentScroll;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const isHeroOverlay = page === "home" && !isScrolled;

  const links = [
    ["home", HomeIcon, "Inicio"],
    ["ranking", TrophyIcon, "Ranking"],
    ["solicitudes", BallotIcon, "Secciones Adicionales"],
    ["agregar", PlusIcon, "Agregar Profesor"],
    ["feedback", LightbulbIcon, "Sugerencias"],
    ["admin", SettingsIcon, "Admin"]
  ];

  const mobileTabs = [
    ["home", HomeIcon, "Inicio"],
    ["ranking", TrophyIcon, "Ranking"],
    ["solicitudes", BallotIcon, "Secciones"],
    ["agregar", PlusIcon, "Agregar"],
    ["feedback", LightbulbIcon, "Sugerir"]
  ];

  const handleNav = (p) => {
    navigate(p);
    setMenuOpen(false);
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
          transition: "background 0.28s ease, box-shadow 0.28s ease, border-color 0.28s ease, backdrop-filter 0.28s ease"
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
            {links.map(([p, IconComp, label]) => {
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
                </button>
              );
            })}
          </nav>

          <ThemeToggle isDark={darkMode} onToggle={() => setDarkMode((d) => !d)} />

          {/* Mobile hamburger */}
          <button type="button" className="hamburger-btn" onClick={() => setMenuOpen(true)} aria-label="Abrir menú">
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

        {links.map(([p, IconComp, label]) => {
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

      {/* Mobile Bottom Navigation */}
      <nav
        className="mobile-bottom-nav"
        aria-label="Navegación móvil"
        style={{
          transition: "transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
          transform: hidden ? "translateY(150%)" : "translateY(0)"
        }}
      >
        {mobileTabs.map(([p, IconComp, label]) => {
          const isActive = page === p;
          const isFeedback = p === "feedback";
          return (
            <button
              key={p}
              type="button"
              className={`bottom-nav-item${isActive ? " active" : ""}`}
              onClick={() => navigate(p === "home" ? "/" : `/${p}`)}
              aria-current={isActive ? "page" : undefined}
              style={{
                border: "none",
                background: isFeedback ? (isActive ? OR : "transparent") : undefined,
                color: isFeedback ? (isActive ? "#fff" : "var(--orange-text)") : undefined,
                position: "relative",
                fontFamily: "inherit"
              }}
            >
              {isFeedback && !isActive && (
                <span
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    top: 6,
                    right: "25%",
                    width: 6,
                    height: 6,
                    borderRadius: "50%",
                    background: OR,
                    boxShadow: `0 0 6px ${OR}`
                  }}
                />
              )}
              <IconComp size={19} />
              <span
                style={{
                  fontSize: 10.5,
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
