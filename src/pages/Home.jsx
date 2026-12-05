import { useState, useEffect, useRef, Fragment } from "react";
import { createPortal } from "react-dom";
import { FACULTADES, FAC_COLOR, FAC_EMOJI, B, BD, OR, SEDES } from "../constants.js";
import { Link } from "react-router-dom";
import { Avatar } from "../components/UI/Avatar.jsx";
import { RatingChip } from "../components/UI/RatingChip.jsx";
import { Stars } from "../components/UI/Stars.jsx";
import { AnimatedCounter } from "../components/UI/AnimatedCounter.jsx";
import { SkeletonCard } from "../components/UI/SkeletonCard.jsx";
import { formatFechaExacta, normalizeText } from "../utils/helpers.js";

const SearchIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);

const UsersIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);

const ChatIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
  </svg>
);

const BuildingIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
    <path d="M3 21h18" />
    <path d="M5 21V7l8-4v18" />
    <path d="M19 21V11l-6-4" />
    <path d="M9 9v.01" />
    <path d="M9 12v.01" />
    <path d="M9 15v.01" />
    <path d="M9 18v.01" />
  </svg>
);

const BallotIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
    <path d="M9 11l3 3L22 4" />
    <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
  </svg>
);

const TrophyIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
    <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
    <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
    <path d="M4 22h16" />
    <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
    <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
    <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
  </svg>
);

const PlusIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);

const ArrowDownIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
    <line x1="12" y1="5" x2="12" y2="19" />
    <polyline points="19 12 12 19 5 12" />
  </svg>
);

const SlidersIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
    <line x1="4" y1="21" x2="4" y2="14" />
    <line x1="4" y1="10" x2="4" y2="3" />
    <line x1="12" y1="21" x2="12" y2="12" />
    <line x1="12" y1="8" x2="12" y2="3" />
    <line x1="20" y1="21" x2="20" y2="16" />
    <line x1="20" y1="12" x2="20" y2="3" />
    <line x1="1" y1="14" x2="7" y2="14" />
    <line x1="9" y1="8" x2="15" y2="8" />
    <line x1="17" y1="16" x2="23" y2="16" />
  </svg>
);

const WhatsAppIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" style={{ flexShrink: 0 }}>
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.888-.788-1.489-1.761-1.663-2.06-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
  </svg>
);

