import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { SeoHead } from "../components/SEO/SeoHead.jsx";
import { B, OR, SEDES, FACULTADES, FAC_EMOJI, FAC_COLOR } from "../constants.js";
import { Avatar } from "../components/UI/Avatar.jsx";
import { RatingChip } from "../components/UI/RatingChip.jsx";
import {
  TrophyIcon,
  FlameIcon,
  AlertTriangleIcon,
  BookIcon,
  CrownIcon,
  ArrowDownIcon,
  ArrowRightIcon,
  CloseIcon,
  CandleIcon,
  PinIcon,
  ShareIcon,
  InfoIcon,
  GemIcon,
  TargetIcon,
} from "../components/UI/Icons.jsx";
import { normalizeText, shortFaculty } from "../utils/helpers.js";

const SEDE_ACCENT = {
  Villa: "#3b82f6",
  Norte: "#10b981",
  Aramburú: "#f59e0b",
  Ate: "#8b5cf6",
};

const RANK_THEMES = {
  top: {
    eyebrow: "Salón de la Fama · Promedio Bayesiano",
    eyebrowColor: "#fde68a",
    titleLead: "Mejores Profesores",
    titleAccent: "UCSUR",
    subtitle:
      "Excelencia respaldada por la comunidad: combina la nota promedio con el volumen de reseñas para un ranking justo.",
    listHeading: "Del puesto #4 en adelante",
    rank1Pedestal: "#1 MVP",
    ringGradient: `linear-gradient(135deg, ${OR}, #fbbf24)`,
    ringShadow: "0 10px 26px rgba(245, 158, 11, 0.34)",
    emptyMsg: "No hay profesores con reseñas suficientes para este filtro.",
  },
  popular: {
    eyebrow: "Tendencia · Mayor conversación",
    eyebrowColor: "#fdba74",
    titleLead: "Los Más",
    titleAccent: "Comentados",
    subtitle:
      "Los docentes con mayor volumen de reseñas, debates y experiencias compartidas por estudiantes de la Científica.",
    listHeading: "Más docentes en tendencia",
    rank1Pedestal: "#1 VIRAL",
    ringGradient: "linear-gradient(135deg, #f97316, #ec4899)",
    ringShadow: "0 10px 26px rgba(236, 72, 153, 0.32)",
    emptyMsg: "No se encontraron profesores para este filtro.",
  },
  worst: {
    eyebrow: "Zona de Alerta · Modo Supervivencia",
    eyebrowColor: "#fca5a5",
    titleLead: "Peores Calificados",
    titleAccent: "UCSUR",
    subtitle:
      "Referencias clave antes de cerrar tu matrícula: revisa experiencias reales sobre exigencia, claridad y trato.",
    listHeading: "Continúa la zona de alerta",
    rank1Pedestal: "#1 ALERTA",
    ringGradient: "linear-gradient(135deg, #ef4444, #f59e0b)",
    ringShadow: "0 10px 26px rgba(239, 68, 68, 0.34)",
    emptyMsg: "No hay profesores con reseñas para este filtro.",
  },
};

function getShortName(nombre) {
  if (!nombre) return "";
  const parts = nombre.trim().split(/\s+/);
  return parts.slice(0, 2).join(" ");
}

function getRankTag(p, rankNum, mode) {
  const reviews = p.totalReseñas || 0;
  const rating = Number(p.rating || 0);
  if (mode === "top") {
    if (rating >= 4.95 && reviews >= 5) return "Invicto 5.0";
    if (rankNum === 1) return "MVP del Ranking";
    if (reviews >= 20) return "Leyenda UCSUR";
    if (reviews >= 10) return "Favorito";
    return "Top Seguro";
  }
  if (mode === "popular") {
    if (rankNum === 1) return "Más buscado";
    if (reviews >= 30) return "Viral UCSUR";
    if (reviews >= 15) return "Ultra comentado";
    return "En tendencia";
  }
  if (rankNum === 1) return "Alerta Máxima";
  if (rating <= 2.2) return "Supervivencia";
  if (rating <= 2.8) return "Reto Extremo";
  return "Revisar reseñas";
}

