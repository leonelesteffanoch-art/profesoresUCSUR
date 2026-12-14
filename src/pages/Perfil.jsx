import { useMemo, useRef, useState } from "react";
import { useNavigate as useRouterNav } from "react-router-dom";
import { SeoHead } from "../components/SEO/SeoHead.jsx";
import { FACULTADES_FORM, FAC_COLOR, FAC_EMOJI, B, OR, CRIT, CRIT_LABEL, CRIT_ICON, SEMESTRES } from "../constants.js";
import { Avatar } from "../components/UI/Avatar.jsx";
import { RatingChip } from "../components/UI/RatingChip.jsx";
import { Stars } from "../components/UI/Stars.jsx";
import { CritBar } from "../components/UI/CritBar.jsx";
import { Divider } from "../components/UI/Divider.jsx";
import {
  ArrowLeftIcon,
  BookmarkIcon,
  WhatsAppIcon,
  AlertTriangleIcon,
  PinIcon,
  BookIcon,
  PlusIcon,
  LightbulbIcon,
  PenIcon,
  GraduationCapIcon,
  ClockIcon,
  CalendarIcon,
  ThumbUpIcon,
  ThumbDownIcon,
  FlagIcon,
  ShieldIcon,
  ArrowDownIcon,
  CloseIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CandleIcon,
  HeartIcon,
  MemorialEmblem,
  MessageIcon,
} from "../components/UI/Icons.jsx";
import { formatFechaCorta, avg, ratingColor, ratingLabel, normalizeText, shortFaculty, isScoredReview } from "../utils/helpers.js";

