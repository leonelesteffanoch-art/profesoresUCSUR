import { useState, useEffect, useRef, useMemo, useDeferredValue, Fragment } from "react";
import { createPortal } from "react-dom";
import { SeoHead } from "../components/SEO/SeoHead.jsx";
import { FACULTADES, FAC_COLOR, FAC_EMOJI, B, OR, SEDES } from "../constants.js";
import { Link } from "react-router-dom";
import { Avatar } from "../components/UI/Avatar.jsx";
import { RatingChip } from "../components/UI/RatingChip.jsx";
import { Stars } from "../components/UI/Stars.jsx";
import { AnimatedCounter } from "../components/UI/AnimatedCounter.jsx";
import { SkeletonCard } from "../components/UI/SkeletonCard.jsx";
import {
  SearchIcon,
  SlidersIcon,
  UsersIcon,
  MessageIcon,
  BuildingIcon,
  BallotIcon,
  TrophyIcon,
  PlusIcon,
  ArrowDownIcon,
  PinIcon,
  BookIcon,
  CrownIcon,
  WhatsAppIcon,
  CandleIcon,
} from "../components/UI/Icons.jsx";
import { formatFechaExacta, normalizeText, safeExternalHref, toMillis } from "../utils/helpers.js";

export const Home = ({
  tituloInicio = { lead: "¿Qué profesor", accent: "te tocó este ciclo?" },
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
  solicitudesCount = 0,
  savedIds = []
}) => {
  const [currentNewsIdx, setCurrentNewsIdx] = useState(0);
  const [newsHovered, setNewsHovered] = useState(false);
  const [touchStartX, setTouchStartX] = useState(null);
  const [expandedNews, setExpandedNews] = useState(null);
  const [newsCollapsed, setNewsCollapsed] = useState(false);
  const [nowMs] = useState(() => Date.now());
  const [showFilters, setShowFilters] = useState(false);
  const [onlySavedState, setOnlySaved] = useState(false);
  const onlySaved = onlySavedState && savedIds.length > 0;
  const filterKey = `${busqueda}|${facFiltro}|${sedeFiltro.join(",")}|${sortBy}|${onlySaved}`;
  const [pagination, setPagination] = useState({ key: filterKey, count: 15 });
  const visibleCount = pagination.key === filterKey ? pagination.count : 15;
  const searchBarRef = useRef(null);

  const noticiasInicio = useMemo(
    () => (noticias || []).filter(n => n.autorTipo !== "comunidad"),
    [noticias]
  );

  // Autoplay para avisos principales del inicio
  useEffect(() => {
    if (noticiasInicio.length <= 1 || newsHovered) return;
    const interval = setInterval(() => {
      setCurrentNewsIdx(prev => (prev >= noticiasInicio.length - 1 ? 0 : prev + 1));
    }, 5000);
    return () => clearInterval(interval);
  }, [noticiasInicio.length, newsHovered]);

  const deferredBusqueda = useDeferredValue(busqueda);

  const filtered = useMemo(() => {
    const q = normalizeText(deferredBusqueda);
    return profesores
      .filter(p => !onlySaved || savedIds.includes(p.id))
      .filter(p => !q || (p._searchText ? p._searchText.includes(q) : (normalizeText(p.nombre).includes(q) || p.cursos?.some(c => normalizeText(c).includes(q)))))
      .filter(p => facFiltro === "Todas" || p.facultades?.includes(facFiltro))
      .filter(p => sedeFiltro.length === 0 || p.sedes?.some(s => sedeFiltro.includes(s)))
      .sort((a, b) => {
        if (sortBy === "alfabetico") return a.nombre.localeCompare(b.nombre);
        if (sortBy === "aleatorio") return (b._randomOrder || 0) - (a._randomOrder || 0);
        if (sortBy === "rating") return (b.rating || 0) - (a.rating || 0);
        return (b.totalReseñas || 0) - (a.totalReseñas || 0);
      });
  }, [profesores, onlySaved, savedIds, deferredBusqueda, facFiltro, sedeFiltro, sortBy]);

  const totalResenas = useMemo(
    () => profesores.reduce((t, p) => t + (p.totalReseñas || 0), 0),
    [profesores]
  );
  const activeFilterCount = (facFiltro !== "Todas" ? 1 : 0) + sedeFiltro.length + (onlySaved ? 1 : 0);
  const isSearchEmpty = !busqueda && activeFilterCount === 0;

  const sedeColors = { "Villa": "#2563EB", "Norte": "#059669", "Aramburú": "#D97706", "Ate": "#7C3AED" };
  const sedeTokens = {
    "Villa": { color: "var(--sede-villa)", bg: "var(--sede-villa-bg)", border: "var(--sede-villa-border)" },
    "Norte": { color: "var(--sede-norte)", bg: "var(--sede-norte-bg)", border: "var(--sede-norte-border)" },
    "Aramburú": { color: "var(--sede-aramburu)", bg: "var(--sede-aramburu-bg)", border: "var(--sede-aramburu-border)" },
    "Ate": { color: "var(--sede-ate)", bg: "var(--sede-ate-bg)", border: "var(--sede-ate-border)" },
  };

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
      <SeoHead routeKey="home" />
      {/* Hero Full Bleed */}
      <section className="hero-fullbleed" aria-label="Bienvenida y búsqueda principal">
        <div className="hero-orb hero-orb--cyan" aria-hidden="true" />
        <div className="hero-orb hero-orb--orange" aria-hidden="true" />
        <div className="hero-orb hero-orb--indigo" aria-hidden="true" />
        <div className="hero-mesh-grid" aria-hidden="true" />
        <div className="hero-noise-overlay" aria-hidden="true" />
        <div className="hero-bottom-beam" aria-hidden="true" />

        <div className="hero-content">
          <div className="hero-eyebrow" style={{ textAlign: "center", maxWidth: "100%" }}>
            <span className="hero-eyebrow-dot" aria-hidden="true" />
            <span>Uso exclusivo para alumnos de la Científica del Sur</span>
          </div>

          <h1 className="hero-title">
            {tituloInicio.lead}{" "}
            <span className="hero-title-accent">{tituloInicio.accent}</span>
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
                placeholder="Buscar profesor o curso..."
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

          {/* Animated Telemetry bar */}
          <div className="telemetry-strip" style={{ maxWidth: 740, margin: "0 auto" }} role="list" aria-label="Estadísticas de la plataforma">
            {[
              { id: "profesores", n: profesores.length, l: "profesores", icon: <UsersIcon size={15} />, valClass: "telemetry-val--cyan", accent: "#38bdf8" },
              { id: "resenas", n: totalResenas, l: "reseñas", icon: <MessageIcon size={15} />, valClass: "telemetry-val--pink", accent: "#fb923c" },
              { id: "facultades", n: FACULTADES.length - 1, l: "facultades", icon: <BuildingIcon size={15} />, valClass: "telemetry-val--violet", accent: "#c084fc" },
              { id: "solicitudes", n: solicitudesCount, l: "secciones pedidas", icon: <BallotIcon size={15} />, valClass: "telemetry-val--green", accent: "#4ade80" }
            ].map((s, idx) => (
              <Fragment key={s.l}>
                {idx > 0 && <div className="telemetry-sep" aria-hidden="true" />}
                <button
                  type="button"
                  role="listitem"
                  className="telemetry-item"
                  onClick={() => handleStatClick(s.id)}
                >
                  <div className="telemetry-val-row">
                    <span style={{ color: s.accent, display: "inline-flex", alignItems: "center" }}>{s.icon}</span>
                    <span className={`telemetry-val tabular-nums ${s.valClass}`}>
                      <AnimatedCounter end={s.n} duration={1100} />
                    </span>
                  </div>
                  <span className="telemetry-lbl">{s.l}</span>
                </button>
              </Fragment>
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
                <span className="filter-section-label" style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <BuildingIcon size={12} />
                  <span>Facultad</span>
                </span>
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
                <span className="filter-section-label" style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <PinIcon size={12} />
                  <span>Sede (puedes elegir varias)</span>
                </span>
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
                    onClick={() => setOnlySaved(!onlySaved)}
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

      {/* Feed de Avisos Principales (solo Admin) */}
      {noticiasInicio.length > 0 && (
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
            if (diff > 50) setCurrentNewsIdx(prev => (prev >= noticiasInicio.length - 1 ? 0 : prev + 1));
            else if (diff < -50) setCurrentNewsIdx(prev => (prev <= 0 ? noticiasInicio.length - 1 : prev - 1));
            setTouchStartX(null);
          }}
        >
          {(() => {
            const safeIdx = currentNewsIdx % noticiasInicio.length;
            const n = noticiasInicio[safeIdx];
            if (!n) return null;
            const isNew = n.createdAt && (nowMs - toMillis(n.createdAt)) < 3 * 24 * 60 * 60 * 1000;

            if (newsCollapsed) {
              return (
                <div className="card news-collapsed-card fade-in">
                  <div className="news-collapsed-top">
                    <div className="news-collapsed-meta">
                      <span className="news-collapsed-kicker">
                        <span aria-hidden="true">📢</span>
                        <span>Novedades</span>
                      </span>
                      {isNew && (
                        <span className="news-new-pill">NUEVO</span>
                      )}
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost news-collapsed-btn"
                      onClick={() => setNewsCollapsed(false)}
                    >
                      <span>Ver aviso</span>
                      <span aria-hidden="true">▼</span>
                    </button>
                  </div>
                  <div className="news-collapsed-title">{n.titulo}</div>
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
                    {noticiasInicio.length > 1 && (
                      <>
                        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                          {noticiasInicio.map((_, idx) => (
                            <button
                              key={idx}
                              type="button"
                              aria-label={`Ir a novedad ${idx + 1}`}
                              onClick={() => setCurrentNewsIdx(idx)}
                              style={{
                                border: "none",
                                padding: 0,
                                width: safeIdx === idx ? 18 : 7,
                                height: 7,
                                borderRadius: 4,
                                background: safeIdx === idx ? "var(--primary-blue)" : "var(--border-strong)",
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
                          onClick={() => setCurrentNewsIdx(prev => (prev <= 0 ? noticiasInicio.length - 1 : prev - 1))}
                        >
                          ←
                        </button>
                        <button
                          type="button"
                          className="news-nav-btn"
                          aria-label="Siguiente noticia"
                          onClick={() => setCurrentNewsIdx(prev => (prev >= noticiasInicio.length - 1 ? 0 : prev + 1))}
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
                    <div className="news-banner-title-row">
                      <div className="news-banner-title">{n.titulo}</div>
                      <span style={{ fontSize: 11.5, color: "var(--text-light)", fontWeight: 600, flexShrink: 0 }}>🗓️ {formatFechaExacta(n.createdAt)}</span>
                    </div>
                    <p className="news-preview-clamp">{n.contenido}</p>
                  </div>

                  <div className="news-banner-actions">
                    {safeExternalHref(n.link) && (
                      <a
                        href={safeExternalHref(n.link)}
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
      <div className="home-container" style={{ marginTop: 18 }}>
        <div className="add-banner hero-grid-pattern" style={{ marginBottom: 0, padding: "18px 24px", borderRadius: 22 }}>
          <div className="page-hero-beam" aria-hidden="true" />
          <div style={{ display: "flex", alignItems: "center", gap: 14, flex: 1, position: "relative", zIndex: 1 }}>
            <div style={{ width: 44, height: 44, borderRadius: 14, background: "linear-gradient(135deg, rgba(56, 189, 248, 0.18), rgba(249, 115, 22, 0.18))", display: "flex", alignItems: "center", justifyContent: "center", color: "#fde68a", flexShrink: 0, border: "1px solid rgba(255,255,255,0.22)" }}>
              <UsersIcon size={20} />
            </div>
            <div>
              <div className="section-kicker" style={{ color: "#7dd3fc", marginBottom: 3 }}>GUÍA COLABORATIVA // UCSUR</div>
              <div style={{ fontFamily: "var(--font-display)", color: "#fff", fontWeight: 700, fontSize: 16, marginBottom: 2 }}>¿No encuentras a tu profesor?</div>
              <div style={{ color: "rgba(203, 213, 225, 0.88)", fontSize: 13, fontWeight: 500 }}>Agrégalo en segundos o súmale un curso para ayudar a toda la UCSUR.</div>
            </div>
          </div>
          <button type="button" className="btn-cta promo-banner-btn" style={{ fontSize: 13.5, padding: "11px 18px", borderRadius: 12, display: "inline-flex", alignItems: "center", gap: 7, position: "relative", zIndex: 1 }} onClick={() => navigate("agregar")}>
            <PlusIcon size={15} />
            <span>Agregar Profesor</span>
          </button>
        </div>
      </div>

      <div className="home-container" style={{ marginTop: 26, paddingBottom: 86 }}>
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
                  <button className="btn btn-orange" onClick={() => navigate("agregar")}>
                    <PlusIcon size={15} />
                    <span>Agregar profesor nuevo</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {filtered.slice(0, visibleCount).map((p, i) => {
            const accent = FAC_COLOR[p.facultad] || B;
            const isMemorial = Boolean(p.enMemoria);
            const isTopBadge = !isMemorial && (p.rating || 0) >= 4.5 && (p.totalReseñas || 0) >= 5;
            const sedesList = p.sedes || [p.sede].filter(Boolean);
            const facsList = p.facultades?.slice(0, 2) || [p.facultad].filter(Boolean);

            return (
              <Fragment key={p.id}>
                {i === 6 && !onlySaved && (
                  <div
                    className="card whatsapp-cta fade-in"
                    style={{
                      position: "relative",
                      overflow: "hidden",
                      borderRadius: 22,
                      backgroundColor: "#030712",
                      backgroundImage: `radial-gradient(ellipse 65% 90% at 88% 20%, rgba(56, 189, 248, 0.24) 0%, transparent 62%), radial-gradient(ellipse 50% 80% at 15% 90%, rgba(168, 85, 247, 0.18) 0%, transparent 62%), linear-gradient(rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(150deg, #030712, #071330 60%, #091d3e)`,
                      backgroundSize: "100% 100%, 100% 100%, 34px 34px, 34px 34px, 100% 100%",
                      border: "1px solid rgba(255,255,255,0.16)"
                    }}
                  >
                    <div className="prof-card-accent-bar" style={{ background: "var(--spectrum-bar)" }} />
                    <div style={{ position: "relative", zIndex: 1 }}>
                      <div className="section-kicker" style={{ color: "#38bdf8", marginBottom: 4 }}>COMUNIDAD // MATRÍCULA</div>
                      <div style={{ fontFamily: "var(--font-display)", color: "#fff", fontWeight: 700, fontSize: 18, marginBottom: 4 }}>¿Tus amigos andan perdidos con la matrícula?</div>
                      <div style={{ color: "rgba(203,213,225,0.9)", fontSize: 13.5, fontWeight: 500 }}>¡Pásales el link de la página y sálvales el ciclo!</div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-whatsapp promo-banner-btn"
                      style={{ position: "relative", zIndex: 1 }}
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
                      position: "relative",
                      overflow: "hidden",
                      borderRadius: 22,
                      backgroundColor: "#0b1024",
                      backgroundImage: `radial-gradient(ellipse 65% 90% at 88% 20%, rgba(251, 146, 60, 0.34) 0%, transparent 60%), radial-gradient(ellipse 55% 80% at 15% 85%, rgba(236, 72, 153, 0.22) 0%, transparent 62%), linear-gradient(rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(135deg, #1b0b08, #7c2d12 52%, #c2410c)`,
                      backgroundSize: "100% 100%, 100% 100%, 34px 34px, 34px 34px, 100% 100%",
                      border: "1px solid rgba(251, 146, 60, 0.32)"
                    }}
                  >
                    <div className="prof-card-accent-bar" style={{ background: "linear-gradient(90deg, #fb923c, #ec4899, #fde68a)" }} />
                    <div style={{ position: "relative", zIndex: 1 }}>
                      <div className="section-kicker" style={{ color: "#fde68a", marginBottom: 4 }}>CRECE LA GUÍA // UCSUR</div>
                      <div style={{ fontFamily: "var(--font-display)", color: "#fff", fontWeight: 700, fontSize: 18, marginBottom: 4 }}>Ayuda a que la comunidad crezca</div>
                      <div style={{ color: "rgba(255,255,255,0.92)", fontSize: 13.5, fontWeight: 500 }}>Mientras más personas califiquen, ¡mejores referencias tendremos todos!</div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-whatsapp promo-banner-btn"
                      style={{ position: "relative", zIndex: 1 }}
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
                  className={`card card-hover prof-card${isMemorial ? " prof-card--memorial" : ""}`}
                  style={{ "--prof-accent": accent }}
                >
                  {/* Barra y halo de acento superior por facultad */}
                  <div
                    className="prof-card-accent-bar"
                    style={{
                      background: isMemorial
                        ? "linear-gradient(90deg, #f59e0b 0%, #f97316 32%, #ec4899 66%, #6366f1 100%)"
                        : `linear-gradient(90deg, ${accent}, ${accent}45)`
                    }}
                  />
                  <div className="prof-card-glow" style={{ background: `radial-gradient(circle, ${accent} 0%, transparent 70%)` }} aria-hidden="true" />

                  {/* Fila Superior: Avatar, Nombre/Facultad, Rating */}
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 13, position: "relative", zIndex: 1 }}>
                    <Avatar name={p.nombre} fac={p.facultad} size={48} />

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap", marginBottom: 5 }}>
                        <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 16, color: "var(--text-dark)", lineHeight: 1.24 }}>
                          {p.nombre}
                        </span>
                        {isMemorial && (
                          <span className="memorial-pill" style={{ fontSize: 10, padding: "2px 7px" }}>
                            <CandleIcon size={11} lit />
                            <span>En memoria</span>
                          </span>
                        )}
                        {isTopBadge && (
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 700, background: "rgba(245, 158, 11, 0.16)", color: "var(--amber-text)", border: "1px solid rgba(245, 158, 11, 0.35)", padding: "2px 7px", borderRadius: 6 }}>
                            <CrownIcon size={11} />
                            TOP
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
                                fontSize: 12,
                                fontWeight: 600,
                                color: "var(--text-muted)",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 5,
                                lineHeight: 1.35
                              }}
                            >
                              <span style={{ width: 6.5, height: 6.5, borderRadius: "50%", background: fAccent, flexShrink: 0 }} />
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
                        <span className="font-mono tabular-nums" style={{ fontSize: 11, color: "var(--text-light)", fontWeight: 600 }}>
                          ({p.totalReseñas || 0})
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Fila Inferior: Sedes & Cursos */}
                  <div className="prof-card-divider" style={{ position: "relative", zIndex: 1 }}>
                    {sedesList.map(s => {
                      const st = sedeTokens[s] || { color: "var(--blue-text)", bg: "var(--light-blue)", border: "rgba(59, 130, 246, 0.28)" };
                      return (
                        <span
                          key={s}
                          className="badge-sede"
                          style={{
                            background: st.bg,
                            color: st.color,
                            border: `1px solid ${st.border}`
                          }}
                        >
                          <PinIcon size={11} />
                          <span>{s}</span>
                        </span>
                      );
                    })}
                    {(p.cursos || []).slice(0, 3).map(c => (
                      <span
                        key={c}
                        className="badge-course"
                        title={c}
                      >
                        <BookIcon size={11} style={{ color: "var(--text-light)" }} />
                        <span className="badge-course-text">{c}</span>
                      </span>
                    ))}
                    {(p.cursos || []).length > 3 && (
                      <span className="badge-more font-mono">
                        +{p.cursos.length - 3}
                      </span>
                    )}
                    {isMemorial && (p.velas || 0) > 0 && (
                      <span className="memorial-pill font-mono tabular-nums" style={{ fontSize: 11, padding: "3px 8px" }} title="Alumnos que encendieron una vela">
                        <CandleIcon size={11} lit />
                        <span>{p.velas}</span>
                      </span>
                    )}
                    {(!p.cursos || p.cursos.length === 0) && sedesList.length === 0 && (
                      <span style={{ fontSize: 12, color: "var(--text-light)", fontWeight: 600 }}>Sin cursos asignados aún</span>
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
              onClick={() => setPagination({ key: filterKey, count: visibleCount + 15 })}
            >
              <ArrowDownIcon size={16} />
              <span>Mostrar más profesores ({filtered.length - visibleCount} restantes)</span>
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

              {safeExternalHref(expandedNews.link) && (
                <a href={safeExternalHref(expandedNews.link)} target="_blank" rel="noopener noreferrer" className="btn btn-blue" style={{ display: "flex", width: "100%", padding: "14px", textDecoration: "none", marginBottom: 12, fontSize: 14.5 }}>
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