function getPodiumBadgeStyle(rankNum, mode) {
  if (mode === "top") {
    return {
      1: { bg: "rgba(245, 158, 11, 0.16)", color: "var(--amber-text)", border: "rgba(245, 158, 11, 0.44)" },
      2: { bg: "rgba(100, 116, 139, 0.14)", color: "var(--text-medium)", border: "rgba(148, 163, 184, 0.42)" },
      3: { bg: "rgba(180, 83, 9, 0.14)", color: "var(--orange-text)", border: "rgba(217, 119, 6, 0.38)" },
    }[rankNum];
  }
  if (mode === "popular") {
    return {
      1: { bg: "rgba(249, 115, 22, 0.16)", color: "var(--orange-text)", border: "rgba(249, 115, 22, 0.44)" },
      2: { bg: "rgba(168, 85, 247, 0.14)", color: "var(--sede-ate)", border: "rgba(168, 85, 247, 0.36)" },
      3: { bg: "rgba(59, 130, 246, 0.14)", color: "var(--blue-text)", border: "rgba(59, 130, 246, 0.36)" },
    }[rankNum];
  }
  return {
    1: { bg: "var(--danger-bg)", color: "var(--danger-text)", border: "var(--danger-border)" },
    2: { bg: "rgba(239, 68, 68, 0.12)", color: "var(--danger-text)", border: "rgba(239, 68, 68, 0.32)" },
    3: { bg: "var(--warn-bg)", color: "var(--warn-text)", border: "var(--warn-border)" },
  }[rankNum];
}