export const Perfil = ({
  profesores,
  selProf,
  navigate,
  allR,
  globalRating,
  critAvg,
  form, setForm,
  profCourses: profCoursesProp,
  effectiveCurso: effectiveCursoProp,
  formErr, setFormErr,
  submitResena,
  carrerasForm,
  carreras,
  votados,
  toggleUtil,
  reportes,
  reportadosLocal = {},
  reportarResena,
  formRef,
  recomendarFacultad,
  velasEncendidas = {},
  encenderVela,
  savedIds = [],
  toggleSaveProf,
  onSelectCourse
}) => {
  const routerNav = useRouterNav();
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [publishedProfId, setPublishedProfId] = useState(null);
  const [submittingReview, setSubmittingReview] = useState(false);
  const reviewPublished = publishedProfId === selProf?.id;
  const [optInfoState, setOptInfoState] = useState({ profId: selProf?.id, open: true });
  const showOptionalInfo = optInfoState.profId === selProf?.id ? optInfoState.open : true;
  const setShowOptionalInfo = (val) => {
    setOptInfoState(prev => {
      const curr = prev.profId === selProf?.id ? prev.open : true;
      const next = typeof val === "function" ? val(curr) : val;
      return { profId: selProf?.id, open: next };
    });
  };
  const [showRecommend, setShowRecommend] = useState(false);
  const [recFacultad, setRecFacultad] = useState("");
  const [revSearch, setRevSearch] = useState("");
  const [revCourseFilter, setRevCourseFilter] = useState("Todas");
  const [showCourseBreakdown, setShowCourseBreakdown] = useState(false);
  const [showAllCourses, setShowAllCourses] = useState(false);
  const [revSort, setRevSort] = useState("recientes");
  const [visibleReviews, setVisibleReviews] = useState(10);
  const reviewsRef = useRef(null);

  const openReviewFormAndScroll = () => {
    setPublishedProfId(null);
    setShowReviewForm(true);
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth" }), 60);
  };

  const scrollToReviews = () => {
    reviewsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const reviewMetrics = useMemo(() => {
    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    const scored = allR.filter(isScoredReview);
    let recommended = 0;

    scored.forEach((r) => {
      const score = avg(CRIT.map((c) => Number(r.criterios?.[c] || 0)));
      if (score >= 3.5) recommended += 1;
      const bucket = Math.min(5, Math.max(1, Math.round(score)));
      counts[bucket] += 1;
    });

    return {
      counts,
      scoredCount: scored.length,
      recommendPct: scored.length > 0 ? Math.round((recommended / scored.length) * 100) : 0,
    };
  }, [allR]);

  const courseBreakdown = useMemo(() => {
    const scored = allR.filter(isScoredReview);
    const catalog = Array.isArray(profCoursesProp)
      ? profCoursesProp
      : (Array.isArray(selProf?.cursos) ? selProf.cursos.filter((c) => typeof c === "string" && c.trim()) : []);

    const byKey = new Map();
    for (const c of catalog) {
      const k = normalizeText(c.trim());
      if (!k || byKey.has(k)) continue;
      byKey.set(k, { name: c.trim(), count: 0, sum: 0, recommended: 0 });
    }

    let generalCount = 0;
    let generalSum = 0;

    for (const r of scored) {
      const score = avg(CRIT.map((c) => Number(r.criterios?.[c] || 0)));
      const rawCourse = (r.curso || "").trim();
      if (!rawCourse) {
        generalCount += 1;
        generalSum += score;
        continue;
      }
      const k = normalizeText(rawCourse);
      const entry = byKey.get(k) || { name: rawCourse, count: 0, sum: 0, recommended: 0 };
      entry.count += 1;
      entry.sum += score;
      if (score >= 3.5) entry.recommended += 1;
      byKey.set(k, entry);
    }

    const courses = [...byKey.values()]
      .map((item) => ({
        name: item.name,
        count: item.count,
        avgScore: item.count > 0 ? Number((item.sum / item.count).toFixed(1)) : 0,
        recommendPct: item.count > 0 ? Math.round((item.recommended / item.count) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count || b.avgScore - a.avgScore || a.name.localeCompare(b.name, "es"));

    return {
      courses,
      taggedTotal: courses.reduce((acc, c) => acc + c.count, 0),
      generalCount,
      generalAvg: generalCount > 0 ? Number((generalSum / generalCount).toFixed(1)) : 0,
    };
  }, [allR, profCoursesProp, selProf]);

  const filteredReviews = useMemo(() => {
    const q = normalizeText(revSearch.trim());
    const indexed = allR.map((r, originalIdx) => {
      const isHomenaje = r.tipo === "homenaje" || !isScoredReview(r);
      return {
        ...r,
        _idx: originalIdx,
        _isHomenaje: isHomenaje,
        _avg: isHomenaje ? 0 : avg(CRIT.map((c) => Number(r.criterios?.[c] || 0))),
      };
    });

    const byCourse =
      revCourseFilter === "Todas"
        ? indexed
        : revCourseFilter === "__general__"
        ? indexed.filter((r) => !r._isHomenaje && !(r.curso || "").trim())
        : indexed.filter((r) => normalizeText((r.curso || "").trim()) === normalizeText(revCourseFilter));

    const matched = q
      ? byCourse.filter((r) =>
          normalizeText(`${r.texto || ""} ${r.curso || ""} ${r.carrera || ""} ${r.facultadAlumno || ""} ${r.semestre || ""} ciclo ${r.ciclo || ""}`).includes(q)
        )
      : byCourse;

    if (revSort === "utiles") {
      return [...matched].sort((a, b) => (b.util || 0) - (a.util || 0) || a._idx - b._idx);
    }
    if (revSort === "rating_desc") {
      return [...matched].sort((a, b) => {
        if (a._isHomenaje !== b._isHomenaje) return a._isHomenaje ? 1 : -1;
        return b._avg - a._avg || a._idx - b._idx;
      });
    }
    if (revSort === "rating_asc") {
      return [...matched].sort((a, b) => {
        if (a._isHomenaje !== b._isHomenaje) return a._isHomenaje ? 1 : -1;
        return a._avg - b._avg || a._idx - b._idx;
      });
    }
    return matched;
  }, [allR, revCourseFilter, revSearch, revSort]);

  const courseRanks = useMemo(() => {
    const ranks = {};
    if (!selProf || !profesores || (selProf.totalReseñas || 0) === 0 || !Array.isArray(selProf.cursos)) {
      return ranks;
    }
    const selCursos = new Set(selProf.cursos);
    const byCourse = {};
    for (const p of profesores) {
      if ((p.totalReseñas || 0) === 0 || !Array.isArray(p.cursos)) continue;
      for (const c of p.cursos) {
        if (!selCursos.has(c)) continue;
        if (!byCourse[c]) byCourse[c] = [];
        byCourse[c].push(p);
      }
    }
    for (const [c, list] of Object.entries(byCourse)) {
      list.sort((a, b) => b.rating - a.rating);
      const idx = list.findIndex((p) => p.id === selProf.id);
      if (idx !== -1 && idx < 5) ranks[c] = idx + 1;
    }
    return ranks;
  }, [profesores, selProf]);

  if (!selProf) return null;

  const profCourses = Array.isArray(profCoursesProp)
    ? profCoursesProp
    : (Array.isArray(selProf.cursos) ? selProf.cursos.filter((c) => typeof c === "string" && c.trim()) : []);
  const effectiveCurso =
    effectiveCursoProp !== undefined
      ? effectiveCursoProp
      : (form.curso && profCourses.includes(form.curso) ? form.curso : "");

  const isMemorial = Boolean(selProf.enMemoria);
  const velaEncendida = Boolean(velasEncendidas[selProf.id]);
  const totalVelas = Number(selProf.velas || 0);
  const memorialCount = allR.filter((r) => r.tipo === "homenaje" || !isScoredReview(r)).length;
  const firstName = (selProf.nombre || "docente").split(" ")[0];

  const facColor = FAC_COLOR[selProf.facultad] || B;
  const isSaved = savedIds.includes(selProf.id);

  const availableFaculties = FACULTADES_FORM.filter(
    (f) =>
      !(selProf.facultades || [selProf.facultad]).includes(f) &&
      localStorage.getItem(`rec_fac_${selProf.id}_${f}`) !== "true"
  );

  const shownReviews = filteredReviews.slice(0, visibleReviews);

  return (
    <div className="page-shell">
      <SeoHead
        title={`${selProf.nombre || "Profesor"} | ProfesoresUCSUR`}
        description={
          isMemorial
            ? `Espacio en memoria de ${selProf.nombre}, docente de ${selProf.facultad} en la Universidad Científica del Sur. Recuerdos y homenaje de sus estudiantes.`
            : `Lee las reseñas de ${selProf.nombre}, profesor de la facultad de ${selProf.facultad} en la Universidad Científica del Sur.`
        }
        path={`/profesor/${selProf.id}`}
      />

      {/* Barra superior de acciones */}
      <div className="perfil-topbar">
        <button type="button" className="btn btn-ghost" onClick={() => routerNav(-1)} style={{ fontSize: 13, padding: "9px 14px" }}>
          <ArrowLeftIcon size={15} />
          <span>Volver</span>
        </button>

        <div className="perfil-topbar-actions">
          {toggleSaveProf && (
            <button
              type="button"
              className="btn"
              title="Se guarda localmente en tu navegador (100% anónimo, sin cuenta)"
              onClick={() => toggleSaveProf(selProf.id, selProf.nombre)}
              style={{
                fontSize: 13,
                padding: "9px 14px",
                background: isSaved ? "rgba(232, 119, 34, 0.14)" : "var(--card-bg)",
                color: isSaved ? "var(--orange-text)" : "var(--text-dark)",
                border: `1.5px solid ${isSaved ? "rgba(232, 119, 34, 0.45)" : "var(--border-color)"}`,
              }}
            >
              <BookmarkIcon size={15} filled={isSaved} />
              <span>{isSaved ? "Guardado" : "Guardar"}</span>
            </button>
          )}

          <button
            type="button"
            className="btn btn-whatsapp"
            style={{
              fontSize: 13,
              padding: "9px 14px"
            }}
            onClick={(e) => {
              e.preventDefault();
              const url = window.location.href;
              const text = isMemorial
                ? `En memoria de ${selProf.nombre} 🕯️ Mira su homenaje y los mensajes de sus alumnos en ProfesoresUCSUR 👇`
                : `¿Conoces a ${selProf.nombre}? Mira sus reseñas en ProfesoresUCSUR 👇`;
              window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text + "\n" + url)}`, "_blank");
            }}
          >
            <WhatsAppIcon size={15} />
            <span>Compartir</span>
          </button>
        </div>
      </div>

      {/* Alerta de moderación */}
      {selProf.alerta && (
        <div
          className="card fade-in"
          style={{
            marginBottom: 22,
            padding: "16px 18px",
            borderLeft: "5px solid var(--danger-text)",
            borderColor: "var(--danger-border)",
            background: "var(--danger-bg)",
          }}
        >
          <div style={{ display: "flex", gap: 13, alignItems: "center" }}>
            <span style={{ color: "var(--danger-text)", display: "inline-flex", flexShrink: 0 }}>
              <AlertTriangleIcon size={22} />
            </span>
            <div>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 700, color: "var(--danger-text)", textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 3 }}>
                Alerta de Moderación
              </div>
              <div style={{ fontSize: 14, color: "var(--text-dark)", lineHeight: 1.55, fontWeight: 500 }}>{selProf.alerta}</div>
            </div>
          </div>
        </div>
      )}

      {/* Banner conmemorativo en homenaje */}
      {isMemorial && (
        <section className="memorial-banner fade-in" aria-label={`Homenaje en memoria de ${selProf.nombre}`}>
          <div className="memorial-banner-top-bar" aria-hidden="true" />
          <div className="memorial-banner-inner">
            <div className="memorial-banner-main">
              <MemorialEmblem size={70} />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
                  <span className="memorial-pill">
                    <CandleIcon size={12} lit />
                    <span>EN MEMORIA · HOMENAJE UCSUR</span>
                  </span>
                  {selProf.fechasHomenaje && (
                    <span className="pill font-mono" style={{ background: "var(--card-bg)", color: "var(--text-medium)", border: "1px solid var(--border-color)", fontSize: 11, padding: "3px 10px" }}>
                      {selProf.fechasHomenaje}
                    </span>
                  )}
                </div>
                <h2 style={{ fontFamily: "var(--font-display)", fontSize: "clamp(1.2rem, 2.8vw, 1.5rem)", fontWeight: 700, color: "var(--text-dark)", lineHeight: 1.25, marginBottom: 6 }}>
                  Siempre en nuestra memoria, {firstName}
                </h2>
                <p style={{ fontSize: 14, color: "var(--text-medium)", lineHeight: 1.6, margin: 0 }}>
                  {selProf.mensajeHomenaje || "En memoria de un gran docente que dejó huella en sus estudiantes de la Universidad Científica del Sur. Gracias por tu vocación, paciencia y enseñanzas."}
                </p>
              </div>
            </div>

            <div className="memorial-banner-actions">
              <button
                type="button"
                className={`memorial-candle-btn${velaEncendida ? " is-lit" : ""}`}
                disabled={velaEncendida}
                onClick={() => encenderVela?.(selProf.id)}
              >
                <CandleIcon size={17} lit />
                <span>{velaEncendida ? "Vela encendida ✓" : "Encender una vela"}</span>
              </button>
              <div className="font-mono tabular-nums" style={{ fontSize: 12, fontWeight: 700, color: "var(--text-muted)", textAlign: "center" }}>
                {totalVelas === 0
                  ? "Sé el primero en encender una vela"
                  : totalVelas === 1
                  ? "1 alumno lo recuerda"
                  : `${totalVelas} alumnos lo recuerdan`}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Layout 2 columnas en PC (compacto 1 columna en móvil) */}
      <div className="perfil-layout">
        {/* Columna izquierda sticky: Card principal del profesor */}
        <div
          className={`card fade-in perfil-sidebar-sticky${isMemorial ? " memorial-sidebar-card" : ""}`}
          style={{ overflow: "hidden", border: isMemorial ? undefined : `1.5px solid ${facColor}3d` }}
        >
        <div
          style={{
            height: 4,
            background: isMemorial
              ? "linear-gradient(90deg, #f59e0b 0%, #f97316 32%, #ec4899 66%, #6366f1 100%)"
              : `linear-gradient(90deg, ${facColor}, ${OR})`,
          }}
        />
        <div
          className={`card-pad${isMemorial ? " memorial-sidebar-header" : ""}`}
          style={{
            background: isMemorial ? undefined : `linear-gradient(145deg, ${facColor}1c 0%, rgba(232, 119, 34, 0.06) 100%)`,
            borderBottom: "1px solid var(--border-color)",
          }}
        >
          <div style={{ display: "flex", alignItems: "flex-start", gap: 15, flexWrap: "wrap", marginBottom: 16 }}>
            <Avatar name={selProf.nombre} fac={selProf.facultad} size={72} />
            <div style={{ flex: 1, minWidth: 175 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
                <h1 style={{ fontFamily: "var(--font-display)", fontSize: "clamp(1.35rem, 3.6vw, 1.75rem)", fontWeight: 700, color: "var(--text-dark)", lineHeight: 1.18, letterSpacing: "-0.025em", margin: 0 }}>
                  {selProf.nombre}
                </h1>
                {isMemorial && (
                  <span className="memorial-pill">
                    <CandleIcon size={11} lit />
                    <span>En memoria</span>
                  </span>
                )}
              </div>

              <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
                {(selProf.facultades || [selProf.facultad]).map((f) => {
                  const fc = FAC_COLOR[f] || B;
                  return (
                    <span
                      key={f}
                      className="pill"
                      style={{
                        background: "var(--card-bg)",
                        color: "var(--text-dark)",
                        border: `1px solid ${fc}48`,
                        fontSize: 12,
                        padding: "5px 12px",
                      }}
                    >
                      <span style={{ width: 7, height: 7, borderRadius: "50%", background: fc }} />
                      {FAC_EMOJI[f] || ""} {f}
                    </span>
                  );
                })}
                {(selProf.sedes || [selProf.sede].filter(Boolean)).map((s) => (
                  <span
                    key={s}
                    className="pill"
                    style={{
                      background: "var(--surface-subtle)",
                      color: "var(--text-medium)",
                      border: "1px solid var(--border-color)",
                      fontSize: 12,
                      padding: "5px 12px",
                    }}
                  >
                    <PinIcon size={11} style={{ color: "var(--text-light)" }} />
                    <span>{s}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Cursos dictados (clicables hacia Ranking por curso, compactos arriba de 4) */}
          {(selProf.cursos || []).length > 0 && (() => {
            const allCourses = selProf.cursos || [];
            const hasMoreCourses = allCourses.length > 4;
            const visibleCourses = showAllCourses || !hasMoreCourses ? allCourses : allCourses.slice(0, 4);
            return (
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: selProf.bio ? 12 : 0 }}>
                {visibleCourses.map((c) => {
                  const rank = courseRanks[c] || null;
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => onSelectCourse?.(c)}
                      title={onSelectCourse ? `Ver ranking del curso ${c}` : undefined}
                      className="choice-pill"
                      style={{
                        background: "var(--card-bg)",
                        color: "var(--text-dark)",
                        fontSize: 12,
                        minHeight: 31,
                        padding: "4px 11px",
                        borderColor: "var(--border-color)",
                        cursor: onSelectCourse ? "pointer" : "default",
                      }}
                    >
                      <BookIcon size={12} style={{ color: "var(--text-light)" }} />
                      <span>{c}</span>
                      {rank && (
                        <span
                          className="font-mono tabular-nums"
                          style={{
                            color: rank <= 3 ? "var(--amber-text)" : "var(--blue-text)",
                            fontWeight: 700,
                            fontSize: 11,
                            marginLeft: 2,
                          }}
                        >
                          Top #{rank}
                        </span>
                      )}
                    </button>
                  );
                })}
                {hasMoreCourses && (
                  <button
                    type="button"
                    className="choice-pill"
                    onClick={() => setShowAllCourses((v) => !v)}
                    aria-expanded={showAllCourses}
                    style={{
                      background: "var(--surface-subtle)",
                      color: "var(--blue-text)",
                      fontSize: 12,
                      fontWeight: 700,
                      minHeight: 31,
                      padding: "4px 11px",
                      borderColor: "rgba(21, 96, 170, 0.25)",
                      cursor: "pointer",
                    }}
                  >
                    <span>{showAllCourses ? "Ver menos" : `+${allCourses.length - 4} más`}</span>
                  </button>
                )}
              </div>
            );
          })()}

          {selProf.bio && (
            <p style={{ fontSize: 13.5, color: "var(--text-muted)", lineHeight: 1.55, marginTop: 10 }}>{selProf.bio}</p>
          )}

          {/* Acciones rápidas: Calificar / Homenaje + atajo móvil a reseñas */}
          <div style={{ marginTop: 14, paddingTop: 13, borderTop: "1px dashed var(--border-color)" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
              <div className="perfil-primary-actions-row">
                <button
                  type="button"
                  className={isMemorial ? "btn memorial-candle-btn is-lit" : "btn btn-orange"}
                  onClick={openReviewFormAndScroll}
                  style={{ flex: 1, fontSize: 14, padding: "11px 16px", cursor: "pointer" }}
                >
                  {isMemorial ? <HeartIcon size={15} filled /> : <PenIcon size={15} />}
                  <span>{isMemorial ? "Dejar un recuerdo o mensaje" : `Calificar a ${firstName}`}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-ghost perfil-mobile-reviews-btn"
                  onClick={scrollToReviews}
                  aria-label={`Ir a las ${allR.length} reseñas`}
                >
                  <MessageIcon size={14} />
                  <span>
                    {isMemorial ? "Recuerdos" : "Reseñas"} ({allR.length})
                  </span>
                  <ChevronDownIcon size={14} />
                </button>
              </div>

              {!isMemorial && (!showRecommend ? (
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => navigate("agregar", selProf)}
                    style={{ flex: "1 1 150px", fontSize: 13, padding: "10px 14px", minHeight: 40 }}
                  >
                    <PlusIcon size={14} />
                    <span>Añadir curso</span>
                  </button>
                  {availableFaculties.length > 0 && (
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => setShowRecommend(true)}
                      style={{ flex: "1 1 150px", fontSize: 13, padding: "10px 14px", minHeight: 40 }}
                    >
                      <LightbulbIcon size={14} />
                      <span>Sugerir facultad</span>
                    </button>
                  )}
                </div>
              ) : (
                <div
                  className="fade-in"
                  style={{
                    background: "var(--card-bg)",
                    padding: "14px",
                    borderRadius: 15,
                    border: "1.5px solid var(--primary-blue)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 11,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 12.5, fontWeight: 700, color: "var(--text-dark)" }}>
                      Elige una facultad para sugerir:
                    </span>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      aria-label="Cancelar sugerencia"
                      style={{ padding: "5px 9px", fontSize: 12, minHeight: 30 }}
                      onClick={() => {
                        setShowRecommend(false);
                        setRecFacultad("");
                      }}
                    >
                      <CloseIcon size={13} />
                    </button>
                  </div>

                  <div className="faculty-picker-grid">
                    {availableFaculties.map((f) => {
                      const active = recFacultad === f;
                      const accent = FAC_COLOR[f] || B;
                      return (
                        <button
                          key={f}
                          type="button"
                          className="faculty-picker-btn"
                          title={f}
                          aria-pressed={active}
                          onClick={() => setRecFacultad(active ? "" : f)}
                          style={{
                            background: active ? accent : "var(--surface-subtle)",
                            color: active ? "#fff" : "var(--text-medium)",
                            borderColor: active ? accent : "var(--border-color)",
                            boxShadow: active ? `0 4px 12px ${accent}38` : "none",
                          }}
                        >
                          {active ? <CheckIcon size={12} /> : <span style={{ width: 7, height: 7, borderRadius: "50%", background: accent, flexShrink: 0 }} />}
                          <span className="faculty-picker-label">{shortFaculty(f)}</span>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    className="btn btn-blue"
                    disabled={!recFacultad}
                    style={{ width: "100%", padding: "10px 14px", fontSize: 13.5 }}
                    onClick={() => {
                      recomendarFacultad(selProf.id, recFacultad);
                      setRecFacultad("");
                      setShowRecommend(false);
                    }}
                  >
                    <CheckIcon size={14} />
                    <span>{recFacultad ? `Sugerir ${shortFaculty(recFacultad)}` : "Selecciona una facultad"}</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Panel de métricas en 2 columnas */}
        <div className="perfil-metrics-body">
          {isMemorial && reviewMetrics.scoredCount === 0 ? (
            <div
              style={{
                background: "var(--surface-subtle)",
                borderRadius: 18,
                padding: "20px 18px",
                border: "1px solid var(--border-color)",
                textAlign: "center",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 8,
              }}
            >
              <MemorialEmblem size={48} />
              <div style={{ fontFamily: "var(--font-display)", fontSize: 16, fontWeight: 700, color: "var(--text-dark)" }}>
                Libro de Homenaje
              </div>
              <div className="font-mono tabular-nums" style={{ fontSize: 12.5, color: "var(--text-muted)", fontWeight: 600 }}>
                {memorialCount} {memorialCount === 1 ? "recuerdo" : "recuerdos"} · {totalVelas} {totalVelas === 1 ? "vela" : "velas"}
              </div>
            </div>
          ) : (
            <div className="perfil-metrics-grid">
              {/* Columna izquierda: Score global */}
              <div
                style={{
                  background: "var(--surface-subtle)",
                  borderRadius: 18,
                  padding: "20px 16px",
                  border: "1px solid var(--border-color)",
                  textAlign: "center",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 9,
                }}
              >
                {isMemorial && (
                  <span className="memorial-pill" style={{ fontSize: 10 }}>
                    Legado académico
                  </span>
                )}
                <RatingChip r={globalRating} large />
                <Stars value={globalRating} size={17} gap={3} />
                <div className="font-mono tabular-nums" style={{ fontSize: 12.5, color: "var(--text-muted)", fontWeight: 600 }}>
                  {reviewMetrics.scoredCount} {reviewMetrics.scoredCount === 1 ? "reseña" : "reseñas"}
                  {isMemorial && memorialCount > 0 ? ` · ${memorialCount} ${memorialCount === 1 ? "recuerdo" : "recuerdos"}` : ""}
                </div>
                {reviewMetrics.scoredCount > 0 && (
                  <div
                    className="pill font-mono tabular-nums"
                    style={{
                      marginTop: 2,
                      background:
                        reviewMetrics.recommendPct >= 70
                          ? "rgba(16, 185, 129, 0.14)"
                          : reviewMetrics.recommendPct >= 45
                          ? "rgba(245, 158, 11, 0.14)"
                          : "var(--danger-bg)",
                      color:
                        reviewMetrics.recommendPct >= 70
                          ? "var(--green-text)"
                          : reviewMetrics.recommendPct >= 45
                          ? "var(--amber-text)"
                          : "var(--danger-text)",
                      border: "1px solid currentColor",
                      borderColor:
                        reviewMetrics.recommendPct >= 70
                          ? "rgba(16, 185, 129, 0.28)"
                          : reviewMetrics.recommendPct >= 45
                          ? "rgba(245, 158, 11, 0.28)"
                          : "var(--danger-border)",
                      fontSize: 11.5,
                      padding: "4px 11px",
                    }}
                  >
                    {reviewMetrics.recommendPct}% lo recomienda
                  </div>
                )}
              </div>

              {/* Columna derecha: Barras por criterio + distribución (siempre visibles) */}
              <div className="perfil-metrics-right">
                <div className="perfil-crit-grid">
                  {CRIT.map((c, i) => (
                    <CritBar key={c} label={CRIT_LABEL[c]} icon={CRIT_ICON[c]} value={critAvg[c]} delay={i * 0.05} />
                  ))}
                </div>

                {reviewMetrics.scoredCount > 0 && (
                  <div
                    style={{
                      marginTop: 14,
                      paddingTop: 12,
                      borderTop: "1px dashed var(--border-color)",
                      display: "grid",
                      gap: 6,
                    }}
                  >
                    <div style={{ fontFamily: "var(--font-mono)", fontSize: 10.5, fontWeight: 700, color: "var(--text-light)", textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 2 }}>
                      Distribución de notas
                    </div>
                    {[5, 4, 3, 2, 1].map((star) => {
                      const count = reviewMetrics.counts[star];
                      const pct = Math.round((count / reviewMetrics.scoredCount) * 100);
                      return (
                        <div key={star} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <span className="font-mono tabular-nums" style={{ fontSize: 11.5, fontWeight: 700, color: "var(--text-muted)", width: 28 }}>
                            {star}★
                          </span>
                          <div style={{ flex: 1, height: 7, background: "var(--surface-subtle)", borderRadius: 99, overflow: "hidden", border: "1px solid var(--border-color)" }}>
                            <div
                              style={{
                                width: `${pct}%`,
                                height: "100%",
                                borderRadius: 99,
                                background: star >= 4 ? "#10b981" : star === 3 ? "#f59e0b" : "#ef4444",
                                transition: "width 0.4s ease",
                              }}
                            />
                          </div>
                          <span className="font-mono tabular-nums" style={{ fontSize: 11.5, fontWeight: 600, color: "var(--text-muted)", width: 28, textAlign: "right" }}>
                            {count}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Desglose de promedio por curso (ubicado en sidebar para priorizar las reseñas arriba en PC) */}
        {!isMemorial && reviewMetrics.scoredCount > 0 && courseBreakdown.courses.length > 0 && (
          <section className="course-breakdown-inline fade-in" aria-label="Promedio por curso">
            <button
              type="button"
              className={`course-breakdown-toggle${showCourseBreakdown ? " is-open" : ""}`}
              aria-expanded={showCourseBreakdown}
              onClick={() => setShowCourseBreakdown((v) => !v)}
            >
              <div style={{ minWidth: 0, textAlign: "left" }}>
                <div className="course-breakdown-eyebrow">
                  DESGLOSE POR MATERIA · {courseBreakdown.courses.length}{" "}
                  {courseBreakdown.courses.length === 1 ? "CURSO" : "CURSOS"}
                </div>
                <h3 className="course-breakdown-title">Rendimiento según curso</h3>
              </div>
              <span className="course-breakdown-chevron-pill">
                <span>{showCourseBreakdown ? "Contraer" : "Expandir"}</span>
                {showCourseBreakdown ? <ChevronUpIcon size={15} /> : <ChevronDownIcon size={15} />}
              </span>
            </button>

            {!showCourseBreakdown && revCourseFilter !== "Todas" && (
              <div className="course-breakdown-active-bar">
                <span style={{ fontSize: 12.5, fontWeight: 700, color: "var(--blue-text)" }}>
                  Filtrando: {revCourseFilter === "__general__" ? "Reseñas generales" : revCourseFilter}
                </span>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    setRevCourseFilter("Todas");
                    setVisibleReviews(10);
                  }}
                  style={{ fontSize: 12, padding: "4px 10px", minHeight: 28 }}
                >
                  <CloseIcon size={11} />
                  <span>Ver todos</span>
                </button>
              </div>
            )}

            {showCourseBreakdown && (
              <div className="course-breakdown-body fade-in">
                {(courseBreakdown.generalCount > 0 || revCourseFilter !== "Todas") && (
                  <div className="course-breakdown-subbar">
                    {courseBreakdown.generalCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setRevCourseFilter((prev) => (prev === "__general__" ? "Todas" : "__general__"));
                          setVisibleReviews(10);
                        }}
                        className={`choice-pill${revCourseFilter === "__general__" ? " is-active" : ""}`}
                        style={{
                          minHeight: 30,
                          padding: "4px 10px",
                          fontSize: 11.5,
                          background: revCourseFilter === "__general__" ? "var(--light-blue)" : "var(--surface-subtle)",
                          color: revCourseFilter === "__general__" ? "var(--blue-text)" : "var(--text-muted)",
                          borderColor: revCourseFilter === "__general__" ? "var(--primary-blue)" : "var(--border-color)",
                        }}
                      >
                        Generales: ★ {courseBreakdown.generalAvg.toFixed(1)} ({courseBreakdown.generalCount})
                      </button>
                    )}
                    {revCourseFilter !== "Todas" && (
                      <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={() => {
                          setRevCourseFilter("Todas");
                          setVisibleReviews(10);
                        }}
                        style={{ fontSize: 12, padding: "5px 11px", minHeight: 30 }}
                      >
                        <CloseIcon size={11} />
                        <span>Ver todos</span>
                      </button>
                    )}
                  </div>
                )}

                <div className="course-breakdown-grid course-breakdown-grid--sidebar">
                  {courseBreakdown.courses.map((item) => {
                    const active = normalizeText(revCourseFilter) === normalizeText(item.name);
                    const hasScore = item.count > 0;
                    const col = hasScore ? ratingColor(item.avgScore) : "var(--text-light)";
                    return (
                      <button
                        key={item.name}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setRevCourseFilter((prev) =>
                            normalizeText(prev) === normalizeText(item.name) ? "Todas" : item.name
                          );
                          setVisibleReviews(10);
                          scrollToReviews();
                        }}
                        className={`course-stat-card${active ? " is-active" : ""}`}
                        style={{ "--course-accent": col }}
                      >
                        <div className="course-stat-top">
                          <span className="course-stat-name" title={item.name}>
                            <BookIcon size={13} style={{ color: active ? "var(--primary-blue)" : "var(--text-light)", flexShrink: 0 }} />
                            <span className="course-stat-name-text">{item.name}</span>
                          </span>
                          <span
                            className="course-stat-badge font-mono tabular-nums"
                            style={
                              hasScore
                                ? { background: `${col}18`, color: col, borderColor: `${col}45` }
                                : undefined
                            }
                          >
                            {hasScore ? `★ ${item.avgScore.toFixed(1)}` : "Sin notas"}
                          </span>
                        </div>

                        <div className="course-stat-bar">
                          <div
                            className="course-stat-bar-fill"
                            style={{
                              width: hasScore ? `${Math.min(100, (item.avgScore / 5) * 100)}%` : "0%",
                              background: hasScore ? col : "transparent",
                            }}
                          />
                        </div>

                        <div className="course-stat-foot">
                          <span className="font-mono tabular-nums">
                            {item.count} {item.count === 1 ? "reseña" : "reseñas"}
                            {hasScore ? ` · ${item.recommendPct}% rec.` : ""}
                          </span>
                          <span className="course-stat-action">
                            {active ? "Filtrado ✓" : "Filtrar →"}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        )}
      </div>

      {/* Columna derecha: CTA, Formulario y Reseñas */}
      <div style={{ minWidth: 0 }}>
      {/* CTA Banner: dejar reseña o recuerdo */}
      <button
        type="button"
        className={`perfil-cta-banner${isMemorial ? " perfil-cta-banner--memorial" : ""}`}
        onClick={() => {
          setPublishedProfId(null);
          setShowReviewForm((prev) => !prev);
          setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
        }}
      >
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 14,
            background: "rgba(255,255,255,0.2)",
            border: "1px solid rgba(255,255,255,0.28)",
            color: "#ffffff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          {isMemorial ? <HeartIcon size={21} filled /> : <PenIcon size={21} />}
        </div>
        <div style={{ flex: 1, minWidth: 200 }}>
          <div style={{ fontFamily: "var(--font-display)", color: "#fff", fontWeight: 700, fontSize: 17.5, marginBottom: 3 }}>
            {isMemorial ? `¿Tuviste clases con ${firstName}?` : `¿Tuviste a ${(selProf.nombre || "este profesor").split(" ")[0]}?`}
          </div>
          <div style={{ color: "rgba(255,255,255,.92)", fontSize: 13.5, fontWeight: 500 }}>
            {isMemorial
              ? "Deja un recuerdo, anécdota o mensaje de agradecimiento en su libro de homenaje."
              : "Deja tu reseña 100% anónima y ayuda a otros alumnos en su matrícula."}
          </div>
        </div>
        <div
          className="promo-banner-btn"
          style={{
            background: "#fff",
            color: isMemorial ? "#9d174d" : "#c2410c",
            borderRadius: 12,
            padding: "11px 18px",
            fontFamily: "var(--font-display)",
            fontWeight: 700,
            fontSize: 13.5,
            textAlign: "center",
            boxShadow: "0 4px 12px rgba(0,0,0,0.14)",
          }}
        >
          {showReviewForm ? "Cerrar ✕" : isMemorial ? "Dejar un recuerdo ↓" : "Calificar ahora ↓"}
        </div>
      </button>

      {/* Mensaje post-reseña / post-recuerdo con loop de compartido por WhatsApp */}
      {reviewPublished && !showReviewForm && (
        <div
          className="card card-pad fade-in"
          style={{
            marginBottom: 24,
            border: isMemorial ? "1.5px solid rgba(236, 72, 153, 0.36)" : "1.5px solid rgba(16, 185, 129, 0.38)",
            background: isMemorial
              ? "linear-gradient(135deg, rgba(251, 191, 36, 0.1) 0%, rgba(236, 72, 153, 0.06) 100%)"
              : "linear-gradient(135deg, rgba(16, 185, 129, 0.09) 0%, rgba(22, 163, 74, 0.04) 100%)",
          }}
        >
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 14, flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "flex-start", gap: 13, flex: "1 1 240px", minWidth: 0 }}>
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 12,
                  background: isMemorial ? "rgba(236, 72, 153, 0.14)" : "rgba(16, 185, 129, 0.16)",
                  border: isMemorial ? "1px solid rgba(236, 72, 153, 0.32)" : "1px solid rgba(16, 185, 129, 0.34)",
                  color: isMemorial ? "#db2777" : "var(--green-text)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                {isMemorial ? <HeartIcon size={20} filled /> : <CheckIcon size={20} />}
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 17, color: "var(--text-dark)", marginBottom: 4 }}>
                  {isMemorial ? "¡Gracias por compartir tu recuerdo!" : "¡Gracias por publicar tu reseña anónima!"}
                </div>
                <p style={{ fontSize: 13.5, color: "var(--text-muted)", lineHeight: 1.5, margin: 0 }}>
                  {isMemorial
                    ? `Comparte este espacio de homenaje a ${selProf.nombre} con otros compañeros y exalumnos.`
                    : `Comparte el perfil de ${selProf.nombre} con tus compañeros para ayudarles antes de la matrícula.`}
                </p>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <button
                type="button"
                className="btn btn-whatsapp"
                style={{ fontSize: 13.5, padding: "10px 16px" }}
                onClick={() => {
                  const text = isMemorial
                    ? `Dejé un mensaje en el espacio en memoria de ${selProf.nombre} en ProfesoresUCSUR 🕯️ Si fuiste su alumno, también puedes encender una vela o dejar tu recuerdo 👇\n${window.location.href}`
                    : `Acabo de dejar una reseña anónima de ${selProf.nombre} en ProfesoresUCSUR 👀 Mira sus opiniones antes de matricularte 👇\n${window.location.href}`;
                  window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
                }}
              >
                <WhatsAppIcon size={16} />
                <span>{isMemorial ? "Compartir homenaje" : "Compartir por WhatsApp"}</span>
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                aria-label="Cerrar mensaje"
                style={{ fontSize: 13, padding: "10px 12px" }}
                onClick={() => setPublishedProfId(null)}
              >
                <CloseIcon size={14} />
                <span>Cerrar</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Formulario de reseña o Libro de recuerdos */}
      {showReviewForm && (
        <div
          ref={formRef}
          className="card card-pad fade-in"
          style={{
            marginBottom: 24,
            border: isMemorial ? "1.5px solid rgba(236, 72, 153, 0.36)" : `1.5px solid ${OR}4d`,
            boxShadow: isMemorial ? "0 12px 34px rgba(236, 72, 153, 0.12)" : `0 12px 34px ${OR}18`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 22 }}>
            <div
              style={{
                background: isMemorial ? "rgba(236, 72, 153, 0.14)" : "rgba(232, 119, 34, 0.14)",
                color: isMemorial ? "#db2777" : "var(--orange-text)",
                borderRadius: 12,
                width: 42,
                height: 42,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: isMemorial ? "1px solid rgba(236, 72, 153, 0.3)" : "1px solid rgba(232, 119, 34, 0.3)",
              }}
            >
              {isMemorial ? <HeartIcon size={19} filled /> : <PenIcon size={19} />}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, color: "var(--text-dark)", fontSize: 19 }}>
                {isMemorial ? "Libro de recuerdos" : "Dejar una reseña anónima"}
              </div>
              <div style={{ fontSize: 12.5, color: "var(--text-muted)", fontWeight: 500, marginTop: 2, display: "inline-flex", alignItems: "center", gap: 5 }}>
                <ShieldIcon size={13} style={{ color: "var(--green-text)" }} />
                <span>{isMemorial ? "Mensaje anónimo en su memoria, sin puntaje numérico" : "Sin nombre, sin cuenta, 100% privado"}</span>
              </div>
            </div>
          </div>

          <div className="fade-in" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            {/* SECCIÓN 1: CRITERIOS (solo en perfiles regulares) */}
            {!isMemorial && (
              <div style={{ background: "var(--surface-subtle)", padding: 18, borderRadius: 16, border: "1px solid var(--border-color)" }}>
                {(() => {
                  const ratedVals = CRIT.map((c) => Number(form[c] || 0)).filter((v) => v > 0);
                  const liveAvg = ratedVals.length === CRIT.length ? avg(ratedVals) : 0;
                  return (
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
                      <div style={{ fontFamily: "var(--font-mono)", fontSize: 12, fontWeight: 700, color: "var(--text-dark)", letterSpacing: 0.4, display: "flex", alignItems: "center", gap: 9, textTransform: "uppercase" }}>
                        <span className="step-number step-number--orange">01</span>
                        <span>Califica estos criterios</span>
                      </div>
                      <span
                        className="pill font-mono tabular-nums"
                        style={{
                          fontSize: 11.5,
                          padding: "3px 10px",
                          background: liveAvg > 0 ? `${ratingColor(liveAvg)}1a` : "var(--card-bg)",
                          color: liveAvg > 0 ? ratingColor(liveAvg) : "var(--text-light)",
                          border: `1px solid ${liveAvg > 0 ? `${ratingColor(liveAvg)}40` : "var(--border-color)"}`,
                        }}
                      >
                        {liveAvg > 0 ? `Promedio: ${liveAvg.toFixed(1)} ★` : `${ratedVals.length}/4 criterios`}
                      </span>
                    </div>
                  );
                })()}
                <div className="crit-input-grid">
                  {CRIT.map((c) => (
                    <div key={c} className={`crit-box${form[c] > 0 ? " active" : ""}`} style={{ background: "var(--card-bg)" }}>
                      <div style={{ fontSize: 13, color: "var(--text-dark)", marginBottom: 8, fontWeight: 700 }}>
                        {CRIT_ICON[c]} {CRIT_LABEL[c]}
                      </div>
                      <Stars value={form[c]} onChange={(v) => setForm((prev) => ({ ...prev, [c]: v }))} size={22} gap={2} />
                      {form[c] > 0 && (
                        <div style={{ fontSize: 12, color: ratingColor(form[c]), fontWeight: 700, marginTop: 6 }}>
                          {ratingLabel(form[c])}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SECCIÓN OPINIÓN / RECUERDO */}
            <div style={{ background: "var(--surface-subtle)", padding: 18, borderRadius: 16, border: "1px solid var(--border-color)" }}>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: 12, fontWeight: 700, color: "var(--text-dark)", marginBottom: 14, letterSpacing: 0.4, display: "flex", alignItems: "center", gap: 9, textTransform: "uppercase" }}>
                <span className="step-number step-number--orange">{isMemorial ? "01" : "02"}</span>
                <span>{isMemorial ? "Tu recuerdo o mensaje" : "Tu opinión"}</span>
              </div>
              <textarea
                className="textarea"
                style={{ fontSize: 14.5, padding: 15, minHeight: 118 }}
                value={form.texto}
                onChange={(e) => {
                  if (e.target.value.length <= 500) setForm((prev) => ({ ...prev, texto: e.target.value }));
                }}
                placeholder={
                  isMemorial
                    ? `Escribe una anécdota, enseñanza o mensaje en memoria de ${firstName}...`
                    : "Cuéntales a otros alumnos cómo es este profesor: sus clases, su trato, los exámenes..."
                }
                maxLength={500}
              />
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
                <span className="font-mono tabular-nums" style={{ fontSize: 12, color: form.texto.length >= 450 ? "var(--danger-text)" : "var(--text-light)", fontWeight: 600 }}>
                  {form.texto.length} / 500
                </span>
                {(() => {
                  const minLen = isMemorial ? 10 : 20;
                  if (form.texto.length > 0 && form.texto.length < minLen) {
                    return <span style={{ fontSize: 12, color: "var(--orange-text)", fontWeight: 700 }}>Faltan {minLen - form.texto.length} caracteres</span>;
                  }
                  if (form.texto.length >= minLen) {
                    return (
                      <span style={{ fontSize: 12, color: "var(--green-text)", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 4 }}>
                        <CheckIcon size={13} /> {isMemorial ? "Mensaje listo" : "Comentario listo"}
                      </span>
                    );
                  }
                  return null;
                })()}
              </div>
            </div>

            {/* SECCIÓN DATOS OPCIONALES */}
            {(() => {
              const optionalCount = [effectiveCurso, form.facultadAlumno, form.carrera, form.ciclo, form.semestre].filter(Boolean).length;
              return (
                <div>
                  <button
                    type="button"
                    className="accordion-toggle-btn"
                    aria-expanded={showOptionalInfo}
                    onClick={() => setShowOptionalInfo((v) => !v)}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                      <span className="step-number step-number--muted">{isMemorial ? "02" : "03"}</span>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 13.5, fontWeight: 700, color: "var(--text-dark)" }}>
                          Datos opcionales{" "}
                          <span style={{ fontWeight: 500, color: "var(--text-muted)", fontSize: 12.5 }}>
                            (curso, facultad, ciclo)
                          </span>
                        </div>
                        {optionalCount > 0 && (
                          <div style={{ fontSize: 11.5, color: "var(--blue-text)", fontWeight: 700, marginTop: 2 }}>
                            {optionalCount} {optionalCount === 1 ? "dato seleccionado" : "datos seleccionados"}
                          </div>
                        )}
                      </div>
                    </div>
                    <span style={{ color: "var(--text-muted)", display: "inline-flex", flexShrink: 0 }}>
                      {showOptionalInfo ? <ChevronUpIcon size={17} /> : <ChevronDownIcon size={17} />}
                    </span>
                  </button>

                  {showOptionalInfo && (
                    <div className="fade-in" style={{ background: "var(--surface-subtle)", padding: 18, borderRadius: 16, border: "1px solid var(--border-color)", marginTop: 10 }}>
                      <div style={{ marginBottom: 16 }}>
                        <label htmlFor="review-curso-select" style={{ fontSize: 13, color: "var(--text-dark)", display: "block", marginBottom: 6, fontWeight: 700 }}>
                          Curso llevado
                        </label>
                        <select
                          id="review-curso-select"
                          className="input"
                          style={{ padding: "11px 14px", fontSize: 14, cursor: profCourses.length > 0 ? "pointer" : "not-allowed" }}
                          value={effectiveCurso}
                          onChange={(e) => setForm((prev) => ({ ...prev, curso: e.target.value }))}
                          disabled={profCourses.length === 0}
                        >
                          <option value="">No especificar / General</option>
                          {profCourses.map((c) => (
                            <option key={c} value={c}>
                              {c.trim()}
                            </option>
                          ))}
                        </select>
                        {profCourses.length === 0 && (
                          <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 6, lineHeight: 1.45 }}>
                            Este profesor aún no tiene cursos registrados. Puedes publicar tu reseña de forma general.
                          </p>
                        )}
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14, marginBottom: 16 }}>
                        <div>
                          <label style={{ fontSize: 13, color: "var(--text-dark)", display: "block", marginBottom: 6, fontWeight: 700 }}>Tu facultad</label>
                          <select
                            className="input"
                            style={{ padding: "11px 14px", fontSize: 14, cursor: "pointer" }}
                            value={form.facultadAlumno}
                            onChange={(e) => setForm((prev) => ({ ...prev, facultadAlumno: e.target.value, carrera: "" }))}
                          >
                            <option value="">Selecciona tu facultad</option>
                            {FACULTADES_FORM.map((f) => (
                              <option key={f} value={f}>
                                {f}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label style={{ fontSize: 13, color: "var(--text-dark)", display: "block", marginBottom: 6, fontWeight: 700 }}>Tu carrera</label>
                          <select
                            className="input"
                            style={{ padding: "11px 14px", fontSize: 14, cursor: "pointer" }}
                            value={form.carrera}
                            onChange={(e) => {
                              const val = e.target.value;
                              const matchFac = Object.keys(carreras || {}).find((fac) => carreras[fac].includes(val));
                              setForm((prev) => ({
                                ...prev,
                                carrera: val,
                                ...(matchFac && !prev.facultadAlumno ? { facultadAlumno: matchFac } : {}),
                              }));
                            }}
                            disabled={carrerasForm.length === 0}
                          >
                            <option value="">Selecciona tu carrera</option>
                            {carrerasForm.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <div style={{ marginBottom: 16 }}>
                        <label style={{ fontSize: 13, color: "var(--text-dark)", display: "block", marginBottom: 8, fontWeight: 700 }}>Ciclo cursado</label>
                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => {
                            const active = form.ciclo === String(n);
                            return (
                              <button
                                type="button"
                                key={n}
                                aria-pressed={active}
                                onClick={() => setForm((prev) => ({ ...prev, ciclo: prev.ciclo === String(n) ? "" : String(n) }))}
                                className="choice-pill font-mono"
                                style={{
                                  minWidth: 40,
                                  minHeight: 40,
                                  padding: "0 12px",
                                  background: active ? "var(--primary-blue)" : "var(--card-bg)",
                                  color: active ? "#fff" : "var(--text-medium)",
                                  borderColor: active ? "var(--primary-blue)" : "var(--border-color)",
                                  boxShadow: active ? "0 4px 12px rgba(21, 96, 170, 0.25)" : "none"
                                }}
                              >
                                {n}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <div>
                        <label style={{ fontSize: 13, color: "var(--text-dark)", display: "block", marginBottom: 6, fontWeight: 700 }}>Semestre cursado</label>
                        <select
                          className="input"
                          style={{ padding: "11px 14px", fontSize: 14, cursor: "pointer" }}
                          value={form.semestre || ""}
                          onChange={(e) => setForm((prev) => ({ ...prev, semestre: e.target.value }))}
                        >
                          <option value="">No especificar</option>
                          {SEMESTRES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {formErr && (
              <div
                style={{
                  color: "var(--danger-text)",
                  fontSize: 13.5,
                  background: "var(--danger-bg)",
                  padding: "12px 16px",
                  borderRadius: 12,
                  border: "1px solid var(--danger-border)",
                  fontWeight: 600,
                  textAlign: "center",
                }}
              >
                {formErr}
              </div>
            )}

            <button
              type="button"
              className="btn-cta"
              disabled={submittingReview}
              onClick={async () => {
                if (submittingReview) return;
                if (!isMemorial && CRIT.some((c) => form[c] === 0)) {
                  setFormErr("Califica todos los criterios primero.");
                  return;
                }
                const minLen = isMemorial ? 10 : 20;
                if (form.texto.trim().length < minLen) {
                  setFormErr(
                    isMemorial
                      ? "Escribe al menos 10 caracteres en tu recuerdo o mensaje."
                      : "Escribe al menos 20 caracteres en tu opinión."
                  );
                  return;
                }
                setFormErr("");
                setSubmittingReview(true);
                try {
                  const ok = await submitResena();
                  if (ok) {
                    setShowReviewForm(false);
                    setPublishedProfId(selProf.id);
                  }
                } finally {
                  setSubmittingReview(false);
                }
              }}
              style={{
                width: "100%",
                fontSize: 15.5,
                padding: 16,
                marginTop: 4,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                ...(isMemorial
                  ? { background: "linear-gradient(135deg, #d97706 0%, #db2777 55%, #4f46e5 100%)", boxShadow: "0 8px 24px rgba(219, 39, 119, 0.32)" }
                  : {}),
              }}
            >
              {isMemorial ? <HeartIcon size={17} filled /> : <ShieldIcon size={17} />}
              <span>
                {submittingReview
                  ? "Publicando..."
                  : isMemorial
                  ? "Publicar recuerdo anónimo"
                  : "Publicar reseña anónima"}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Encabezado y controles de reseñas / recuerdos */}
      <div id="resenas-lista" ref={reviewsRef} className="reviews-toolbar" style={{ scrollMarginTop: 84 }}>
        <h2 style={{ fontFamily: "var(--font-display)", fontSize: 21, fontWeight: 700, color: "var(--heading-blue)" }}>
          {isMemorial ? "Recuerdos y reseñas" : "Reseñas"}{" "}
          <span className="font-mono tabular-nums" style={{ fontSize: 16, fontWeight: 700 }}>
            ({filteredReviews.length}{filteredReviews.length !== allR.length ? ` de ${allR.length}` : ""})
          </span>
        </h2>

        {allR.length > 1 && (
          <div className="reviews-controls">
            <div style={{ position: "relative", flex: "1 1 170px" }}>
              <input
                className="input"
                value={revSearch}
                onChange={(e) => {
                  setRevSearch(e.target.value);
                  setVisibleReviews(10);
                }}
                placeholder="Buscar en reseñas..."
                style={{ padding: "8px 30px 8px 12px", fontSize: 13, borderRadius: 10 }}
              />
              {revSearch && (
                <button
                  type="button"
                  onClick={() => setRevSearch("")}
                  style={{
                    position: "absolute",
                    right: 8,
                    top: "50%",
                    transform: "translateY(-50%)",
                    border: "none",
                    background: "none",
                    color: "var(--text-light)",
                    cursor: "pointer",
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  ✕
                </button>
              )}
            </div>
            <select
              className="input"
              value={revSort}
              onChange={(e) => setRevSort(e.target.value)}
              style={{ width: "auto", padding: "8px 12px", fontSize: 13, fontWeight: 700, borderRadius: 10, cursor: "pointer" }}
            >
              <option value="recientes">🕒 Más recientes</option>
              <option value="utiles">👍 Más útiles</option>
              <option value="rating_desc">⭐ Mejor puntaje</option>
              <option value="rating_asc">📉 Menor puntaje</option>
            </select>
          </div>
        )}
      </div>

      {allR.length === 0 && (
        <div className="card" style={{ padding: 48, textAlign: "center" }}>
          <div style={{ fontSize: 50, marginBottom: 14 }}>{isMemorial ? "🕯️" : "📝"}</div>
          <div style={{ color: "var(--text-muted)", fontSize: 15, marginBottom: 20, fontWeight: 500 }}>
            {isMemorial
              ? "Sé el primero en dejar un recuerdo o mensaje en su homenaje."
              : "¡Sé el primero en dejar una reseña para este profesor!"}
          </div>
          <button
            className="btn-cta"
            style={{
              fontSize: 14,
              padding: "12px 24px",
              ...(isMemorial ? { background: "linear-gradient(135deg, #d97706 0%, #db2777 65%, #4f46e5 100%)" } : {}),
            }}
            onClick={() => {
              setShowReviewForm(true);
              setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
            }}
          >
            {isMemorial ? "🤍 Dejar el primer recuerdo" : "✍️ Dejar la primera reseña"}
          </button>
        </div>
      )}

      {allR.length > 0 && filteredReviews.length === 0 && (
        <div className="card" style={{ padding: 36, textAlign: "center" }}>
          <div style={{ fontSize: 32, marginBottom: 8 }}>🔎</div>
          <div style={{ color: "var(--text-muted)", fontSize: 14.5, fontWeight: 600, marginBottom: 14 }}>
            {revSearch
              ? `No hay reseñas que coincidan con “${revSearch}”.`
              : revCourseFilter === "__general__"
              ? "No hay reseñas generales sin curso."
              : `Aún no hay reseñas específicas para “${revCourseFilter}”.`}
          </div>
          <button
            type="button"
            className="btn btn-ghost"
            style={{ fontSize: 13, padding: "8px 16px" }}
            onClick={() => {
              setRevSearch("");
              setRevCourseFilter("Todas");
            }}
          >
            Mostrar todas las reseñas
          </button>
        </div>
      )}

      {shownReviews.map((r, idx) => {
        const rAvg = r._avg;
        const isHomenaje = r._isHomenaje;
        const yaReportada = !!reportadosLocal[r.id] || reportes.some((x) => x.resId === r.id);
        return (
          <div
            key={r.id}
            className={`card fade-in review-card${isHomenaje ? " review-card--memorial" : ""}`}
            style={{ animationDelay: `${Math.min(idx, 6) * 0.04}s` }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14, flexWrap: "wrap", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: 12, minWidth: 0, flex: "1 1 200px" }}>
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 13,
                    background: isHomenaje ? "rgba(236, 72, 153, 0.12)" : "var(--surface-subtle)",
                    border: isHomenaje ? "1px solid rgba(236, 72, 153, 0.28)" : "1px solid var(--border-color)",
                    color: isHomenaje ? "#db2777" : "var(--text-muted)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  {isHomenaje ? <HeartIcon size={18} filled /> : <GraduationCapIcon size={18} />}
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: 14.5, fontWeight: 700, color: "var(--text-dark)", display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <span>
                      Estudiante anónimo
                      {r.facultadAlumno && (
                        <span style={{ fontWeight: 600, color: "var(--text-muted)", fontSize: 12.5 }}>
                          {" "}
                          · {r.facultadAlumno.replace("Ciencias de la ", "").replace("Ciencias ", "")}
                        </span>
                      )}
                    </span>
                    {isHomenaje && (
                      <span className="memorial-pill" style={{ fontSize: 10 }}>
                        <CandleIcon size={10} lit />
                        <span>Recuerdo en homenaje</span>
                      </span>
                    )}
                  </div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
                    <span className="pill" style={{ background: "var(--surface-subtle)", border: "1px solid var(--border-color)", fontSize: 11, color: "var(--text-muted)", padding: "3px 9px" }}>
                      <ClockIcon size={11} />
                      <span>{formatFechaCorta(r.createdAt)}</span>
                    </span>
                    {typeof r.curso === "string" && r.curso.trim() && (
                      <span className="pill review-course-badge" title={r.curso.trim()}>
                        <BookIcon size={11} style={{ flexShrink: 0 }} />
                        <span className="review-course-badge-text">{r.curso.trim()}</span>
                      </span>
                    )}
                    {r.carrera && (
                      <span className="pill" style={{ background: "var(--surface-subtle)", border: "1px solid var(--border-color)", fontSize: 11, color: "var(--text-muted)", padding: "3px 9px" }}>
                        <GraduationCapIcon size={11} />
                        <span>{r.carrera}</span>
                      </span>
                    )}
                    {r.ciclo && (
                      <span className="pill font-mono" style={{ background: "var(--surface-subtle)", border: "1px solid var(--border-color)", fontSize: 11, color: "var(--text-muted)", padding: "3px 9px" }}>
                        <CalendarIcon size={11} />
                        <span>Ciclo {r.ciclo}</span>
                      </span>
                    )}
                    {r.semestre && (
                      <span className="pill font-mono" style={{ background: "var(--surface-subtle)", border: "1px solid var(--border-color)", fontSize: 11, color: "var(--text-muted)", padding: "3px 9px" }}>
                        {r.semestre}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {!isHomenaje && <RatingChip r={rAvg} />}
            </div>

            {!isHomenaje && (
              <div style={{ display: "flex", gap: 7, flexWrap: "wrap", marginBottom: 15 }}>
                {CRIT.map((c) => (
                  <span
                    key={c}
                    className="tabular-nums"
                    style={{
                      background: "var(--surface-subtle)",
                      borderRadius: 9,
                      padding: "4px 10px",
                      fontSize: 12,
                      color: "var(--text-muted)",
                      fontWeight: 600,
                      border: "1px solid var(--border-color)",
                    }}
                  >
                    {CRIT_ICON[c]} {CRIT_LABEL[c]}: <strong className="font-mono" style={{ color: ratingColor(r.criterios?.[c] || 0) }}>{r.criterios?.[c] || 0}</strong>
                  </span>
                ))}
              </div>
            )}

            <p className="review-body-text">{r.texto}</p>

            <Divider />

            <div className="review-actions-row">
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <span style={{ fontSize: 12, color: "var(--text-muted)", fontWeight: 600 }}>
                  {isHomenaje ? "¿Te conmovió este recuerdo?" : "¿Te fue útil?"}
                </span>
                {(() => {
                  const voto = votados[r.id];
                  const yaVoto = !!voto;
                  if (isHomenaje) {
                    return (
                      <button
                        type="button"
                        className="util-btn font-mono tabular-nums"
                        onClick={(e) => {
                          e.currentTarget.classList.add("pop-animation");
                          const btn = e.currentTarget;
                          setTimeout(() => btn.classList.remove("pop-animation"), 300);
                          toggleUtil(selProf.id, r.id, "util");
                        }}
                        disabled={yaVoto}
                        style={
                          voto === "util"
                            ? { background: "rgba(236, 72, 153, 0.14)", borderColor: "rgba(236, 72, 153, 0.45)", color: "#db2777", cursor: "default" }
                            : yaVoto
                            ? { opacity: 0.45, cursor: "not-allowed" }
                            : {}
                        }
                      >
                        <HeartIcon size={13} filled={voto === "util"} />
                        <span>{r.util || 0}</span>
                        {voto === "util" && <span style={{ fontSize: 11, fontWeight: 700 }}>✓</span>}
                      </button>
                    );
                  }
                  return (
                    <>
                      <button
                        type="button"
                        className="util-btn font-mono tabular-nums"
                        onClick={(e) => {
                          e.currentTarget.classList.add("pop-animation");
                          const btn = e.currentTarget;
                          setTimeout(() => btn.classList.remove("pop-animation"), 300);
                          toggleUtil(selProf.id, r.id, "util");
                        }}
                        disabled={yaVoto}
                        style={voto === "util" ? { background: "var(--light-blue)", borderColor: "var(--primary-blue)", color: "var(--blue-text)", cursor: "default" } : yaVoto ? { opacity: 0.45, cursor: "not-allowed" } : {}}
                      >
                        <ThumbUpIcon size={13} />
                        <span>{r.util || 0}</span>
                        {voto === "util" && <span style={{ fontSize: 11, fontWeight: 700 }}>✓</span>}
                      </button>
                      <button
                        type="button"
                        className="util-btn font-mono tabular-nums"
                        onClick={(e) => {
                          e.currentTarget.classList.add("pop-animation");
                          const btn = e.currentTarget;
                          setTimeout(() => btn.classList.remove("pop-animation"), 300);
                          toggleUtil(selProf.id, r.id, "noUtil");
                        }}
                        disabled={yaVoto}
                        style={
                          voto === "noUtil"
                            ? { background: "var(--danger-bg)", borderColor: "var(--danger-border)", color: "var(--danger-text)", cursor: "default" }
                            : yaVoto
                            ? { opacity: 0.45, cursor: "not-allowed" }
                            : {}
                        }
                      >
                        <ThumbDownIcon size={13} />
                        <span>{r.noUtil || 0}</span>
                        {voto === "noUtil" && <span style={{ fontSize: 11, fontWeight: 700 }}>✓</span>}
                      </button>
                    </>
                  );
                })()}
              </div>
              <button
                type="button"
                className="util-btn"
                onClick={() => reportarResena(selProf.id, r.id, r.texto, selProf.nombre)}
                style={{
                  color: "var(--danger-text)",
                  borderColor: "var(--danger-border)",
                  opacity: yaReportada ? 0.55 : 1,
                  background: yaReportada ? "var(--danger-bg)" : "transparent",
                }}
                disabled={yaReportada}
              >
                <FlagIcon size={13} />
                <span>{yaReportada ? "Reportada" : "Reportar"}</span>
              </button>
            </div>
          </div>
        );
      })}

      {visibleReviews < filteredReviews.length && (
        <div style={{ textAlign: "center", marginTop: 22 }}>
          <button type="button" className="btn btn-blue" style={{ padding: "12px 26px", fontSize: 14, borderRadius: 999 }} onClick={() => setVisibleReviews((v) => v + 10)}>
            <ArrowDownIcon size={15} />
            <span>Mostrar más reseñas ({filteredReviews.length - visibleReviews} restantes)</span>
          </button>
        </div>
      )}
      </div>
      </div>
    </div>
  );
};