export const Home = ({
  fraseInicio,
  busqueda,
  setBusqueda,
  profesores,
  facFiltro,
  setFacFiltro,
  sedeFiltro,
  setSedeFiltro,
  sortBy,
  setSortBy,
  loading,
  navigate,
  noticias,
  solicitudes,
  savedIds = []
}) => {
  const [currentNewsIdx, setCurrentNewsIdx] = useState(0);
  const [newsHovered, setNewsHovered] = useState(false);
  const [touchStartX, setTouchStartX] = useState(null);
  const [expandedNews, setExpandedNews] = useState(null);
  const [newsCollapsed, setNewsCollapsed] = useState(false);
  const [visibleCount, setVisibleCount] = useState(15);
  const [showFilters, setShowFilters] = useState(false);
  const [onlySaved, setOnlySaved] = useState(false);
  const searchBarRef = useRef(null);

  useEffect(() => {
    document.title = "Profesores UCSUR | Califica y descubre a tus profesores";
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", "Descubre, califica y lee reseñas de los profesores de la Universidad Científica del Sur (UCSUR).");
  }, []);

  useEffect(() => {
    setVisibleCount(15);
  }, [busqueda, facFiltro, sedeFiltro, sortBy, onlySaved]);

  useEffect(() => {
    if (onlySaved && savedIds.length === 0) {
      setOnlySaved(false);
    }
  }, [savedIds, onlySaved]);

  // Autoplay para noticias
  useEffect(() => {
    if (!noticias || noticias.length <= 1 || newsHovered) return;
    const interval = setInterval(() => {
      setCurrentNewsIdx(prev => (prev === noticias.length - 1 ? 0 : prev + 1));
    }, 5000);
    return () => clearInterval(interval);
  }, [noticias, newsHovered]);

  const filtered = profesores
    .filter(p => !onlySaved || savedIds.includes(p.id))
    .filter(p => normalizeText(p.nombre).includes(normalizeText(busqueda)) || p.cursos?.some(c => normalizeText(c).includes(normalizeText(busqueda))))
    .filter(p => facFiltro === "Todas" || p.facultades?.includes(facFiltro))
    .filter(p => sedeFiltro.length === 0 || p.sedes?.some(s => sedeFiltro.includes(s)))
    .sort((a, b) => {
      if (sortBy === "alfabetico") return a.nombre.localeCompare(b.nombre);
      if (sortBy === "aleatorio") return (b._randomOrder || 0) - (a._randomOrder || 0);
      if (sortBy === "rating") return (b.rating || 0) - (a.rating || 0);
      return (b.totalReseñas || 0) - (a.totalReseñas || 0);
    });

  const totalResenas = profesores.reduce((t, p) => t + (p.totalReseñas || 0), 0);
  const profesoresNuevos = profesores.filter(p => (p.totalReseñas || 0) === 0);
  const activeFilterCount = (facFiltro !== "Todas" ? 1 : 0) + sedeFiltro.length + (onlySaved ? 1 : 0);
  const isSearchEmpty = !busqueda && activeFilterCount === 0;

  const sedeColors = { "Villa": "#2563EB", "Norte": "#059669", "Aramburú": "#D97706", "Ate": "#7C3AED" };

  const scrollToDirectory = () => {
    searchBarRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const handleStatClick = (statId) => {
    if (statId === "profesores") {
      scrollToDirectory();
    } else if (statId === "resenas") {
      setSortBy("populares");
      scrollToDirectory();
    } else if (statId === "facultades") {
      setShowFilters(true);
      scrollToDirectory();
    } else if (statId === "solicitudes") {
      navigate("solicitudes");
    }
  };

  return (
    <>
      {/* Hero Full Bleed */}
      <section className="hero-fullbleed" aria-label="Bienvenida y búsqueda principal">
        <div className="hero-orb hero-orb--cyan" aria-hidden="true" />
        <div className="hero-orb hero-orb--orange" aria-hidden="true" />
        <div className="hero-orb hero-orb--indigo" aria-hidden="true" />
        <div className="hero-mesh-grid" aria-hidden="true" />
        <div className="hero-noise-overlay" aria-hidden="true" />
        <div className="hero-bottom-beam" aria-hidden="true" />

        <div className="hero-content">
          <div className="hero-eyebrow">
            <span className="hero-eyebrow-dot" aria-hidden="true" />
            <span>100% anónimo · Comunidad UCSUR</span>
          </div>

          <h1 className="hero-title">
            ¿Qué profesor <span className="hero-title-accent">te tocó este ciclo?</span>
          </h1>
          <p className="hero-subtitle">
            {fraseInicio}
          </p>

          <form
            className="hero-search-form"
            onSubmit={e => {
              e.preventDefault();
              scrollToDirectory();
            }}
          >
            <div className="hero-search-input-wrap">
              <span className="hero-search-icon">
                <SearchIcon />
              </span>
              <input
                type="text"
                className="hero-search-input"
                value={busqueda}
                onChange={e => setBusqueda(e.target.value)}
                placeholder="Busca por profesor o curso (ej. Cálculo, Biología)..."
                aria-label="Buscar profesor o curso en el inicio"
              />
              {busqueda && (
                <button
                  type="button"
                  className="hero-search-clear"
                  onClick={() => setBusqueda("")}
                  aria-label="Limpiar búsqueda"
                >
                  ✕
                </button>
              )}
            </div>
            <button type="submit" className="hero-search-submit">
              Explorar
            </button>
          </form>

          <div className="hero-quick-actions">
            <button type="button" className="hero-quick-btn" onClick={() => navigate("ranking")}>
              <TrophyIcon />
              <span>Ver Ranking Top</span>
            </button>
            <button type="button" className="hero-quick-btn" onClick={() => navigate("agregar")}>
              <PlusIcon />
              <span>Agregar Profesor</span>
            </button>
          </div>

          {/* Animated Stats bar */}
          <div className="hero-stats-grid" style={{ width: "100%", maxWidth: 680, margin: "0 auto" }}>
            {[
              { id: "profesores", n: profesores.length, l: "profesores", icon: <UsersIcon />, accent: "#7dd3fc" },
              { id: "resenas", n: totalResenas, l: "reseñas", icon: <ChatIcon />, accent: "#fdba74" },
              { id: "facultades", n: FACULTADES.length - 1, l: "facultades", icon: <BuildingIcon />, accent: "#a5b4fc" },
              { id: "solicitudes", n: solicitudes?.length || 0, l: "secciones pedidas", icon: <BallotIcon />, accent: "#86efac" }
            ].map(s => (
              <button
                key={s.l}
                type="button"
                className="hero-stat-card"
                onClick={() => handleStatClick(s.id)}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 7 }}>
                  <span style={{ color: s.accent, display: "inline-flex", alignItems: "center" }}>{s.icon}</span>
                  <span className="font-mono tabular-nums" style={{ color: "#fff", fontWeight: 700, fontSize: 20, lineHeight: 1 }}>
                    <AnimatedCounter end={s.n} duration={1100} />
                  </span>
                </div>
                <div style={{ color: "rgba(226, 232, 240, 0.85)", fontSize: 12, fontWeight: 600, lineHeight: 1.2, textAlign: "center" }}>
                  {s.l}
                </div>
              </button>
            ))}
          </div>

          <button
            type="button"
            className="hero-scroll-cue"
            onClick={scrollToDirectory}
          >
            <span>Explorar directorio</span>
            <ArrowDownIcon />
          </button>
        </div>
      </section>

      {/* 🔍 BARRA DE BÚSQUEDA FLOTANTE COMPACTA (SOLO FILA PRINCIPAL STICKY) */}
      <div
        ref={searchBarRef}
        className="home-search-sticky"
        style={{
          background: "var(--glass-sticky)",
          backdropFilter: "blur(18px)",
          WebkitBackdropFilter: "blur(18px)",
          borderBottom: "1px solid var(--border-color)",
          padding: "11px 0",
          boxShadow: "var(--shadow-md)",
          transition: "all 0.25s ease"
        }}
      >
        <div className="home-container">
          <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
            <div className="search-bar-row">
              {/* Buscador con botón de limpiar rápido */}
              <div className="search-input" style={{ position: "relative", display: "flex", alignItems: "center" }}>
                <span style={{ position: "absolute", left: 14, color: "var(--text-light)", pointerEvents: "none", display: "flex", alignItems: "center" }}>
                  <SearchIcon />
                </span>
                <input
                  className="input"
                  value={busqueda}
                  onChange={e => setBusqueda(e.target.value)}
                  placeholder="Buscar profesor o curso (ej. Cálculo, Biología)..."
                  aria-label="Buscar profesor o curso"
                />
                {busqueda && (
                  <button
                    type="button"
                    onClick={() => setBusqueda("")}
                    aria-label="Limpiar búsqueda"
                    style={{ position: "absolute", right: 10, background: "var(--ghost-bg)", border: "none", borderRadius: "50%", width: 24, height: 24, cursor: "pointer", fontSize: 12, color: "var(--text-muted)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800 }}
                  >
                    ✕
                  </button>
                )}
              </div>

              {/* Botón de Filtros (Facultad y Sede) */}
              <button
                type="button"
                onClick={() => setShowFilters(f => !f)}
                aria-expanded={showFilters}
                className="btn search-filter-btn"
                style={{
                  background: showFilters || activeFilterCount > 0 ? "var(--light-blue)" : "var(--ghost-bg)",
                  color: showFilters || activeFilterCount > 0 ? "var(--primary-blue)" : "var(--text-dark)",
                  border: `1.5px solid ${showFilters || activeFilterCount > 0 ? "var(--primary-blue)" : "var(--border-color)"}`
                }}
              >
                <SlidersIcon />
                <span>{showFilters ? "Ocultar filtros" : "Filtros"}</span>
                {activeFilterCount > 0 && (
                  <span style={{ background: "var(--primary-blue)", color: "#fff", borderRadius: 999, padding: "1px 7px", fontSize: 11, fontWeight: 800 }}>
                    {activeFilterCount}
                  </span>
                )}
                <span style={{ fontSize: 10, opacity: 0.7 }}>{showFilters ? "▲" : "▼"}</span>
              </button>

              {/* Ordenamiento */}
              <select
                className="input search-select"
                aria-label="Ordenar profesores"
                value={sortBy}
                onChange={e => setSortBy(e.target.value)}
              >
                <option value="populares">🔥 Populares</option>
                <option value="rating">⭐ Mejor rating</option>
                <option value="alfabetico">🔤 A - Z</option>
                <option value="aleatorio">🎲 Aleatorio</option>
              </select>
            </div>

            {/* Chips de filtros activos cuando el panel está cerrado */}
            {!showFilters && activeFilterCount > 0 && (
              <div style={{ display: "flex", gap: 7, alignItems: "center", flexWrap: "wrap" }}>
                <span style={{ fontSize: 11.5, color: "var(--text-light)", fontWeight: 700 }}>Activos:</span>
                {onlySaved && (
                  <button type="button" onClick={() => setOnlySaved(false)} className="pill" style={{ background: OR, color: "#fff", border: "none", cursor: "pointer", padding: "4px 10px", fontSize: 11.5, fontFamily: "inherit" }}>
                    🔖 Guardados ✕
                  </button>
                )}
                {facFiltro !== "Todas" && (
                  <button type="button" onClick={() => setFacFiltro("Todas")} className="pill" style={{ background: FAC_COLOR[facFiltro] || B, color: "#fff", border: "none", cursor: "pointer", padding: "4px 10px", fontSize: 11.5, fontFamily: "inherit" }}>
                    {FAC_EMOJI[facFiltro] || ""} {facFiltro} ✕
                  </button>
                )}
                {sedeFiltro.map(s => (
                  <button key={s} type="button" onClick={() => setSedeFiltro(sedeFiltro.filter(x => x !== s))} className="pill" style={{ background: sedeColors[s] || B, color: "#fff", border: "none", cursor: "pointer", padding: "4px 10px", fontSize: 11.5, fontFamily: "inherit" }}>
                    📍 Sede {s} ✕
                  </button>
                ))}
                <button type="button" onClick={() => { setFacFiltro("Todas"); setSedeFiltro([]); setOnlySaved(false); }} className="filter-clear-link">
                  Limpiar todo
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Panel desplegable de Facultades y Sedes (NO sticky: evita cubrir tarjetas al scrollear y hace wrap limpio en PC) */}
      {showFilters && (
        <div className="home-filter-drawer fade-in">
          <div className="home-container" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div>
              <div className="filter-section-header">
                <span className="filter-section-label">🏫 Facultad</span>
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    className="filter-clear-link"
                    onClick={() => { setFacFiltro("Todas"); setSedeFiltro([]); setOnlySaved(false); }}
                  >
                    Limpiar filtros ({activeFilterCount})
                  </button>
                )}
              </div>
              <div className="filter-chips-wrap">
                {FACULTADES.map(f => {
                  const active = facFiltro === f;
                  const accent = FAC_COLOR[f] || B;
                  return (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setFacFiltro(f)}
                      aria-pressed={active}
                      className={`filter-chip${active ? " active" : ""}`}
                      style={
                        active
                          ? {
                              background: accent,
                              color: "#fff",
                              borderColor: accent,
                              boxShadow: `0 4px 12px ${accent}38`
                            }
                          : undefined
                      }
                    >
                      {f !== "Todas" && (
                        <span style={{ width: 7, height: 7, borderRadius: "50%", background: active ? "#fff" : accent, flexShrink: 0 }} />
                      )}
                      <span>{f === "Todas" ? "Todas las Facultades" : `${FAC_EMOJI[f] || ""} ${f}`}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="filter-section-header">
                <span className="filter-section-label">📍 Sede (puedes elegir varias)</span>
              </div>
              <div className="filter-chips-wrap">
                <button
                  type="button"
                  onClick={() => setSedeFiltro([])}
                  aria-pressed={sedeFiltro.length === 0}
                  className={`filter-chip${sedeFiltro.length === 0 ? " active" : ""}`}
                  style={
                    sedeFiltro.length === 0
                      ? {
                          background: "var(--text-dark)",
                          color: "var(--bg-main)",
                          borderColor: "var(--text-dark)"
                        }
                      : undefined
                  }
                >
                  🌍 Todas
                </button>

                {SEDES.map(s => {
                  const isSelected = sedeFiltro.includes(s);
                  const c = sedeColors[s] || B;
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        if (isSelected) setSedeFiltro(sedeFiltro.filter(x => x !== s));
                        else setSedeFiltro([...sedeFiltro, s]);
                      }}
                      aria-pressed={isSelected}
                      className={`filter-chip${isSelected ? " active" : ""}`}
                      style={
                        isSelected
                          ? {
                              background: c,
                              color: "#fff",
                              borderColor: c,
                              boxShadow: `0 4px 12px ${c}38`
                            }
                          : undefined
                      }
                    >
                      📍 Sede {s}
                    </button>
                  );
                })}

                {savedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setOnlySaved(s => !s)}
                    aria-pressed={onlySaved}
                    className={`filter-chip${onlySaved ? " active" : ""}`}
                    style={
                      onlySaved
                        ? {
                            background: OR,
                            color: "#fff",
                            borderColor: OR,
                            boxShadow: "0 4px 12px rgba(232,119,34,0.32)"
                          }
                        : {
                            color: OR,
                            borderColor: "rgba(232,119,34,0.42)"
                          }
                    }
                  >
                    🔖 Mis guardados ({savedIds.length})
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Feed de Noticias Compacto */}
      {noticias && noticias.length > 0 && (
        <div
          className="home-container"
          style={{ marginTop: 18 }}
          onMouseEnter={() => setNewsHovered(true)}
          onMouseLeave={() => setNewsHovered(false)}
          onTouchStart={e => setTouchStartX(e.touches[0].clientX)}
          onTouchEnd={e => {
            if (touchStartX === null) return;
            const touchEndX = e.changedTouches[0].clientX;
            const diff = touchStartX - touchEndX;
            if (diff > 50) setCurrentNewsIdx(prev => (prev === noticias.length - 1 ? 0 : prev + 1));
            else if (diff < -50) setCurrentNewsIdx(prev => (prev === 0 ? noticias.length - 1 : prev - 1));
            setTouchStartX(null);
          }}
        >
          {(() => {
            const n = noticias[currentNewsIdx];
            if (!n) return null;
            const isNew = n.createdAt && (new Date() - n.createdAt.toDate()) < 3 * 24 * 60 * 60 * 1000;

            if (newsCollapsed) {
              return (
                <div
                  className="card fade-in"
                  style={{
                    padding: "10px 16px",
                    borderRadius: 14,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    flexWrap: "wrap"
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0, flex: 1 }}>
                    <span style={{ fontSize: 15 }}>📢</span>
                    <span style={{ fontSize: 12.5, fontWeight: 800, color: "var(--primary-blue)", flexShrink: 0 }}>Novedades:</span>
                    <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-dark)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {n.titulo}
                    </span>
                    {isNew && (
                      <span style={{ background: "#EF4444", color: "#fff", fontSize: 9.5, fontWeight: 800, padding: "2px 7px", borderRadius: 99, letterSpacing: 0.4, flexShrink: 0 }}>
                        NUEVO
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ padding: "5px 12px", fontSize: 12, borderRadius: 9 }}
                    onClick={() => setNewsCollapsed(false)}
                  >
                    Ver aviso ▼
                  </button>
                </div>
              );
            }

            return (
              <div key={n.id} className="card news-banner fade-in">
                <div style={{ height: 3, width: "100%", background: `linear-gradient(90deg, ${B}, ${OR})` }} />
                <div className="news-banner-header">
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <span style={{ fontSize: 12.5, fontWeight: 800, color: "var(--text-dark)", display: "inline-flex", alignItems: "center", gap: 6 }}>
                      <span>📢</span> Novedades de la plataforma
                    </span>
                    {isNew && (
                      <span style={{ background: "#EF4444", color: "#fff", fontSize: 9.5, fontWeight: 800, padding: "2px 7px", borderRadius: 99, letterSpacing: 0.5 }}>
                        NUEVO
                      </span>
                    )}
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    {noticias.length > 1 && (
                      <>
                        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                          {noticias.map((_, idx) => (
                            <button
                              key={idx}
                              type="button"
                              aria-label={`Ir a novedad ${idx + 1}`}
                              onClick={() => setCurrentNewsIdx(idx)}
                              style={{
                                border: "none",
                                padding: 0,
                                width: currentNewsIdx === idx ? 18 : 7,
                                height: 7,
                                borderRadius: 4,
                                background: currentNewsIdx === idx ? "var(--primary-blue)" : "var(--border-strong)",
                                cursor: "pointer",
                                transition: "all 0.25s ease"
                              }}
                            />
                          ))}
                        </div>
                        <button
                          type="button"
                          className="news-nav-btn"
                          aria-label="Noticia anterior"
                          onClick={() => setCurrentNewsIdx(prev => (prev === 0 ? noticias.length - 1 : prev - 1))}
                        >
                          ←
                        </button>
                        <button
                          type="button"
                          className="news-nav-btn"
                          aria-label="Siguiente noticia"
                          onClick={() => setCurrentNewsIdx(prev => (prev === noticias.length - 1 ? 0 : prev + 1))}
                        >
                          →
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => setNewsCollapsed(true)}
                      style={{ background: "none", border: "none", color: "var(--text-light)", fontSize: 11.5, fontWeight: 700, cursor: "pointer", padding: "3px 6px", borderRadius: 6, fontFamily: "inherit" }}
                    >
                      Ocultar ▲
                    </button>
                  </div>
                </div>

                <div className="news-banner-body">
                  {n.imagenUrl && (
                    <div className="news-banner-thumb">
                      <img src={n.imagenUrl} alt={n.titulo} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    </div>
                  )}

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap", marginBottom: 4 }}>
                      <div style={{ fontSize: 15.5, fontWeight: 800, color: "var(--text-dark)", lineHeight: 1.3 }}>{n.titulo}</div>
                      <span style={{ fontSize: 11.5, color: "var(--text-light)", fontWeight: 600, flexShrink: 0 }}>🗓️ {formatFechaExacta(n.createdAt)}</span>
                    </div>
                    <p className="news-preview-clamp">{n.contenido}</p>
                  </div>

                  <div className="news-banner-actions">
                    {n.link && (
                      <a
                        href={n.link.startsWith("http") ? n.link : `https://${n.link}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-blue"
                        style={{ fontSize: 12.5, padding: "8px 14px", textDecoration: "none", borderRadius: 10 }}
                      >
                        📲 Canal de Difusión
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => setExpandedNews(n)}
                      className="btn btn-ghost"
                      style={{ fontSize: 12.5, padding: "8px 14px", borderRadius: 10 }}
                    >
                      🔍 Leer completo
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* BANNER compacto "¿No encuentras a tu profe?" */}
      <div className="home-container" style={{ marginTop: 14 }}>
        <div className="add-banner hero-grid-pattern" style={{ marginBottom: 0, padding: "14px 20px", borderRadius: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, flex: 1 }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: "rgba(255,255,255,0.16)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 21, flexShrink: 0, border: "1px solid rgba(255,255,255,0.2)" }}>
              👨‍🏫
            </div>
            <div>
              <div style={{ color: "#fff", fontWeight: 800, fontSize: 15, marginBottom: 1 }}>¿No encuentras a tu profesor?</div>
              <div style={{ color: "rgba(255,255,255,.84)", fontSize: 13, fontWeight: 500 }}>Agrégalo en segundos o súmale un curso para ayudar a toda la UCSUR.</div>
            </div>
          </div>
          <button type="button" className="btn-cta promo-banner-btn" style={{ fontSize: 13, padding: "10px 18px", borderRadius: 11 }} onClick={() => navigate("agregar")}>
            ➕ Agregar Profesor
          </button>
        </div>
      </div>

      <div className="home-container" style={{ marginTop: 22, paddingBottom: 86 }}>
        {/* Carrusel de Nuevos Profesores */}
        {isSearchEmpty && profesoresNuevos.length > 0 && (
          <div style={{ marginBottom: 28 }}>
            <h3 style={{ fontSize: 16, fontWeight: 800, color: "var(--text-dark)", display: "flex", alignItems: "center", gap: 8, margin: "0 0 12px 0" }}>
              <span>✨</span> Recién agregados <span style={{ color: "var(--text-light)", fontSize: 12.5, fontWeight: 600 }}>(¡Sé el primero en calificarlos!)</span>
            </h3>
            <div className="custom-scrollbar" style={{ display: "flex", gap: 14, overflowX: "auto", paddingBottom: 12, scrollSnapType: "x mandatory" }}>
              {profesoresNuevos.map(p => {
                const accent = FAC_COLOR[p.facultad] || B;
                return (
                  <Link
                    key={p.id}
                    to={`/profesor/${p.id}`}
                    className="card card-hover fade-in"
                    style={{ width: 280, flexShrink: 0, padding: "16px", display: "flex", flexDirection: "column", gap: 11, textDecoration: "none", scrollSnapAlign: "start", position: "relative", overflow: "hidden" }}
                  >
                    <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: accent }} />
                    <div style={{ display: "flex", alignItems: "center", gap: 12, paddingTop: 2 }}>
                      <Avatar name={p.nombre} fac={p.facultad} size={46} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 800, fontSize: 14.5, color: "var(--text-dark)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.nombre}</div>
                        <div style={{ fontSize: 11.5, color: "var(--text-muted)", marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", display: "flex", alignItems: "center", gap: 5 }}>
                          <span style={{ width: 6, height: 6, borderRadius: "50%", background: accent, flexShrink: 0 }} />
                          <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{p.facultad}</span>
                        </div>
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {(p.cursos || []).slice(0, 2).map(c => (
                        <span key={c} className="badge-course" title={c}>
                          <span>📚</span>
                          <span className="badge-course-text">{c}</span>
                        </span>
                      ))}
                      {(p.cursos || []).length > 2 && (
                        <span className="badge-more">
                          +{p.cursos.length - 2}
                        </span>
                      )}
                    </div>
                    <div style={{ marginTop: "auto", paddingTop: 10, borderTop: "1px solid var(--border-color)", textAlign: "center" }}>
                      <span style={{ color: "var(--primary-blue)", fontSize: 12.5, fontWeight: 800 }}>Dejar primera reseña →</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {/* Contador de resultados cuando se busca, filtra o ve guardados */}
        {!loading && (!isSearchEmpty || sortBy !== "aleatorio") && (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: onlySaved ? 10 : 14, flexWrap: "wrap", gap: 8 }}>
            <span style={{ fontSize: 13.5, fontWeight: 700, color: "var(--text-muted)" }}>
              {onlySaved ? "🔖 En tu lista de guardados: " : "Mostrando "}
              <strong style={{ color: "var(--text-dark)" }}>{filtered.length}</strong> profesor{filtered.length === 1 ? "" : "es"}
            </span>
            {onlySaved && (
              <button className="btn btn-ghost" style={{ padding: "5px 12px", fontSize: 12 }} onClick={() => setOnlySaved(false)}>
                Ver todos los profesores
              </button>
            )}
          </div>
        )}

        {onlySaved && (
          <div
            className="fade-in"
            style={{
              marginBottom: 16,
              padding: "11px 15px",
              borderRadius: 13,
              background: "var(--surface-subtle)",
              border: "1px solid var(--border-color)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 8,
              fontSize: 12.5,
              color: "var(--text-muted)",
              fontWeight: 600
            }}
          >
            <span>🔒 Tus favoritos se guardan localmente en este dispositivo (100% anónimo, sin cuenta).</span>
          </div>
        )}

        {/* Lista Principal */}
        <div className="prof-grid">
          {loading && <SkeletonCard count={6} />}
          {!loading && filtered.length === 0 && (
            <div className="card" style={{ padding: "52px 24px", textAlign: "center", gridColumn: "1 / -1" }}>
              <div style={{ fontSize: 48, marginBottom: 12 }}>{onlySaved ? "🔖" : "🔍"}</div>
              <div style={{ color: "var(--text-dark)", fontSize: 17.5, fontWeight: 800, marginBottom: 6 }}>
                {onlySaved ? "No tienes profesores guardados con estos filtros" : "No encontramos resultados"}
              </div>
              <div style={{ color: "var(--text-muted)", fontSize: 14, marginBottom: 24, fontWeight: 500 }}>
                {onlySaved
                  ? "Entra al perfil de cualquier profesor y presiona 'Guardar profe' para compararlo antes de tu matrícula."
                  : "Intenta con otro nombre o agrega al profesor si aún no está registrado."}
              </div>
              <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
                <button className="btn btn-ghost" onClick={() => { setBusqueda(""); setFacFiltro("Todas"); setSedeFiltro([]); setOnlySaved(false); }}>
                  Limpiar filtros
                </button>
                {!onlySaved && (
                  <button className="btn btn-orange" onClick={() => navigate("agregar")}>➕ Agregar profesor nuevo</button>
                )}
              </div>
            </div>
          )}

          {filtered.slice(0, visibleCount).map((p, i) => {
            const accent = FAC_COLOR[p.facultad] || B;
            const isTopBadge = (p.rating || 0) >= 4.5 && (p.totalReseñas || 0) >= 5;
            const sedesList = p.sedes || [p.sede].filter(Boolean);
            const facsList = p.facultades?.slice(0, 2) || [p.facultad].filter(Boolean);

            return (
              <Fragment key={p.id}>
                {i === 6 && !onlySaved && (
                  <div
                    className="card whatsapp-cta fade-in"
                    style={{
                      backgroundColor: BD,
                      backgroundImage: `linear-gradient(rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(135deg, ${B}, ${BD})`,
                      backgroundSize: "26px 26px, 26px 26px, 100% 100%",
                      border: "1px solid rgba(255,255,255,0.14)"
                    }}
                  >
                    <div>
                      <div style={{ color: "#fff", fontWeight: 800, fontSize: 17, marginBottom: 4 }}>¿Tus amigos andan perdidos con la matrícula?</div>
                      <div style={{ color: "rgba(255,255,255,0.86)", fontSize: 13.5, fontWeight: 500 }}>¡Pásales el link de la página y sálvales el ciclo!</div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-whatsapp promo-banner-btn"
                      onClick={(e) => {
                        e.preventDefault();
                        const text = "Mira las reseñas de los profes antes de matricularte y salva tu ciclo 🚀 👉 " + window.location.origin;
                        window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, "_blank");
                      }}
                    >
                      <WhatsAppIcon />
                      <span>Compartir en WhatsApp</span>
                    </button>
                  </div>
                )}

                {i === 12 && !onlySaved && (
                  <div
                    className="card whatsapp-cta fade-in"
                    style={{
                      backgroundColor: OR,
                      backgroundImage: `linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(135deg, ${OR}, #d96518)`,
                      backgroundSize: "26px 26px, 26px 26px, 100% 100%",
                      border: "1px solid rgba(255,255,255,0.18)"
                    }}
                  >
                    <div>
                      <div style={{ color: "#fff", fontWeight: 800, fontSize: 17, marginBottom: 4 }}>Ayuda a que la comunidad crezca 🌱</div>
                      <div style={{ color: "rgba(255,255,255,0.92)", fontSize: 13.5, fontWeight: 500 }}>Mientras más personas califiquen, ¡mejores referencias tendremos todos!</div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-whatsapp promo-banner-btn"
                      onClick={(e) => {
                        e.preventDefault();
                        const text = "Únete a la comunidad y revisa qué profes valen la pena en UCSUR 🌱 👉 " + window.location.origin;
                        window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, "_blank");
                      }}
                    >
                      <WhatsAppIcon />
                      <span>Recomendar página</span>
                    </button>
                  </div>
                )}

                <Link
                  to={`/profesor/${p.id}`}
                  className="card card-hover prof-card fade-in"
                  style={{
                    animationDelay: `${Math.min(i, 10) * 0.025}s`
                  }}
                >
                  {/* Barra de acento superior sutil por facultad */}
                  <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: `linear-gradient(90deg, ${accent}, ${accent}40)` }} />

                  {/* Fila Superior: Avatar, Nombre/Facultad, Rating */}
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 13 }}>
                    <Avatar name={p.nombre} fac={p.facultad} size={48} />

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", marginBottom: 4 }}>
                        <span style={{ fontWeight: 800, fontSize: 15.5, color: "var(--text-dark)", lineHeight: 1.25 }}>
                          {p.nombre}
                        </span>
                        {isTopBadge && (
                          <span style={{ fontSize: 10, fontWeight: 800, background: "rgba(245, 158, 11, 0.16)", color: "#d97706", border: "1px solid rgba(245, 158, 11, 0.3)", padding: "1.5px 6px", borderRadius: 6 }}>
                            🏆 TOP
                          </span>
                        )}
                      </div>

                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                        {facsList.map(f => {
                          const fAccent = FAC_COLOR[f] || B;
                          return (
                            <span
                              key={f}
                              style={{
                                fontSize: 11.5,
                                fontWeight: 700,
                                color: "var(--text-medium)",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 5,
                                lineHeight: 1.3
                              }}
                            >
                              <span style={{ width: 6, height: 6, borderRadius: "50%", background: fAccent, flexShrink: 0 }} />
                              <span>{FAC_EMOJI[f] || ""} {f}</span>
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 5, flexShrink: 0 }}>
                      <RatingChip r={p.rating} />
                      <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                        <Stars value={p.rating} size={12} gap={1.5} />
                        <span className="tabular-nums" style={{ fontSize: 11, color: "var(--text-light)", fontWeight: 700 }}>
                          ({p.totalReseñas || 0})
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Fila Inferior: Sedes & Cursos */}
                  <div className="prof-card-divider">
                    {sedesList.map(s => (
                      <span
                        key={s}
                        className="badge-sede"
                        style={{
                          background: `${sedeColors[s] || B}14`,
                          color: sedeColors[s] || "var(--primary-blue)",
                          border: `1px solid ${sedeColors[s] || B}28`
                        }}
                      >
                        📍 {s}
                      </span>
                    ))}
                    {(p.cursos || []).slice(0, 3).map(c => (
                      <span
                        key={c}
                        className="badge-course"
                        title={c}
                      >
                        <span>📚</span>
                        <span className="badge-course-text">{c}</span>
                      </span>
                    ))}
                    {(p.cursos || []).length > 3 && (
                      <span className="badge-more">
                        +{p.cursos.length - 3} más
                      </span>
                    )}
                    {(!p.cursos || p.cursos.length === 0) && sedesList.length === 0 && (
                      <span style={{ fontSize: 11.5, color: "var(--text-light)", fontWeight: 600 }}>Sin cursos asignados aún</span>
                    )}
                  </div>
                </Link>
              </Fragment>
            );
          })}
        </div>

        {visibleCount < filtered.length && (
          <div style={{ textAlign: "center", marginTop: 32 }}>
            <button
              className="btn btn-blue"
              style={{ padding: "13px 28px", fontSize: 14.5, fontWeight: 800, borderRadius: 999 }}
              onClick={() => setVisibleCount(v => v + 15)}
            >
              ⬇️ Mostrar más profesores ({filtered.length - visibleCount} restantes)
            </button>
          </div>
        )}
      </div>

      {/* Modal Manual para Agrandar Noticia */}
      {expandedNews && createPortal(
        <div onClick={() => setExpandedNews(null)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.72)", backdropFilter: "blur(6px)", zIndex: 99999, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div onClick={e => e.stopPropagation()} className="card fade-in" style={{ maxWidth: 550, width: "100%", maxHeight: "90vh", position: "relative", overflowY: "auto", background: "var(--card-bg)" }}>
            <button
              onClick={() => setExpandedNews(null)}
              aria-label="Cerrar noticia"
              style={{ position: "absolute", top: 12, right: 12, background: "rgba(0,0,0,0.65)", color: "white", border: "none", width: 32, height: 32, borderRadius: "50%", cursor: "pointer", fontSize: 15, display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 }}
            >
              ✕
            </button>

            {expandedNews.imagenUrl && (
              <img
                src={expandedNews.imagenUrl}
                alt={expandedNews.titulo}
                onError={(e) => { e.target.style.display = "none"; }}
                style={{ width: "100%", height: 240, objectFit: "cover", display: "block", borderTopLeftRadius: 16, borderTopRightRadius: 16 }}
              />
            )}
            <div style={{ padding: 24 }}>
              <h3 style={{ fontSize: 22, fontWeight: 800, color: "var(--text-dark)", marginBottom: 8, lineHeight: 1.3 }}>{expandedNews.titulo}</h3>
              <div style={{ fontSize: 12.5, color: "var(--text-light)", marginBottom: 18, fontWeight: 600 }}>🗓️ {formatFechaExacta(expandedNews.createdAt)}</div>
              <p style={{ fontSize: 15, color: "var(--text-muted)", lineHeight: 1.7, whiteSpace: "pre-wrap", marginBottom: 24 }}>{expandedNews.contenido}</p>

              {expandedNews.link && (
                <a href={expandedNews.link.startsWith("http") ? expandedNews.link : `https://${expandedNews.link}`} target="_blank" rel="noopener noreferrer" className="btn btn-blue" style={{ display: "flex", width: "100%", padding: "14px", textDecoration: "none", marginBottom: 12, fontSize: 14.5 }}>
                  📲 Únete al Canal de Difusión
                </a>
              )}

              <button className="btn btn-ghost" onClick={() => setExpandedNews(null)} style={{ width: "100%", padding: "12px", fontWeight: 800 }}>Cerrar</button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
};