export const Ranking = ({
  profesores,
  rankTab,
  setRankTab,
  rankCursoFiltro: cursoFiltro,
  setRankCursoFiltro: setCursoFiltro,
  rankFacFiltro: facFiltroProp,
  setRankFacFiltro: setFacFiltroProp,
  rankSedeFiltro: sedeFiltroProp,
  setRankSedeFiltro: setSedeFiltroProp,
}) => {
  const [localFac, setLocalFac] = useState("Todas");
  const [localSede, setLocalSede] = useState("Todas");
  const [finderQuery, setFinderQuery] = useState("");
  const [showBayesInfo, setShowBayesInfo] = useState(false);

  const safeMode = rankTab === "popular" || rankTab === "worst" ? rankTab : "top";
  const theme = RANK_THEMES[safeMode];

  const facFiltro = facFiltroProp !== undefined ? facFiltroProp : localFac;
  const setFacFiltro = setFacFiltroProp || setLocalFac;
  const sedeFiltro = sedeFiltroProp !== undefined ? sedeFiltroProp : localSede;
  const setSedeFiltro = setSedeFiltroProp || setLocalSede;

  const filterKey = `${facFiltro}|${sedeFiltro}|${cursoFiltro}|${safeMode}`;
  const [pagination, setPagination] = useState({ key: filterKey, count: 16 });
  const visibleCount = pagination.key === filterKey ? pagination.count : 16;

  const todosLosCursos = useMemo(() => {
    const cursos = new Set();
    profesores
      .filter((p) => facFiltro === "Todas" || p.facultades?.includes(facFiltro))
      .filter((p) => {
        if (sedeFiltro === "Todas") return true;
        const sedes = Array.isArray(p.sedes) && p.sedes.length > 0 ? p.sedes : [p.sede].filter(Boolean);
        return sedes.includes(sedeFiltro);
      })
      .forEach((p) => p.cursos?.forEach((c) => cursos.add(c)));
    return Array.from(cursos).sort((a, b) => a.localeCompare(b));
  }, [profesores, facFiltro, sedeFiltro]);

  const effectiveCursoFiltro = !cursoFiltro || todosLosCursos.includes(cursoFiltro) ? cursoFiltro : "";

  const profesoresFiltrados = useMemo(() => {
    return profesores
      .filter((p) => facFiltro === "Todas" || p.facultades?.includes(facFiltro))
      .filter((p) => {
        if (sedeFiltro === "Todas") return true;
        const sedes = Array.isArray(p.sedes) && p.sedes.length > 0 ? p.sedes : [p.sede].filter(Boolean);
        return sedes.includes(sedeFiltro);
      })
      .filter((p) => !effectiveCursoFiltro || p.cursos?.includes(effectiveCursoFiltro));
  }, [profesores, facFiltro, sedeFiltro, effectiveCursoFiltro]);

  const { withR, top, worst, popular, maxR, avgAll, totalReviewsCount, joyaOculta, leaderInsight } = useMemo(() => {
    const withReviews = profesoresFiltrados.filter((p) => (p.totalReseñas || 0) > 0);
    const totalReviews = profesoresFiltrados.reduce((sum, p) => sum + (p.totalReseñas || 0), 0);
    const globalAvg = withReviews.length
      ? withReviews.reduce((sum, p) => sum + Number(p.rating || 0), 0) / withReviews.length
      : 0;
    const minConfidence = 3;
    const bayesianRating = (p) => {
      const v = p.totalReseñas || 0;
      return (v * Number(p.rating || 0) + minConfidence * globalAvg) / (v + minConfidence);
    };

    const sortedTop = [...withReviews].sort(
      (a, b) => bayesianRating(b) - bayesianRating(a) || (b.totalReseñas || 0) - (a.totalReseñas || 0)
    );
    const sortedWorst = [...withReviews.filter((p) => !p.enMemoria)].sort(
      (a, b) => bayesianRating(a) - bayesianRating(b) || (b.totalReseñas || 0) - (a.totalReseñas || 0)
    );
    const sortedPopular = [...profesoresFiltrados].sort(
      (a, b) => (b.totalReseñas || 0) - (a.totalReseñas || 0) || Number(b.rating || 0) - Number(a.rating || 0)
    );
    const maxReviews = Math.max(...profesoresFiltrados.map((p) => p.totalReseñas || 0), 1);

    // Joya Oculta: excelente rating con pocas reseñas (3–9, fallback 2–12)
    const gemStrict = withReviews
      .filter((p) => !p.enMemoria && Number(p.rating || 0) >= 4.6 && (p.totalReseñas || 0) >= 3 && (p.totalReseñas || 0) <= 9)
      .sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0) || (b.totalReseñas || 0) - (a.totalReseñas || 0))[0];
    const gemFallback = withReviews
      .filter((p) => !p.enMemoria && Number(p.rating || 0) >= 4.5 && (p.totalReseñas || 0) >= 2 && (p.totalReseñas || 0) <= 12)
      .sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0) || (b.totalReseñas || 0) - (a.totalReseñas || 0))[0];

    // Facultad Líder (si estamos en "Todas") o Curso más evaluado (si ya hay facultad seleccionada)
    let insight;
    if (facFiltro === "Todas") {
      const facStats = new Map();
      withReviews.forEach((p) => {
        const facs = Array.isArray(p.facultades) && p.facultades.length > 0 ? p.facultades : [p.facultad].filter(Boolean);
        facs.forEach((f) => {
          if (!facStats.has(f)) facStats.set(f, { sum: 0, count: 0, reviews: 0 });
          const entry = facStats.get(f);
          entry.sum += Number(p.rating || 0);
          entry.count += 1;
          entry.reviews += p.totalReseñas || 0;
        });
      });
      const bestFac = [...facStats.entries()]
        .filter(([, s]) => s.count >= 2)
        .map(([fac, s]) => ({ type: "fac", fac, avg: s.sum / s.count, count: s.count, reviews: s.reviews }))
        .sort((a, b) => b.avg - a.avg || b.reviews - a.reviews)[0];
      insight = bestFac || null;
    } else {
      const courseStats = new Map();
      profesoresFiltrados.forEach((p) => {
        (p.cursos || []).forEach((c) => {
          if (!courseStats.has(c)) courseStats.set(c, { profs: 0, reviews: 0 });
          const entry = courseStats.get(c);
          entry.profs += 1;
          entry.reviews += p.totalReseñas || 0;
        });
      });
      const topCourse = [...courseStats.entries()]
        .map(([curso, s]) => ({ type: "course", curso, profs: s.profs, reviews: s.reviews }))
        .sort((a, b) => b.reviews - a.reviews || b.profs - a.profs)[0];
      insight = topCourse || null;
    }

    return {
      withR: withReviews,
      top: sortedTop,
      worst: sortedWorst,
      popular: sortedPopular,
      maxR: maxReviews,
      avgAll: globalAvg,
      totalReviewsCount: totalReviews,
      joyaOculta: gemStrict || gemFallback || null,
      leaderInsight: insight,
    };
  }, [profesoresFiltrados, facFiltro]);

  const activeList = safeMode === "popular" ? popular : safeMode === "worst" ? worst : top;
  const podiumItems = activeList.slice(0, 3);
  const restItems = activeList.slice(3);

  const finderMatches = useMemo(() => {
    const q = normalizeText(finderQuery.trim());
    if (q.length < 2) return [];
    const hits = [];
    for (let i = 0; i < activeList.length; i += 1) {
      const p = activeList[i];
      const matchName = normalizeText(p.nombre).includes(q);
      const matchCourse = (p.cursos || []).some((c) => normalizeText(c).includes(q));
      if (matchName || matchCourse) {
        hits.push({
          prof: p,
          rank: i + 1,
          pct: Math.max(1, Math.ceil(((i + 1) / Math.max(activeList.length, 1)) * 100)),
        });
        if (hits.length >= 4) break;
      }
    }
    return hits;
  }, [finderQuery, activeList]);

  const hasFilters = facFiltro !== "Todas" || sedeFiltro !== "Todas" || Boolean(effectiveCursoFiltro);

  const handleShareTop3 = () => {
    if (podiumItems.length === 0) return;
    const modeTitle =
      safeMode === "top"
        ? "Mejores Profesores"
        : safeMode === "popular"
          ? "Profesores Más Comentados"
          : "Peores Calificados";
    const filterBits = [
      effectiveCursoFiltro || null,
      facFiltro !== "Todas" ? shortFaculty(facFiltro) : null,
      sedeFiltro !== "Todas" ? `Sede ${sedeFiltro}` : null,
    ].filter(Boolean);
    const scope = filterBits.length ? ` (${filterBits.join(" · ")})` : " UCSUR";
    const lines = podiumItems.map(
      (p, i) =>
        `#${i + 1} ${p.nombre} — ${Number(p.rating || 0).toFixed(1)}★ (${p.totalReseñas || 0} reseñas)`
    );
    const text = `${modeTitle}${scope} en ProfesoresUCSUR:\n${lines.join("\n")}\n\nMira el ranking completo: ${window.location.origin}/ranking`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  };

  const renderSubtitle = (p) => {
    const facColor = FAC_COLOR[p.facultad] || B;
    const sedes = Array.isArray(p.sedes) && p.sedes.length > 0 ? p.sedes : [p.sede].filter(Boolean);
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 3, marginTop: 4, minWidth: 0 }}>
        <div
          title={p.facultad}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            fontSize: 12,
            color: "var(--text-muted)",
            fontWeight: 600,
            minWidth: 0,
          }}
        >
          <span style={{ width: 7, height: 7, borderRadius: "50%", background: facColor, flexShrink: 0 }} />
          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {shortFaculty(p.facultad)}
          </span>
          {sedes.length > 0 && (
            <span style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: 11, color: "var(--text-light)", flexShrink: 0 }}>
              <span>·</span>
              <PinIcon size={10} style={{ color: SEDE_ACCENT[sedes[0]] || "var(--text-light)" }} />
              <span>{sedes.join(", ")}</span>
            </span>
          )}
        </div>
        {p.cursos && p.cursos.length > 0 && (
          <div
            title={p.cursos.join(", ")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 5,
              fontSize: 11.5,
              color: "var(--text-light)",
              minWidth: 0,
            }}
          >
            <BookIcon size={11} style={{ color: "var(--text-light)", flexShrink: 0 }} />
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {p.cursos.slice(0, 2).join(", ")}
              {p.cursos.length > 2 ? ` +${p.cursos.length - 2} más` : ""}
            </span>
          </div>
        )}
      </div>
    );
  };

  const HeroModeIcon = safeMode === "popular" ? FlameIcon : safeMode === "worst" ? AlertTriangleIcon : TrophyIcon;

  return (
    <div className="rk-shell">
      <SeoHead routeKey="ranking" />

      {/* Hero Dinámico por Categoría */}
      <section className="rk-hero fade-in" data-mode={safeMode} aria-label="Filtros y título del ranking">
        <div className="page-hero-grid" aria-hidden="true" />
        <div className="rk-hero-beam" aria-hidden="true" />
        <div className="page-hero-inner" style={{ textAlign: "center" }}>
          <div className="page-hero-eyebrow">
            <HeroModeIcon size={13} style={{ color: theme.eyebrowColor }} />
            <span>{theme.eyebrow}</span>
          </div>
          <h1 className="page-hero-title">
            {theme.titleLead} <em className="rk-hero-accent">{theme.titleAccent}</em>
          </h1>
          <p className="page-hero-subtitle" style={{ margin: "0 auto 20px" }}>
            {theme.subtitle}
          </p>

          {/* Pills rápidos de Sede */}
          <div className="ranking-sede-pills" role="group" aria-label="Filtrar ranking por sede">
            {["Todas", ...SEDES].map((s) => {
              const active = sedeFiltro === s;
              const accent = SEDE_ACCENT[s] || "#3b82f6";
              return (
                <button
                  key={s}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSedeFiltro(s)}
                  className={`ranking-sede-pill${active ? " is-active" : ""}`}
                  style={
                    active
                      ? { background: accent, borderColor: accent, boxShadow: `0 6px 18px ${accent}55` }
                      : undefined
                  }
                >
                  {s !== "Todas" && <PinIcon size={12} />}
                  <span>{s === "Todas" ? "Todas las sedes" : s}</span>
                </button>
              );
            })}
          </div>

          {/* Filtros de Facultad y Curso en cápsula glass */}
          <div className="rk-hero-filters">
            <select
              className="page-hero-select"
              aria-label="Filtrar ranking por facultad"
              value={facFiltro}
              onChange={(e) => {
                setFacFiltro(e.target.value);
                setCursoFiltro("");
              }}
            >
              {FACULTADES.map((f) => (
                <option key={f} value={f}>
                  {f === "Todas" ? "Todas las Facultades" : `${FAC_EMOJI[f] || ""} ${f}`}
                </option>
              ))}
            </select>

            <select
              className="page-hero-select"
              aria-label="Filtrar ranking por curso"
              value={effectiveCursoFiltro}
              onChange={(e) => setCursoFiltro(e.target.value)}
            >
              <option value="">Todos los cursos ({todosLosCursos.length})</option>
              {todosLosCursos.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Meta & Explicador Bayesiano */}
          <div className="rk-hero-meta-row">
            <span className="font-mono tabular-nums" style={{ fontSize: 12, color: "rgba(226, 232, 240, 0.9)", fontWeight: 600 }}>
              {profesoresFiltrados.length} docentes · {withR.length} con reseñas
            </span>
            <button
              type="button"
              className="rk-hero-chip-btn"
              aria-expanded={showBayesInfo}
              onClick={() => setShowBayesInfo((v) => !v)}
            >
              <InfoIcon size={13} />
              <span>{showBayesInfo ? "Ocultar fórmula" : "¿Cómo se calcula?"}</span>
            </button>
            {hasFilters && (
              <button
                type="button"
                className="rk-hero-chip-btn"
                onClick={() => {
                  setFacFiltro("Todas");
                  setSedeFiltro("Todas");
                  setCursoFiltro("");
                }}
              >
                <CloseIcon size={12} />
                <span>Limpiar filtros</span>
              </button>
            )}
          </div>

          {showBayesInfo && (
            <div className="rk-bayes-box fade-in" role="region" aria-label="Explicación del cálculo bayesiano">
              <strong>¿Por qué un 4.9 con 25 reseñas le gana a un 5.0 con 1 reseña?</strong> Usamos{" "}
              <em>promedio bayesiano</em>: cada docente parte con 3 reseñas de referencia del promedio global (
              <span className="font-mono">{avgAll.toFixed(2)}★</span>) para premiar la constancia real y evitar que una
              sola opinión domine el podio. En <strong>Peores</strong> se excluyen docentes en memoria.
            </div>
          )}
        </div>
      </section>

      {/* Selector de Categorías: Mejores / Populares / Peores */}
      <div className="rk-tabs" role="tablist" aria-label="Categorías de ranking">
        {[
          { id: "top", label: "Mejores", count: top.length, Icon: TrophyIcon, iconAccent: "#fde68a" },
          { id: "popular", label: "Populares", count: popular.length, Icon: FlameIcon, iconAccent: "#fed7aa" },
          { id: "worst", label: "Peores", count: worst.length, Icon: AlertTriangleIcon, iconAccent: "#fecaca" },
        ].map(({ id, label, count, Icon, iconAccent }) => {
          const active = safeMode === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`rk-tab rk-tab--${id}${active ? " is-active" : ""}`}
              onClick={() => setRankTab(id)}
            >
              <Icon size={15} style={active ? { color: iconAccent } : undefined} />
              <span>{label}</span>
              <span className="rk-tab-count tabular-nums">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Barra Interactiva: Buscador de puesto + Mini-Premios */}
      <div className="rk-tools-stack">
        <div className="rk-finder-card">
          <div className="rk-finder-input-row">
            <span className="rk-finder-icon">
              <TargetIcon size={16} />
            </span>
            <input
              type="text"
              className="rk-finder-input"
              value={finderQuery}
              onChange={(e) => setFinderQuery(e.target.value)}
              placeholder={`¿En qué puesto está tu profe en ${safeMode === "top" ? "Mejores" : safeMode === "popular" ? "Populares" : "Peores"}? Escribe nombre o curso...`}
              aria-label="Buscar el puesto exacto de un profesor en el ranking"
            />
            {finderQuery && (
              <button
                type="button"
                className="rk-finder-clear"
                aria-label="Limpiar búsqueda de puesto"
                onClick={() => setFinderQuery("")}
              >
                <CloseIcon size={12} />
              </button>
            )}
          </div>

          {finderQuery.trim().length >= 2 && (
            finderMatches.length > 0 ? (
              <div className="rk-finder-results fade-in">
                {finderMatches.map(({ prof: p, rank, pct }) => (
                  <Link key={p.id} to={`/profesor/${p.id}`} className="rk-finder-hit">
                    <span className="rk-finder-rank-pill tabular-nums">#{rank}</span>
                    <Avatar name={p.nombre} fac={p.facultad} size={36} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontFamily: "var(--font-display)", fontSize: 13.5, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {p.nombre}
                      </div>
                      <div className="font-mono" style={{ fontSize: 11, color: "var(--text-light)" }}>
                        Puesto {rank} de {activeList.length} · Top {pct}%
                      </div>
                    </div>
                    <RatingChip r={p.rating} />
                  </Link>
                ))}
              </div>
            ) : (
              <div style={{ marginTop: 10, fontSize: 12.5, color: "var(--text-muted)", fontWeight: 600, padding: "4px 4px 2px" }}>
                No encontramos a “{finderQuery.trim()}” en esta lista con los filtros actuales.
              </div>
            )
          )}
        </div>

        {/* Trío de Mini-Premios / Insights */}
        {activeList.length > 0 && (
          <div className="rk-insights-grid">
            {/* 1. Joya Oculta */}
            {joyaOculta ? (
              <Link
                to={`/profesor/${joyaOculta.id}`}
                className="rk-insight-card"
                style={{ "--insight-accent": "#8b5cf6", "--insight-text": "var(--sede-ate)" }}
              >
                <div className="rk-insight-top">
                  <span className="rk-insight-kicker">Joya Oculta</span>
                  <GemIcon size={15} style={{ color: "#8b5cf6" }} />
                </div>
                <div>
                  <div className="rk-insight-title" title={joyaOculta.nombre}>{joyaOculta.nombre}</div>
                  <div className="rk-insight-sub">
                    {Number(joyaOculta.rating).toFixed(1)}★ con solo {joyaOculta.totalReseñas} reseñas · {shortFaculty(joyaOculta.facultad)}
                  </div>
                </div>
              </Link>
            ) : (
              <div className="rk-insight-card" style={{ "--insight-accent": "#8b5cf6", "--insight-text": "var(--sede-ate)" }}>
                <div className="rk-insight-top">
                  <span className="rk-insight-kicker">Joya Oculta</span>
                  <GemIcon size={15} style={{ color: "#8b5cf6" }} />
                </div>
                <div>
                  <div className="rk-insight-title">Explora más sedes</div>
                  <div className="rk-insight-sub">Amplía los filtros para descubrir profes 4.6★+ poco conocidos.</div>
                </div>
              </div>
            )}

            {/* 2. Facultad Líder o Curso más evaluado */}
            {leaderInsight?.type === "fac" ? (
              <button
                type="button"
                className="rk-insight-card"
                onClick={() => {
                  setFacFiltro(leaderInsight.fac);
                  setCursoFiltro("");
                }}
                style={{ "--insight-accent": "#f59e0b", "--insight-text": "var(--amber-text)" }}
              >
                <div className="rk-insight-top">
                  <span className="rk-insight-kicker">Facultad Líder</span>
                  <CrownIcon size={15} style={{ color: "#f59e0b" }} />
                </div>
                <div>
                  <div className="rk-insight-title" title={leaderInsight.fac}>{shortFaculty(leaderInsight.fac)}</div>
                  <div className="rk-insight-sub">
                    Promedio {leaderInsight.avg.toFixed(2)}★ en {leaderInsight.count} docentes · Toca para filtrar
                  </div>
                </div>
              </button>
            ) : leaderInsight?.type === "course" ? (
              <button
                type="button"
                className="rk-insight-card"
                onClick={() => setCursoFiltro(leaderInsight.curso)}
                style={{ "--insight-accent": "#f59e0b", "--insight-text": "var(--amber-text)" }}
              >
                <div className="rk-insight-top">
                  <span className="rk-insight-kicker">Curso Más Evaluado</span>
                  <BookIcon size={15} style={{ color: "#f59e0b" }} />
                </div>
                <div>
                  <div className="rk-insight-title" title={leaderInsight.curso}>{leaderInsight.curso}</div>
                  <div className="rk-insight-sub">
                    {leaderInsight.reviews} reseñas en {leaderInsight.profs} profes · Toca para filtrar
                  </div>
                </div>
              </button>
            ) : (
              <div className="rk-insight-card" style={{ "--insight-accent": "#f59e0b", "--insight-text": "var(--amber-text)" }}>
                <div className="rk-insight-top">
                  <span className="rk-insight-kicker">Promedio del Filtro</span>
                  <TrophyIcon size={15} style={{ color: "#f59e0b" }} />
                </div>
                <div>
                  <div className="rk-insight-title">{avgAll > 0 ? `${avgAll.toFixed(2)} ★ promedio` : "Sin promedio aún"}</div>
                  <div className="rk-insight-sub">{totalReviewsCount} reseñas registradas en esta selección.</div>
                </div>
              </div>
            )}

            {/* 3. Pulso & Compartir Top 3 */}
            <div
              className="rk-insight-card rk-insight-card--share"
              style={{ "--insight-accent": "#10b981", "--insight-text": "var(--green-text)" }}
            >
              <div className="rk-insight-top">
                <span className="rk-insight-kicker">Pulso del Ranking</span>
                <span className="font-mono tabular-nums" style={{ fontSize: 11.5, fontWeight: 700, color: "var(--green-text)" }}>
                  {avgAll > 0 ? `${avgAll.toFixed(2)}★` : "—"} · {totalReviewsCount} reseñas
                </span>
              </div>
              <button type="button" className="rk-share-btn" onClick={handleShareTop3}>
                <ShareIcon size={14} />
                <span>Compartir Top 3 por WhatsApp</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Contenido Principal: Podio Top 3 Temático + Lista #4+ */}
      {activeList.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: "56px 20px", color: "var(--text-muted)", fontSize: 15, fontWeight: 600 }}>
          {theme.emptyMsg}
        </div>
      ) : (
        <>
          {/* Podio Top 3 Temático (en las 3 pestañas!) */}
          <div className="rk-podium" data-mode={safeMode} aria-label="Podio Top 3">
            {podiumItems.map((p, idx) => {
              const rankNum = idx + 1;
              const isFirst = rankNum === 1;
              const badgeStyle = getPodiumBadgeStyle(rankNum, safeMode);
              const funTag = getRankTag(p, rankNum, safeMode);
              const sedes = Array.isArray(p.sedes) && p.sedes.length > 0 ? p.sedes : [p.sede].filter(Boolean);
              const primaryCourse = p.cursos?.[0] || "";
              const RankCrest = safeMode === "popular" ? FlameIcon : safeMode === "worst" ? AlertTriangleIcon : CrownIcon;

              return (
                <Link
                  key={`${safeMode}-${p.id}`}
                  to={`/profesor/${p.id}`}
                  className={`rk-podium-card rk-podium-card--rank${rankNum}`}
                >
                  <div className="rk-podium-top-row">
                    <span
                      className="rk-podium-badge"
                      style={{
                        background: badgeStyle.bg,
                        color: badgeStyle.color,
                        borderColor: badgeStyle.border,
                      }}
                    >
                      {isFirst && <RankCrest size={12} />}
                      <span>#{rankNum}</span>
                    </span>
                    <span className="rk-podium-fun-tag">{funTag}</span>
                  </div>

                  <div className="rk-podium-body">
                    <div
                      style={{
                        borderRadius: Math.round((isFirst ? 68 : 54) * 0.34) + 5,
                        padding: isFirst ? 3 : 0,
                        background: isFirst ? theme.ringGradient : "transparent",
                        boxShadow: isFirst ? theme.ringShadow : "none",
                        flexShrink: 0,
                      }}
                    >
                      <div
                        style={{
                          borderRadius: Math.round((isFirst ? 68 : 54) * 0.34) + 2,
                          padding: isFirst ? 2 : 0,
                          background: isFirst ? "var(--bg-main)" : "transparent",
                        }}
                      >
                        <Avatar name={p.nombre} fac={p.facultad} size={isFirst ? 68 : 54} />
                      </div>
                    </div>

                    <div className="rk-podium-info">
                      <div className="podium-name" style={{ fontSize: isFirst ? 15.5 : 13.5 }} title={p.nombre}>
                        {isFirst ? p.nombre : getShortName(p.nombre)}
                      </div>

                      {p.enMemoria && (
                        <span className="memorial-pill" style={{ fontSize: 9.5, padding: "2px 7px", marginTop: 4 }}>
                          <CandleIcon size={10} lit />
                          <span>En memoria</span>
                        </span>
                      )}

                      <div className="podium-fac" title={p.facultad}>
                        {shortFaculty(p.facultad)}
                        {sedes.length > 0 ? ` · ${sedes[0]}` : ""}
                      </div>

                      {primaryCourse && (
                        <div className="rk-podium-course" title={p.cursos.join(", ")}>
                          {primaryCourse}
                        </div>
                      )}

                      <div className="rk-podium-metric">
                        {safeMode === "popular" ? (
                          <>
                            <span className="rk-podium-pop-count tabular-nums">
                              <FlameIcon size={13} />
                              <span>{p.totalReseñas || 0}</span>
                            </span>
                            <RatingChip r={p.rating} />
                          </>
                        ) : (
                          <>
                            <RatingChip r={p.rating} />
                            <span className="font-mono tabular-nums" style={{ fontSize: 11.5, color: "var(--text-light)", fontWeight: 600 }}>
                              {p.totalReseñas || 0} reseñas
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className={`rk-podium-pedestal rk-podium-pedestal--${rankNum}`}>
                    {isFirst ? theme.rank1Pedestal : `#${rankNum}`}
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Lista del Puesto #4 en adelante */}
          {restItems.length > 0 && (
            <>
              <div className="rk-list-head">
                <h2 className="rk-list-title">{theme.listHeading}</h2>
                <span className="font-mono tabular-nums" style={{ fontSize: 11.5, color: "var(--text-light)", fontWeight: 600 }}>
                  Mostrando {Math.min(visibleCount, restItems.length)} de {restItems.length}
                </span>
              </div>

              <div className="rk-list-grid">
                {restItems.slice(0, visibleCount).map((p, i) => {
                  const rankNum = i + 4;
                  const facColor = FAC_COLOR[p.facultad] || B;
                  const pct = Math.max(1, Math.ceil((rankNum / activeList.length) * 100));
                  const isTop10 = rankNum <= 10;
                  const rankBadgeClass =
                    safeMode === "worst"
                      ? isTop10
                        ? "rk-rank-num rk-rank-num--danger"
                        : "rk-rank-num"
                      : safeMode === "popular"
                        ? isTop10
                          ? "rk-rank-num rk-rank-num--hot"
                          : "rk-rank-num"
                        : isTop10
                          ? "rk-rank-num rk-rank-num--top10"
                          : "rk-rank-num";

                  const meterWidth =
                    safeMode === "popular"
                      ? `${Math.min(100, Math.max(6, ((p.totalReseñas || 0) / maxR) * 100))}%`
                      : `${Math.min(100, Math.max(8, (Number(p.rating || 0) / 5) * 100))}%`;

                  const meterBg =
                    safeMode === "popular"
                      ? "linear-gradient(90deg, #f97316, #ec4899)"
                      : safeMode === "worst"
                        ? "linear-gradient(90deg, #ef4444, #f59e0b)"
                        : `linear-gradient(90deg, ${B}, #38bdf8)`;

                  return (
                    <Link
                      key={p.id}
                      to={`/profesor/${p.id}`}
                      className="rk-row"
                      style={{ "--row-accent": facColor }}
                    >
                      <span className={`${rankBadgeClass} tabular-nums`}>#{rankNum}</span>
                      <Avatar name={p.nombre} fac={p.facultad} size={44} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                          <div className="ranking-row-name" title={p.nombre}>
                            {p.nombre}
                          </div>
                          {safeMode === "top" && pct <= 10 && (
                            <span className="rk-pct-badge">Top {pct}%</span>
                          )}
                          {p.enMemoria && (
                            <span className="memorial-pill" style={{ fontSize: 10, padding: "2px 7px" }}>
                              <CandleIcon size={10} lit />
                              <span>En memoria</span>
                            </span>
                          )}
                        </div>
                        {renderSubtitle(p)}
                      </div>

                      <div className="rk-row-right">
                        {safeMode === "popular" ? (
                          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            <RatingChip r={p.rating} />
                            <span className="font-mono tabular-nums" style={{ fontSize: 13, fontWeight: 700, color: "var(--orange-text)" }}>
                              {p.totalReseñas || 0}
                            </span>
                          </div>
                        ) : (
                          <RatingChip r={p.rating} />
                        )}
                        <div className="rk-meter-track" aria-hidden="true">
                          <div className="rk-meter-fill" style={{ width: meterWidth, background: meterBg }} />
                        </div>
                        <span className="font-mono tabular-nums" style={{ fontSize: 11, color: "var(--text-light)", fontWeight: 600 }}>
                          {p.totalReseñas || 0} {p.totalReseñas === 1 ? "reseña" : "reseñas"}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>

              {visibleCount < restItems.length && (
                <div style={{ textAlign: "center", marginTop: 26 }}>
                  <button
                    type="button"
                    className="btn btn-blue"
                    style={{ padding: "12px 26px", fontSize: 14, fontWeight: 700, borderRadius: 999 }}
                    onClick={() => setPagination({ key: filterKey, count: visibleCount + 16 })}
                  >
                    <ArrowDownIcon size={15} />
                    <span>Mostrar más profesores ({restItems.length - visibleCount} restantes)</span>
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* CTA discreto al pie del ranking */}
      {activeList.length > 0 && (
        <div style={{ marginTop: 32, textAlign: "center" }}>
          <Link
            to="/agregar"
            className="btn btn-ghost"
            style={{ borderRadius: 999, padding: "10px 20px", fontSize: 13, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 7 }}
          >
            <span>¿Falta algún profesor en este ranking? Agrégalo</span>
            <ArrowRightIcon size={14} />
          </Link>
        </div>
      )}
    </div>
  );
};
