import { useMemo, useState } from "react";
import { SeoHead } from "../components/SEO/SeoHead.jsx";
import { B, OR, SEDES, FACULTADES, FAC_EMOJI, FAC_COLOR } from "../constants.js";
import { Avatar } from "../components/UI/Avatar.jsx";
import { RatingChip } from "../components/UI/RatingChip.jsx";
import { TrophyIcon, FlameIcon, TrendingDownIcon, BookIcon, CrownIcon, ArrowDownIcon, CloseIcon, CandleIcon, PinIcon } from "../components/UI/Icons.jsx";
import { Link } from "react-router-dom";
import { shortFaculty } from "../utils/helpers.js";

const SEDE_ACCENT = {
  Villa: "#3b82f6",
  Norte: "#10b981",
  Aramburú: "#f59e0b",
  Ate: "#8b5cf6",
};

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
  const facFiltro = facFiltroProp !== undefined ? facFiltroProp : localFac;
  const setFacFiltro = setFacFiltroProp || setLocalFac;
  const sedeFiltro = sedeFiltroProp !== undefined ? sedeFiltroProp : localSede;
  const setSedeFiltro = setSedeFiltroProp || setLocalSede;

  const filterKey = `${facFiltro}|${sedeFiltro}|${cursoFiltro}|${rankTab}`;
  const [pagination, setPagination] = useState({ key: filterKey, count: 15 });
  const visibleCount = pagination.key === filterKey ? pagination.count : 15;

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

  const { withR, top, worst, popular, maxR, podio } = useMemo(() => {
    const withReviews = profesoresFiltrados.filter((p) => p.totalReseñas > 0);
    const avgAll = withReviews.length ? withReviews.reduce((sum, p) => sum + p.rating, 0) / withReviews.length : 0;
    const minConfidence = 3;
    const bayesianRating = (p) => {
      const v = p.totalReseñas || 0;
      return (v * p.rating + minConfidence * avgAll) / (v + minConfidence);
    };

    const sortedTop = [...withReviews].sort((a, b) => bayesianRating(b) - bayesianRating(a));
    const sortedWorst = [...withReviews.filter((p) => !p.enMemoria)].sort((a, b) => bayesianRating(a) - bayesianRating(b));
    const sortedPopular = [...profesoresFiltrados].sort((a, b) => (b.totalReseñas || 0) - (a.totalReseñas || 0));
    const maxReviews = Math.max(...profesoresFiltrados.map((p) => p.totalReseñas || 0), 1);

    return {
      withR: withReviews,
      top: sortedTop,
      worst: sortedWorst,
      popular: sortedPopular,
      maxR: maxReviews,
      podio: sortedTop.slice(0, 3),
    };
  }, [profesoresFiltrados]);
  const ord = [1, 0, 2];

  const shortName = (nombre) => {
    if (!nombre) return "";
    const parts = nombre.split(" ");
    return parts.slice(0, 2).join(" ");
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
              {p.cursos.slice(0, 2).join(", ")}{p.cursos.length > 2 ? ` +${p.cursos.length - 2} más` : ""}
            </span>
          </div>
        )}
      </div>
    );
  };

  const hasFilters = facFiltro !== "Todas" || sedeFiltro !== "Todas" || Boolean(effectiveCursoFiltro);

  return (
    <div className="page-shell">
      <SeoHead routeKey="ranking" />
      {/* Unified Hero Header */}
      <section className="page-hero fade-in" aria-label="Filtros y título del ranking">
        <div className="page-hero-grid" aria-hidden="true" />
        <div className="page-hero-beam" aria-hidden="true" />
        <div className="page-hero-inner" style={{ textAlign: "center" }}>
          <div className="page-hero-eyebrow">
            <TrophyIcon size={13} style={{ color: "#fbbf24" }} />
            <span>Ranking ponderado en tiempo real</span>
          </div>
          <h1 className="page-hero-title">
            Mejores Profesores UCSUR
          </h1>
          <p className="page-hero-subtitle" style={{ margin: "0 auto 22px" }}>
            Calculado con promedio bayesiano: combina la calificación promedio con el volumen de reseñas para un ranking justo.
          </p>

          {/* Pills rápidos de Sede */}
          <div className="ranking-sede-pills" role="group" aria-label="Filtrar ranking por sede">
            {["Todas", ...SEDES].map((s) => {
              const active = sedeFiltro === s;
              const accent = SEDE_ACCENT[s] || "#60a5fa";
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

          {/* Filtros combinados de Facultad y Curso */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10, maxWidth: 640, margin: "0 auto" }}>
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

          {hasFilters && (
            <div style={{ marginTop: 14, display: "flex", justifyContent: "center", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              <span className="font-mono tabular-nums" style={{ fontSize: 12, color: "rgba(226, 232, 240, 0.9)", fontWeight: 600 }}>
                Mostrando {profesoresFiltrados.length} docentes ({withR.length} con reseñas)
              </span>
              <button
                type="button"
                onClick={() => {
                  setFacFiltro("Todas");
                  setSedeFiltro("Todas");
                  setCursoFiltro("");
                }}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  background: "rgba(255,255,255,0.16)",
                  color: "#fff",
                  border: "1px solid rgba(255,255,255,0.28)",
                  borderRadius: 999,
                  padding: "5px 12px",
                  fontSize: 11.5,
                  fontWeight: 700,
                  cursor: "pointer",
                  fontFamily: "inherit",
                }}
              >
                <CloseIcon size={12} />
                <span>Limpiar filtros</span>
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Tabs de Ranking */}
      <div className="ranking-tabs" role="tablist" aria-label="Categorías de ranking">
        {[
          ["top", <TrophyIcon size={14} key="t" />, "Mejores"],
          ["popular", <FlameIcon size={14} key="f" />, "Populares"],
          ["worst", <TrendingDownIcon size={14} key="w" />, "Más Bajos"],
        ].map(([k, icon, l]) => {
          const active = rankTab === k;
          return (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={active}
              className="tab ranking-tab"
              onClick={() => setRankTab(k)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                background: active ? "linear-gradient(135deg, var(--primary-blue), var(--dark-blue))" : "transparent",
                color: active ? "#fff" : "var(--text-muted)",
                boxShadow: active ? "0 4px 14px rgba(21,96,170,.3)" : "none",
              }}
            >
              {icon}
              <span>{l}</span>
            </button>
          );
        })}
      </div>

      {rankTab === "top" && podio.length > 0 && (
        <>
          {/* Podio Top 3 */}
          <div className="podium-grid">
            {ord.map((idx) => {
              const p = podio[idx];
              if (!p) return null;
              const isFirst = idx === 0;
              const rankNum = idx + 1;
              const badgeColors = {
                1: { bg: "rgba(245, 158, 11, 0.16)", color: "var(--amber-text)", border: "rgba(245, 158, 11, 0.42)" },
                2: { bg: "rgba(100, 116, 139, 0.15)", color: "var(--text-medium)", border: "rgba(148, 163, 184, 0.4)" },
                3: { bg: "rgba(180, 83, 9, 0.15)", color: "var(--orange-text)", border: "rgba(217, 119, 6, 0.36)" },
              }[rankNum];

              return (
                <Link
                  key={p.id}
                  to={`/profesor/${p.id}`}
                  className={`podium-card${isFirst ? " podium-card--1" : ""}`}
                >
                  <span
                    className="font-mono"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5,
                      padding: "3px 10px",
                      borderRadius: 999,
                      fontSize: 11,
                      fontWeight: 700,
                      marginBottom: 10,
                      background: badgeColors.bg,
                      color: badgeColors.color,
                      border: `1px solid ${badgeColors.border}`,
                    }}
                  >
                    {isFirst && <CrownIcon size={12} />}
                    <span>TOP #{rankNum}</span>
                  </span>

                  <div
                    style={{
                      borderRadius: Math.round((isFirst ? 70 : 56) * 0.34) + 5,
                      padding: isFirst ? 3 : 0,
                      background: isFirst ? `linear-gradient(135deg, ${OR}, #fbbf24)` : "transparent",
                      boxShadow: isFirst ? "0 8px 24px rgba(232, 119, 34, 0.28)" : "none",
                    }}
                  >
                    <div
                      style={{
                        borderRadius: Math.round((isFirst ? 70 : 56) * 0.34) + 2,
                        padding: isFirst ? 2 : 0,
                        background: isFirst ? "var(--bg-main)" : "transparent",
                      }}
                    >
                      <Avatar name={p.nombre} fac={p.facultad} size={isFirst ? 70 : 56} />
                    </div>
                  </div>
                  <div className="podium-name" style={{ fontSize: isFirst ? 15 : 13.5 }} title={p.nombre}>
                    {shortName(p.nombre)}
                  </div>
                  {p.enMemoria && (
                    <span className="memorial-pill" style={{ fontSize: 9.5, padding: "2px 7px", marginTop: 4 }}>
                      <CandleIcon size={10} lit />
                      <span>En memoria</span>
                    </span>
                  )}
                  <div className="podium-fac" title={p.facultad}>
                    {shortFaculty(p.facultad)}
                  </div>
                  <div style={{ marginTop: 8 }}>
                    <RatingChip r={p.rating} />
                  </div>
                  <div className="font-mono tabular-nums" style={{ fontSize: 11, color: "var(--text-light)", fontWeight: 600, marginTop: 6 }}>
                    {p.totalReseñas || 0} reseñas
                  </div>
                  <div className={`podium-pedestal podium-pedestal--${rankNum}`}>
                    #{rankNum}
                  </div>
                </Link>
              );
            })}
          </div>

          {top.length > 3 && (
            <>
              <div className="ranking-list-grid">
                {top.slice(3, 3 + visibleCount).map((p, i) => (
                  <Link
                    key={p.id}
                    to={`/profesor/${p.id}`}
                    className="card card-hover ranking-row-card"
                  >
                    <span className="font-mono tabular-nums" style={{ fontSize: 12, color: "var(--text-muted)", fontWeight: 700, minWidth: 32, padding: "4px 5px", borderRadius: 8, background: "var(--surface-subtle)", border: "1px solid var(--border-color)", textAlign: "center", flexShrink: 0 }}>
                      #{i + 4}
                    </span>
                    <Avatar name={p.nombre} fac={p.facultad} size={44} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
                        <div className="ranking-row-name" title={p.nombre}>
                          {p.nombre}
                        </div>
                        {p.enMemoria && (
                          <span className="memorial-pill" style={{ fontSize: 10, padding: "2px 7px" }}>
                            <CandleIcon size={10} lit />
                            <span>En memoria</span>
                          </span>
                        )}
                      </div>
                      {renderSubtitle(p)}
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4, flexShrink: 0 }}>
                      <RatingChip r={p.rating} />
                      <span className="font-mono tabular-nums" style={{ fontSize: 11, color: "var(--text-light)", fontWeight: 600 }}>
                        {p.totalReseñas || 0} reseñas
                      </span>
                    </div>
                  </Link>
                ))}
              </div>

              {visibleCount < top.length - 3 && (
                <div style={{ textAlign: "center", marginTop: 26 }}>
                  <button
                    className="btn btn-blue"
                    style={{ padding: "12px 26px", fontSize: 14, fontWeight: 700, borderRadius: 999 }}
                    onClick={() => setPagination({ key: filterKey, count: visibleCount + 15 })}
                  >
                    <ArrowDownIcon size={15} />
                    <span>Mostrar más profesores ({top.length - 3 - visibleCount} restantes)</span>
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}

      {rankTab === "top" && podio.length === 0 && (
        <div className="card" style={{ textAlign: "center", padding: "56px 20px", color: "var(--text-muted)", fontSize: 15, fontWeight: 600 }}>
          No hay profesores con reseñas suficientes para este filtro.
        </div>
      )}

      {rankTab === "worst" && (
        <>
          {worst.length === 0 ? (
            <div className="card" style={{ textAlign: "center", padding: "56px 20px", color: "var(--text-muted)", fontSize: 15, fontWeight: 600 }}>
              No hay profesores con reseñas para este filtro.
            </div>
          ) : (
            <>
              <div className="ranking-list-grid">
                {worst.slice(0, visibleCount).map((p, i) => (
                  <Link
                    key={p.id}
                    to={`/profesor/${p.id}`}
                    className="card card-hover ranking-row-card"
                  >
                    <span className="font-mono tabular-nums" style={{ fontSize: 12, minWidth: 32, padding: "4px 5px", borderRadius: 8, background: i < 3 ? "var(--danger-bg)" : "var(--surface-subtle)", border: `1px solid ${i < 3 ? "var(--danger-border)" : "var(--border-color)"}`, textAlign: "center", fontWeight: 700, color: i < 3 ? "var(--danger-text)" : "var(--text-muted)", flexShrink: 0 }}>
                      #{i + 1}
                    </span>
                    <Avatar name={p.nombre} fac={p.facultad} size={44} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
                        <div className="ranking-row-name" title={p.nombre}>
                          {p.nombre}
                        </div>
                        {p.enMemoria && (
                          <span className="memorial-pill" style={{ fontSize: 10, padding: "2px 7px" }}>
                            <CandleIcon size={10} lit />
                            <span>En memoria</span>
                          </span>
                        )}
                      </div>
                      {renderSubtitle(p)}
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4, flexShrink: 0 }}>
                      <RatingChip r={p.rating} />
                      <span className="font-mono tabular-nums" style={{ fontSize: 11, color: "var(--text-light)", fontWeight: 600 }}>
                        {p.totalReseñas || 0} reseñas
                      </span>
                    </div>
                  </Link>
                ))}
              </div>

              {visibleCount < worst.length && (
                <div style={{ textAlign: "center", marginTop: 26 }}>
                  <button
                    className="btn btn-blue"
                    style={{ padding: "12px 26px", fontSize: 14, fontWeight: 700, borderRadius: 999 }}
                    onClick={() => setPagination({ key: filterKey, count: visibleCount + 15 })}
                  >
                    <ArrowDownIcon size={15} />
                    <span>Mostrar más profesores ({worst.length - visibleCount} restantes)</span>
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}

      {rankTab === "popular" && (
        <>
          {popular.length === 0 ? (
            <div className="card" style={{ textAlign: "center", padding: "56px 20px", color: "var(--text-muted)", fontSize: 15, fontWeight: 600 }}>
              No se encontraron profesores para este filtro.
            </div>
          ) : (
            <>
              <div className="ranking-list-grid">
                {popular.slice(0, visibleCount).map((p, i) => (
                  <Link
                    key={p.id}
                    to={`/profesor/${p.id}`}
                    className="card card-hover ranking-row-card"
                  >
                    <span className="font-mono tabular-nums" style={{ fontSize: 12, color: "var(--text-muted)", fontWeight: 700, minWidth: 32, padding: "4px 5px", borderRadius: 8, background: "var(--surface-subtle)", border: "1px solid var(--border-color)", textAlign: "center", flexShrink: 0 }}>
                      #{i + 1}
                    </span>
                    <Avatar name={p.nombre} fac={p.facultad} size={44} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
                        <div className="ranking-row-name" title={p.nombre}>
                          {p.nombre}
                        </div>
                        {p.enMemoria && (
                          <span className="memorial-pill" style={{ fontSize: 10, padding: "2px 7px" }}>
                            <CandleIcon size={10} lit />
                            <span>En memoria</span>
                          </span>
                        )}
                      </div>
                      {renderSubtitle(p)}
                    </div>
                    <div className="ranking-pop-track">
                      <RatingChip r={p.rating} />
                      <div className="ranking-pop-bar">
                        <div
                          style={{
                            width: `${((p.totalReseñas || 0) / maxR) * 100}%`,
                            background: `linear-gradient(90deg, ${B}, ${OR})`,
                            height: "100%",
                            borderRadius: 8,
                          }}
                        />
                      </div>
                      <span className="font-mono tabular-nums" style={{ fontSize: 13, fontWeight: 700, color: "var(--blue-text)", minWidth: 28, textAlign: "right" }}>
                        {p.totalReseñas || 0}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>

              {visibleCount < popular.length && (
                <div style={{ textAlign: "center", marginTop: 26 }}>
                  <button
                    className="btn btn-blue"
                    style={{ padding: "12px 26px", fontSize: 14, fontWeight: 700, borderRadius: 999 }}
                    onClick={() => setPagination({ key: filterKey, count: visibleCount + 15 })}
                  >
                    <ArrowDownIcon size={15} />
                    <span>Mostrar más profesores ({popular.length - visibleCount} restantes)</span>
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
};
