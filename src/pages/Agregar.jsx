import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { SeoHead } from "../components/SEO/SeoHead.jsx";
import { FACULTADES, FAC_COLOR, B, OR, CRIT, CRIT_LABEL, CRIT_ICON, FACULTADES_FORM, SEMESTRES, SEDES } from "../constants.js";
import { Avatar } from "../components/UI/Avatar.jsx";
import { Stars } from "../components/UI/Stars.jsx";
import { UsersIcon, PlusIcon, BookIcon, PinIcon, SparklesIcon, CloseIcon, CheckIcon, SearchIcon } from "../components/UI/Icons.jsx";
import { similarity, courseSimilarity, validateCourseInput, ratingColor, ratingLabel, normalizeText, normalizeCourseKey, resolveCanonicalCourse, capitalizeName, shortFaculty, avg } from "../utils/helpers.js";

const CourseAssistFeedback = ({ value, onSelect, cursosGlobal, activeColor = B }) => {
  const trimmed = value.trim();
  const validation = trimmed ? validateCourseInput(trimmed) : { valid: true };
  const canonical = trimmed && validation.valid ? resolveCanonicalCourse(trimmed, cursosGlobal) : "";
  const similarCourses = trimmed.length >= 3
    ? cursosGlobal
        .filter(c => c !== trimmed && c !== canonical && (courseSimilarity(trimmed, c) >= 0.78 || (canonical && courseSimilarity(canonical, c) >= 0.78)))
        .slice(0, 6)
    : [];
  const cursosExistentes = trimmed
    ? cursosGlobal.filter(c => normalizeText(c).includes(normalizeText(trimmed))).slice(0, 18)
    : cursosGlobal.slice(0, 18);

  return (
    <>
      {!validation.valid && (
        <div style={{ marginTop: 8, padding: "9px 12px", borderRadius: 10, background: "var(--danger-bg)", border: "1.5px solid var(--danger-border)", color: "var(--danger-text)", fontSize: 12.5, fontWeight: 700 }}>
          {validation.error}
        </div>
      )}
      {validation.valid && canonical && canonical !== trimmed && (
        <div style={{ marginTop: 7, fontSize: 12, color: "var(--blue-text)", fontWeight: 700, display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          <span>Se guardará estandarizado como:</span>
          <span style={{ background: "var(--light-blue)", padding: "2px 9px", borderRadius: 8 }}>{canonical}</span>
        </div>
      )}
      {similarCourses.length > 0 && (
        <div style={{ marginTop: 10, padding: "11px 13px", borderRadius: 12, background: "var(--surface-subtle)", border: `1.5px solid ${OR}` }}>
          <div style={{ fontSize: 12, color: "var(--orange-text)", marginBottom: 7, fontWeight: 700 }}>
            Cursos muy parecidos que ya existen (toca para elegir):
          </div>
          <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
            {similarCourses.map(c => (
              <button key={c} type="button" onClick={() => onSelect(c)} className="choice-pill"
                style={{ background: "var(--card-bg)", color: "var(--text-dark)", borderColor: OR, minHeight: 32, padding: "4px 11px", fontSize: 12 }}>
                <BookIcon size={11} style={{ color: "var(--orange-text)" }} />
                <span>{c}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {cursosExistentes.length > 0 && (
        <div style={{ marginTop: 11 }}>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 10.5, color: "var(--text-light)", marginBottom: 7, fontWeight: 700, letterSpacing: 0.4, textTransform: "uppercase" }}>
            Cursos existentes (toca uno para elegirlo)
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", maxHeight: 118, overflowY: "auto", paddingRight: 4 }} className="custom-scrollbar">
            {cursosExistentes.map(c => (
              <button key={c} type="button" onClick={() => onSelect(c)} className="choice-pill"
                style={{
                  background: trimmed === c ? activeColor : "var(--ghost-bg)",
                  color: trimmed === c ? "#fff" : "var(--text-dark)",
                  borderColor: trimmed === c ? activeColor : "var(--border-color)",
                  minHeight: 32,
                  padding: "4px 12px",
                  fontSize: 12,
                }}>
                {c}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
};

export const Agregar = ({
  profesores,
  addMode, setAddMode,
  addProf, setAddProf,
  addProfSel, setAddProfSel,
  addCurso, setAddCurso,
  addCursosPend = [], setAddCursosPend,
  addCursoSede, setAddCursoSede,
  addCursoFac, setAddCursoFac,
  submitAddProf,
  submitAgregarCurso,
  carreras
}) => {
  // Detector inteligente de profesores similares o duplicados (tolera nombres incompletos, invertidos y errores de tipeo)
  const sugerencias = addProf.nombre.trim().length >= 3
    ? profesores
        .map(p => ({ prof: p, sim: similarity(p.nombre, addProf.nombre) }))
        .filter(x => x.sim >= 0.48)
        .sort((a, b) => b.sim - a.sim)
        .slice(0, 5)
    : [];

  const exactOrHighDuplicate = sugerencias.find(x => x.sim >= 0.85)?.prof || null;

  const cursosGlobal = [...new Set(profesores.flatMap(p => p.cursos || []))].sort((a, b) => a.localeCompare(b));
  const canonicalPreviewNuevo = addProf.curso.trim() ? resolveCanonicalCourse(addProf.curso, cursosGlobal) : "";
  const carrerasForm = addProf.facultadAlumno ? (carreras[addProf.facultadAlumno] || []) : [...new Set(Object.values(carreras || {}).flat())].sort();

  // ---- Modo "Asignar curso": cola de cursos para guardar de una sola vez ----
  const [cursoMsg, setCursoMsg] = useState("");
  const [savingCursos, setSavingCursos] = useState(false);

  const addToList = (raw) => {
    const txt = (typeof raw === "string" ? raw : addCurso).trim();
    if (!txt || !addProfSel) return;
    const check = validateCourseInput(txt);
    if (!check.valid) { setCursoMsg(check.error); return; }
    const canonical = resolveCanonicalCourse(txt, cursosGlobal);
    const key = normalizeCourseKey(canonical);
    if ((addProfSel.cursos || []).some(c => normalizeCourseKey(c) === key)) {
      setCursoMsg(`⚠️ "${canonical}" ya está registrado en este profesor.`);
      return;
    }
    if (addCursosPend.some(c => normalizeCourseKey(c) === key)) {
      setCursoMsg(`⚠️ "${canonical}" ya está en tu lista.`);
      return;
    }
    setAddCursosPend([...addCursosPend, canonical]);
    setAddCurso("");
    setCursoMsg("");
  };

  const removeFromList = (curso) => setAddCursosPend(addCursosPend.filter(c => c !== curso));

  // Cursos que dictan otros docentes de la misma(s) facultad(es), ordenados por frecuencia
  const sugeridosFac = useMemo(() => {
    if (!addProfSel) return [];
    const facs = new Set(addProfSel.facultades || [addProfSel.facultad]);
    const owned = new Set([...(addProfSel.cursos || []), ...addCursosPend].map(normalizeCourseKey));
    const freq = new Map();
    profesores.forEach(p => {
      if (p.id === addProfSel.id) return;
      if (!(p.facultades || [p.facultad]).some(f => facs.has(f))) return;
      (p.cursos || []).forEach(c => {
        if (owned.has(normalizeCourseKey(c))) return;
        freq.set(c, (freq.get(c) || 0) + 1);
      });
    });
    return [...freq.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 10)
      .map(([c]) => c);
  }, [profesores, addProfSel, addCursosPend]);

  const totalAGuardar = addCursosPend.length + (addCurso.trim() ? 1 : 0);

  return (
    <div className="page-shell">
      <SeoHead routeKey="agregar" />
      {/* Unified Hero Banner */}
      <section className="page-hero fade-in" aria-label="Agregar profesor o curso">
        <div className="page-hero-grid" aria-hidden="true" />
        <div className="page-hero-beam" aria-hidden="true" />
        <div className="page-hero-inner">
          <div className="page-hero-eyebrow">
            <UsersIcon size={13} style={{ color: "#fde68a" }} />
            <span>Contribuir a la guía // Comunidad</span>
          </div>
          <h1 className="page-hero-title">
            Agregar <em className="cinema-em">Profesor o Curso</em>
          </h1>
          <p className="page-hero-subtitle">
            Ayuda a mantener actualizada la guía colaborativa de docentes de la Científica del Sur.
          </p>

          {/* Selector de Modo Principal */}
          <div className="mode-switch-grid">
            {[
              ["nuevo", <PlusIcon size={17} key="p" />, "Registrar Nuevo Profesor", "Si el docente aún no aparece en la plataforma"],
              ["curso", <BookIcon size={17} key="b" />, "Asignar Curso a Profesor", "Si el docente ya existe pero dicta otro curso"]
            ].map(([m, icon, title, desc]) => {
              const active = addMode === m;
              return (
                <button
                  key={m}
                  type="button"
                  aria-pressed={active}
                  onClick={() => { setAddMode(m); setAddProfSel(null); setAddCurso(""); setAddCursosPend([]); setCursoMsg(""); setAddCursoSede([]); setAddCursoFac([]); }}
                  className={`mode-switch-card${active ? " active" : ""}`}
                >
                  <span style={{
                    width: 36,
                    height: 36,
                    borderRadius: 11,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    background: active ? "linear-gradient(135deg, rgba(14, 165, 233, 0.16), rgba(37, 99, 235, 0.16))" : "rgba(255, 255, 255, 0.1)",
                    border: active ? "1px solid rgba(37, 99, 235, 0.25)" : "1px solid rgba(255, 255, 255, 0.16)",
                    color: active ? "#0c447c" : "#7dd3fc"
                  }}>
                    {icon}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 15, marginBottom: 2 }}>{title}</div>
                    <div style={{ fontSize: 12.5, opacity: active ? 0.78 : 0.86, fontWeight: 500, lineHeight: 1.4 }}>{desc}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {addMode === "nuevo" && (
        <div className="bento-card card-pad fade-in agregar-grid" style={{ "--bento-accent": "#38bdf8" }}>
          <div className="prof-card-accent-bar" style={{ background: "var(--spectrum-bar)" }} />
          
          {/* Columna Izquierda: Datos del Profesor */}
          <div style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 11, paddingBottom: 14, borderBottom: "1px solid var(--border-color)" }}>
              <span className="step-number">01</span>
              <div>
                <div className="section-kicker section-kicker--cyan" style={{ marginBottom: 2 }}>IDENTIDAD // PASO 01</div>
                <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 17.5, color: "var(--text-dark)" }}>Datos del docente</div>
              </div>
            </div>

            <div>
              <label htmlFor="add-prof-name" style={{ fontSize: 13, fontWeight: 700, color: "var(--text-dark)", display: "block", marginBottom: 6 }}>
                Nombre y apellidos del profesor <span style={{ color: "var(--orange-text)" }}>*</span>
              </label>
              <input
                id="add-prof-name"
                className="input"
                value={addProf.nombre}
                onChange={e => setAddProf(p => ({ ...p, nombre: e.target.value }))}
                placeholder="Ej. Juan Carlos Pérez García"
                autoComplete="off"
                style={{ borderColor: exactOrHighDuplicate ? "#ef4444" : undefined }}
              />
              <div style={{ fontSize: 11.5, color: "var(--text-light)", marginTop: 5, fontWeight: 500 }}>
                Sin títulos académicos (Dr., Mg., Ing., Lic.).
              </div>

              {/* Validador Inteligente Anti-Duplicados en Tiempo Real */}
              {sugerencias.length > 0 && (
                <div className="fade-in" style={{
                  marginTop: 12,
                  background: exactOrHighDuplicate ? "var(--danger-bg)" : "var(--surface-subtle)",
                  border: `2px solid ${exactOrHighDuplicate ? "var(--danger-border)" : OR}`,
                  borderRadius: 16,
                  padding: "14px"
                }}>
                  <div style={{ fontSize: 12.5, color: exactOrHighDuplicate ? "var(--danger-text)" : OR, fontWeight: 800, marginBottom: 10, display: "flex", alignItems: "center", gap: 6 }}>
                    <span>{exactOrHighDuplicate ? "🚨 ¡ALTO! ESTE PROFESOR YA PARECE ESTAR REGISTRADO:" : "⚠️ PROFESORES SIMILARES ENCONTRADOS — ¿Es alguno de ellos?"}</span>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {sugerencias.map(({ prof: p, sim }) => (
                      <div key={p.id} style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 10,
                        padding: "10px 12px",
                        background: "var(--card-bg)",
                        borderRadius: 12,
                        border: "1px solid var(--border-color)",
                        flexWrap: "wrap"
                      }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0, flex: "1 1 180px" }}>
                          <Avatar name={p.nombre} fac={p.facultad} size={38} />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: 14, fontWeight: 800, color: "var(--text-dark)", display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                              <span>{p.nombre}</span>
                              {sim >= 0.85 && <span style={{ background: "#ef4444", color: "#fff", fontSize: 10, padding: "1px 6px", borderRadius: 6, fontWeight: 800 }}>Coincidencia {Math.round(sim * 100)}%</span>}
                            </div>
                            <div style={{ fontSize: 11.5, color: "var(--text-light)", marginTop: 2 }}>
                              {p.facultad} · {(p.cursos || []).length === 0
                                ? "Sin cursos"
                                : `${p.cursos.slice(0, 3).join(", ")}${p.cursos.length > 3 ? ` +${p.cursos.length - 3} más` : ""}`}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", flex: "0 1 auto", maxWidth: "100%" }}>
                          <button
                            type="button"
                            className="btn btn-orange"
                            style={{ padding: "7px 12px", fontSize: 12, borderRadius: 9, flex: "1 1 auto" }}
                            onClick={() => {
                              setAddProfSel(p);
                              setAddMode("curso");
                              if (addProf.curso) setAddCurso(addProf.curso);
                            }}
                          >
                            ➕ Agregarle curso
                          </button>
                          <Link
                            to={`/profesor/${p.id}`}
                            className="btn btn-ghost"
                            style={{ padding: "7px 12px", fontSize: 12, borderRadius: 9, textDecoration: "none", flex: "1 1 auto" }}
                          >
                            Ver perfil →
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div style={{ fontSize: 11.5, color: "var(--text-muted)", marginTop: 10, fontWeight: 600 }}>
                    💡 Por favor revisa si ya está en la lista antes de crear un duplicado.
                  </div>
                </div>
              )}
            </div>

            <div>
              <label style={{ fontSize: 13, fontWeight: 700, color: "var(--text-dark)", display: "block", marginBottom: 8 }}>
                Facultad(es) donde enseña <span style={{ fontWeight: 500, color: "var(--text-light)", fontSize: 12 }}>(puedes marcar varias)</span>
              </label>
              <div className="faculty-picker-grid">
                {FACULTADES.filter(f => f !== "Todas").map(f => {
                  const facs = addProf.facultades || [addProf.facultad];
                  const isSelected = facs.includes(f);
                  const accent = FAC_COLOR[f] || B;
                  return (
                    <button key={f} type="button" className="faculty-picker-btn" title={f} aria-pressed={isSelected} onClick={() => {
                      if (isSelected) {
                        const newFacs = facs.filter(x => x !== f);
                        if (newFacs.length > 0) setAddProf(p => ({ ...p, facultades: newFacs, facultad: newFacs[0] }));
                      } else {
                        const newFacs = [...facs, f];
                        setAddProf(p => ({ ...p, facultades: newFacs, facultad: newFacs[0] }));
                      }
                    }}
                    style={{ 
                      background: isSelected ? accent : "var(--surface-subtle)",
                      color: isSelected ? "#fff" : "var(--text-medium)",
                      borderColor: isSelected ? accent : "var(--border-color)",
                      boxShadow: isSelected ? `0 4px 12px ${accent}38` : "none"
                    }}>
                      {isSelected ? <CheckIcon size={12} /> : <span style={{ width: 7, height: 7, borderRadius: "50%", background: accent, flexShrink: 0 }} />}
                      <span className="faculty-picker-label">{shortFaculty(f)}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label style={{ fontSize: 13, fontWeight: 700, color: "var(--text-dark)", display: "block", marginBottom: 8 }}>
                Sede(s) <span style={{ fontWeight: 500, color: "var(--text-light)", fontSize: 12 }}>(puedes marcar varias)</span>
              </label>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {SEDES.map(s => {
                  const sedes = addProf.sedes || [addProf.sede].filter(Boolean);
                  const isSelected = sedes.includes(s);
                  const sedeColors = { "Villa": "#2563EB", "Norte": "#059669", "Aramburú": "#D97706", "Ate": "#7C3AED" };
                  const c = sedeColors[s] || B;
                  return (
                    <button key={s} type="button" className="choice-pill" aria-pressed={isSelected} onClick={() => {
                      if (isSelected) {
                        const newSedes = sedes.filter(x => x !== s);
                        if (newSedes.length > 0) setAddProf(p => ({ ...p, sedes: newSedes, sede: newSedes[0] }));
                        else setAddProf(p => ({ ...p, sedes: [], sede: "" }));
                      } else {
                        const newSedes = [...sedes, s];
                        setAddProf(p => ({ ...p, sedes: newSedes, sede: newSedes[0] }));
                      }
                    }}
                    style={{ 
                      background: isSelected ? c : "var(--surface-subtle)",
                      color: isSelected ? "#fff" : "var(--text-medium)",
                      borderColor: isSelected ? c : "var(--border-color)",
                      boxShadow: isSelected ? `0 4px 12px ${c}38` : "none"
                    }}>
                      <PinIcon size={12} />
                      <span>{s}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label style={{ fontSize: 13, fontWeight: 700, color: "var(--text-dark)", display: "block", marginBottom: 6 }}>
                Curso que enseña <span style={{ color: "var(--orange-text)" }}>*</span>
              </label>
              <input className="input" value={addProf.curso} onChange={e => setAddProf(p => ({ ...p, curso: e.target.value }))} placeholder="Ej. Cálculo I, Biología Celular..." autoComplete="off" />
              <CourseAssistFeedback
                value={addProf.curso}
                onSelect={c => setAddProf(p => ({ ...p, curso: c }))}
                cursosGlobal={cursosGlobal}
                activeColor={FAC_COLOR[addProf.facultad] || B}
              />
            </div>

            {addProf.nombre && (
              <div style={{ background: "var(--surface-subtle)", borderRadius: 16, padding: "15px 16px", border: `1.5px solid ${(FAC_COLOR[addProf.facultad] || B)}40`, position: "relative", overflow: "hidden" }}>
                <div className="prof-card-accent-bar" style={{ background: FAC_COLOR[addProf.facultad] || B }} />
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 10.5, color: "var(--text-light)", marginBottom: 9, fontWeight: 700, letterSpacing: 0.5 }}>VISTA PREVIA DE LA TARJETA</div>
                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <Avatar name={capitalizeName(addProf.nombre)} fac={addProf.facultad} size={46} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontFamily: "var(--font-display)", fontSize: 15.5, fontWeight: 700, color: "var(--text-dark)" }}>{capitalizeName(addProf.nombre)}</div>
                    <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2, fontWeight: 600 }}>{addProf.facultad}{canonicalPreviewNuevo && ` · ${canonicalPreviewNuevo}`}</div>
                  </div>
                </div>
              </div>
            )}
          </div>
          
          {/* Columna Derecha: Reseña Inicial */}
          <div style={{ minWidth: 0, display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingBottom: 14, borderBottom: "1px solid var(--border-color)", marginBottom: 18, gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
                <span className="step-number step-number--orange">02</span>
                <div>
                  <div className="section-kicker section-kicker--amber" style={{ marginBottom: 2 }}>CALIFICACIÓN // PASO 02</div>
                  <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, color: "var(--text-dark)", fontSize: 17.5 }}>Tu primera reseña</div>
                  <div style={{ fontSize: 12, color: "var(--text-muted)", fontWeight: 600 }}>{addProf.incluirResena ? "Incluir calificación inicial" : "Solo registrar al docente"}</div>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={addProf.incluirResena}
                aria-label="Incluir calificación inicial"
                onClick={() => setAddProf(p => ({ ...p, incluirResena: !p.incluirResena }))}
                style={{
                  width: 48,
                  height: 28,
                  background: addProf.incluirResena ? "var(--primary-blue)" : "var(--border-strong)",
                  borderRadius: 14,
                  border: "none",
                  position: "relative",
                  cursor: "pointer",
                  transition: "background 0.25s",
                  flexShrink: 0
                }}
              >
                <span style={{ width: 22, height: 22, background: "#fff", borderRadius: "50%", position: "absolute", top: 3, left: addProf.incluirResena ? 23 : 3, transition: "left 0.25s", boxShadow: "0 2px 4px rgba(0,0,0,0.2)" }} />
              </button>
            </div>

            {addProf.incluirResena ? (
              <>
                {(() => {
                  const ratedVals = CRIT.map(c => Number(addProf[c] || 0)).filter(v => v > 0);
                  const liveAvg = ratedVals.length === CRIT.length ? avg(ratedVals) : 0;
                  return (
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 10, flexWrap: "wrap" }}>
                      <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 700, color: "var(--text-muted)", letterSpacing: 0.4, textTransform: "uppercase" }}>
                        Califica los 4 criterios <span style={{ color: "var(--orange-text)" }}>*</span>
                      </div>
                      <span
                        className="pill font-mono tabular-nums"
                        style={{
                          fontSize: 11,
                          padding: "3px 9px",
                          background: liveAvg > 0 ? `${ratingColor(liveAvg)}1a` : "var(--surface-subtle)",
                          color: liveAvg > 0 ? ratingColor(liveAvg) : "var(--text-light)",
                          border: `1px solid ${liveAvg > 0 ? `${ratingColor(liveAvg)}40` : "var(--border-color)"}`
                        }}
                      >
                        {liveAvg > 0 ? `Promedio: ${liveAvg.toFixed(1)} ★` : `${ratedVals.length}/4 criterios`}
                      </span>
                    </div>
                  );
                })()}
                <div className="crit-input-grid" style={{ marginBottom: 18 }}>
                  {CRIT.map(c => (
                    <div key={c} className={`crit-box${addProf[c] > 0 ? " active" : ""}`} style={{ padding: "12px 14px" }}>
                      <div style={{ fontSize: 12.5, color: "var(--text-dark)", marginBottom: 6, fontWeight: 700 }}>{CRIT_ICON[c]} {CRIT_LABEL[c]}</div>
                      <Stars value={addProf[c]} onChange={v => setAddProf(prev => ({ ...prev, [c]: v }))} size={22} gap={2} />
                      {addProf[c] > 0 && <div style={{ fontSize: 11.5, color: ratingColor(addProf[c]), fontWeight: 700, marginTop: 4 }}>{ratingLabel(addProf[c])}</div>}
                    </div>
                  ))}
                </div>

                <div style={{ fontSize: 12, fontWeight: 800, color: "var(--text-light)", marginBottom: 8, letterSpacing: 0.4 }}>DATOS OPCIONALES DEL ALUMNO</div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10, marginBottom: 12 }}>
                  <select className="input" style={{ padding: "10px 12px", fontSize: 13, cursor: "pointer" }} value={addProf.facultadAlumno}
                    onChange={e => setAddProf(prev => ({ ...prev, facultadAlumno: e.target.value, carrera: "" }))}>
                    <option value="">🏫 Tu facultad...</option>
                    {FACULTADES_FORM.map(f => <option key={f} value={f}>{f}</option>)}
                  </select>
                  <select className="input" style={{ padding: "10px 12px", fontSize: 13, cursor: "pointer" }} value={addProf.carrera}
                    onChange={e => {
                      const val = e.target.value;
                      const matchFac = Object.keys(carreras || {}).find(fac => carreras[fac].includes(val));
                      setAddProf(prev => ({ ...prev, carrera: val, ...(matchFac && !prev.facultadAlumno ? { facultadAlumno: matchFac } : {}) }));
                    }}
                    disabled={carrerasForm.length === 0}>
                    <option value="">🎓 Tu carrera...</option>
                    {carrerasForm.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div style={{ marginBottom: 16, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))", gap: 10 }}>
                  <select className="input" style={{ padding: "10px 12px", fontSize: 13, cursor: "pointer" }} value={addProf.ciclo || ""}
                    onChange={e => setAddProf(prev => ({ ...prev, ciclo: e.target.value }))}>
                    <option value="">📅 Ciclo cursado...</option>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => <option key={n} value={String(n)}>Ciclo {n}</option>)}
                  </select>
                  <select className="input" style={{ padding: "10px 12px", fontSize: 13, cursor: "pointer" }} value={addProf.semestre || ""}
                    onChange={e => setAddProf(prev => ({ ...prev, semestre: e.target.value }))}>
                    <option value="">🗓️ Semestre...</option>
                    {SEMESTRES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>

                <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 700, color: "var(--text-muted)", marginBottom: 8, letterSpacing: 0.4, textTransform: "uppercase" }}>Tu comentario <span style={{ color: "var(--orange-text)" }}>*</span></div>
                <textarea className="textarea" style={{ fontSize: 14, padding: 13, minHeight: 98 }} value={addProf.texto} onChange={e => { if (e.target.value.length <= 500) setAddProf(prev => ({ ...prev, texto: e.target.value })); }} placeholder="¿Cómo explica? ¿Qué tal sus exámenes y trato con los alumnos?" maxLength={500} />
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 6 }}>
                  <span className="font-mono tabular-nums" style={{ fontSize: 11.5, color: addProf.texto.length >= 450 ? "var(--danger-text)" : "var(--text-light)", fontWeight: 600 }}>{addProf.texto.length} / 500</span>
                  {addProf.texto.length > 0 && addProf.texto.length < 20 && (
                    <span style={{ fontSize: 11.5, color: "var(--orange-text)", fontWeight: 700 }}>Faltan {20 - addProf.texto.length} caracteres</span>
                  )}
                  {addProf.texto.length >= 20 && (
                    <span style={{ fontSize: 11.5, color: "var(--green-text)", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 4 }}>
                      <CheckIcon size={12} /> Comentario listo
                    </span>
                  )}
                </div>
              </>
            ) : (
              <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 12, color: "var(--text-muted)", background: "var(--surface-subtle)", border: "1px dashed var(--border-strong)", borderRadius: 16, padding: 28, margin: "8px 0" }}>
                <div style={{ width: 48, height: 48, borderRadius: 14, background: "var(--light-blue)", color: "var(--blue-text)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <SparklesIcon size={24} />
                </div>
                <div style={{ textAlign: "center", fontSize: 13.5, fontWeight: 600, color: "var(--text-muted)", lineHeight: 1.55, maxWidth: 320 }}>
                  El profesor se registrará sin reseña inicial y aparecerá en la sección <strong>“Recién agregados”</strong> para que otros alumnos lo califiquen.
                </div>
              </div>
            )}
            
            <div style={{ marginTop: "auto", paddingTop: 20 }}>
              <button className="btn btn-blue" onClick={submitAddProf} style={{ width: "100%", padding: "16px", fontSize: 15.5, borderRadius: 14 }}>
                {addProf.incluirResena ? "🚀 Registrar Profesor y Publicar Reseña" : "➕ Registrar Profesor"}
              </button>
            </div>
          </div>
        </div>
      )}

      {addMode === "curso" && (
        <div className="bento-card card-pad fade-in" style={{ display: "flex", flexDirection: "column", gap: 20, "--bento-accent": "#f97316" }}>
          <div className="prof-card-accent-bar" style={{ background: "linear-gradient(90deg, #fb923c, #ec4899, #38bdf8)" }} />
          <div>
            <div className="section-kicker section-kicker--amber" style={{ marginBottom: 6 }}>ASIGNACIÓN // NUEVO CURSO EN PERFIL</div>
            <label htmlFor="assign-prof-search" style={{ fontFamily: "var(--font-display)", fontSize: 16, fontWeight: 700, color: "var(--text-dark)", display: "block", marginBottom: 9 }}>
              1. Busca y selecciona al profesor existente
            </label>
            <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
              <span style={{ position: "absolute", left: 13, color: "var(--text-light)", pointerEvents: "none", display: "flex", alignItems: "center" }}>
                <SearchIcon size={15} />
              </span>
              <input id="assign-prof-search" className="input" placeholder="Escribe el nombre o apellido del profesor..." autoComplete="off"
                style={{ paddingLeft: 38, paddingRight: (addProfSel || addProf.nombre) ? 36 : 14 }}
                value={addProfSel ? addProfSel.nombre : addProf.nombre}
                onChange={e => { setAddProf(p => ({ ...p, nombre: e.target.value })); setAddProfSel(null); }} />
              {(addProfSel || addProf.nombre) && (
                <button
                  type="button"
                  aria-label="Limpiar búsqueda de profesor"
                  onClick={() => { setAddProfSel(null); setAddProf(p => ({ ...p, nombre: "" })); }}
                  style={{ position: "absolute", right: 10, width: 24, height: 24, borderRadius: "50%", border: "none", background: "var(--ghost-bg)", color: "var(--text-muted)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
                >
                  <CloseIcon size={12} />
                </button>
              )}
            </div>
            {!addProfSel && addProf.nombre.trim().length >= 2 && (
              <div style={{ marginTop: 8, border: "1.5px solid var(--border-color)", borderRadius: 14, overflow: "hidden", background: "var(--card-bg)", boxShadow: "var(--shadow-md)" }}>
                {profesores
                  .map(p => ({ p, sim: similarity(p.nombre, addProf.nombre) }))
                  .filter(x => x.sim > 0.3 || normalizeText(x.p.nombre).includes(normalizeText(addProf.nombre)))
                  .sort((a, b) => b.sim - a.sim)
                  .slice(0, 6)
                  .map(({ p }, i) => (
                    <div key={p.id} onClick={() => setAddProfSel(p)}
                      style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 16px", borderTop: i > 0 ? "1px solid var(--border-color)" : "none", cursor: "pointer", transition: "background .2s" }}
                      onMouseEnter={e => e.currentTarget.style.background = "var(--ghost-bg)"} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                      <Avatar name={p.nombre} fac={p.facultad} size={40} />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 14, fontWeight: 800, color: "var(--text-dark)" }}>{p.nombre}</div>
                        <div style={{ fontSize: 12, color: "var(--text-light)", marginTop: 2 }}>{p.facultad}</div>
                      </div>
                      <span style={{ fontSize: 12, fontWeight: 800, color: "var(--primary-blue)" }}>Elegir →</span>
                    </div>
                  ))}
              </div>
            )}
          </div>

          {addProfSel && (
            <div className="fade-in agregar-grid">
              <div style={{ background: "var(--ghost-bg)", borderRadius: 16, padding: "18px 20px", border: `1.5px solid ${FAC_COLOR[addProfSel.facultad] || B}40` }}>
                <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 14, flexWrap: "wrap" }}>
                  <Avatar name={addProfSel.nombre} fac={addProfSel.facultad} size={52} />
                  <div style={{ flex: 1, minWidth: 160 }}>
                    <div style={{ fontSize: 16, fontWeight: 800, color: "var(--text-dark)" }}>{addProfSel.nombre}</div>
                    <div style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 2, fontWeight: 600 }}>{addProfSel.facultad}</div>
                  </div>
                  <button type="button" className="btn btn-ghost" style={{ fontSize: 12, padding: "6px 12px", minHeight: 34 }} onClick={() => { setAddProfSel(null); setAddProf(p => ({ ...p, nombre: "" })); setAddCursosPend([]); setAddCurso(""); setCursoMsg(""); setAddCursoSede([]); setAddCursoFac([]); }}>
                    <CloseIcon size={12} />
                    <span>Cambiar profesor</span>
                  </button>
                </div>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 10.5, color: "var(--text-light)", marginBottom: 8, fontWeight: 700, letterSpacing: 0.5 }}>CURSOS QUE YA TIENE REGISTRADOS:</div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {(addProfSel.cursos || []).map(c => (
                    <span key={c} className="badge-course" style={{ maxWidth: "none", padding: "5px 12px", fontSize: 12.5 }}>
                      <BookIcon size={12} style={{ color: "var(--text-light)" }} />
                      <span>{c}</span>
                    </span>
                  ))}
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 18, minWidth: 0 }}>
                <div>
                  <label style={{ fontSize: 14, fontWeight: 700, color: "var(--text-dark)", display: "block", marginBottom: 8 }}>
                    2. Escribe o elige los cursos que dicta <span style={{ fontWeight: 500, color: "var(--text-light)" }}>(puedes añadir varios y guardarlos juntos)</span>
                  </label>
                  <div style={{ display: "flex", gap: 8, alignItems: "stretch" }}>
                    <input
                      className="input"
                      value={addCurso}
                      onChange={e => { setAddCurso(e.target.value); if (cursoMsg) setCursoMsg(""); }}
                      onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addToList(); } }}
                      placeholder="Ej. Cálculo II, Bioquímica..."
                      autoComplete="off"
                      list="cursosGlobalList"
                      style={{ flex: 1, minWidth: 0 }}
                    />
                    <button
                      type="button"
                      className="btn btn-blue"
                      onClick={() => addToList()}
                      disabled={!addCurso.trim()}
                      style={{ flexShrink: 0, padding: "0 16px", fontSize: 13.5 }}
                      aria-label="Añadir curso a la lista"
                    >
                      <PlusIcon size={15} />
                      <span>Añadir</span>
                    </button>
                  </div>
                  {cursoMsg && (
                    <div role="alert" style={{ marginTop: 8, padding: "8px 12px", borderRadius: 10, background: "var(--warn-bg)", border: "1.5px solid var(--warn-border)", color: "var(--warn-text)", fontSize: 12.5, fontWeight: 700 }}>
                      {cursoMsg}
                    </div>
                  )}

                  {addCursosPend.length > 0 && (
                    <div className="fade-in" style={{ marginTop: 12, padding: "12px 14px", borderRadius: 14, background: "var(--light-blue)", border: "1.5px solid var(--primary-blue)" }}>
                      <div style={{ fontFamily: "var(--font-mono)", fontSize: 10.5, fontWeight: 700, letterSpacing: 0.5, textTransform: "uppercase", color: "var(--blue-text)", marginBottom: 8 }}>
                        Por guardar ({addCursosPend.length})
                      </div>
                      <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
                        {addCursosPend.map(c => (
                          <span key={c} className="choice-pill" style={{ background: "var(--card-bg)", color: "var(--text-dark)", borderColor: "var(--primary-blue)", minHeight: 32, padding: "4px 6px 4px 12px", fontSize: 12.5, gap: 6, cursor: "default" }}>
                            <BookIcon size={11} style={{ color: "var(--blue-text)" }} />
                            <span>{c}</span>
                            <button type="button" onClick={() => removeFromList(c)} aria-label={`Quitar ${c} de la lista`} style={{ border: "none", background: "var(--ghost-bg)", color: "var(--text-muted)", width: 20, height: 20, borderRadius: "50%", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer", padding: 0 }}>
                              <CloseIcon size={10} />
                            </button>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {sugeridosFac.length > 0 && (
                    <div style={{ marginTop: 12 }}>
                      <div style={{ fontFamily: "var(--font-mono)", fontSize: 10.5, color: "var(--text-light)", marginBottom: 7, fontWeight: 700, letterSpacing: 0.4, textTransform: "uppercase" }}>
                        Frecuentes en su facultad (toca para añadir)
                      </div>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        {sugeridosFac.map(c => (
                          <button key={c} type="button" onClick={() => addToList(c)} className="choice-pill" style={{ background: "var(--card-bg)", color: "var(--text-dark)", borderColor: "var(--border-color)", minHeight: 32, padding: "4px 12px", fontSize: 12 }}>
                            <PlusIcon size={11} style={{ color: "var(--primary-blue)" }} />
                            <span>{c}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  <datalist id="cursosGlobalList">
                    {cursosGlobal.map(c => <option key={c} value={c} />)}
                  </datalist>
                  <CourseAssistFeedback
                    value={addCurso}
                    onSelect={c => addToList(c)}
                    cursosGlobal={cursosGlobal}
                    activeColor={FAC_COLOR[addProfSel.facultad] || B}
                  />

                  <label style={{ fontSize: 13, fontWeight: 700, color: "var(--text-dark)", display: "block", marginBottom: 8, marginTop: 18 }}>
                    Añadir Nuevas Sedes <span style={{ fontWeight: 500, color: "var(--text-light)" }}>(Opcional)</span>
                  </label>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {SEDES.filter(s => !(addProfSel.sedes || [addProfSel.sede]).includes(s)).map(s => {
                      const isSelected = addCursoSede.includes(s);
                      const sedeColors = { "Villa": "#2563EB", "Norte": "#059669", "Aramburú": "#D97706", "Ate": "#7C3AED" };
                      const c = sedeColors[s] || B;
                      return (
                        <button key={s} type="button" className="choice-pill" aria-pressed={isSelected} onClick={() => {
                          if (isSelected) setAddCursoSede(addCursoSede.filter(x => x !== s));
                          else setAddCursoSede([...addCursoSede, s]);
                        }}
                        style={{ 
                          background: isSelected ? c : "var(--surface-subtle)",
                          color: isSelected ? "#fff" : "var(--text-medium)",
                          borderColor: isSelected ? c : "var(--border-color)",
                          boxShadow: isSelected ? `0 4px 12px ${c}38` : "none"
                        }}>
                          <PinIcon size={12} />
                          <span>{s}</span>
                        </button>
                      );
                    })}
                    {SEDES.filter(s => !(addProfSel.sedes || [addProfSel.sede]).includes(s)).length === 0 && (
                      <div style={{ fontSize: 12, color: "var(--text-light)" }}>Este profesor ya tiene todas las sedes registradas.</div>
                    )}
                  </div>

                  <label style={{ fontSize: 13, fontWeight: 700, color: "var(--text-dark)", display: "block", marginBottom: 8, marginTop: 16 }}>
                    Añadir Nuevas Facultades <span style={{ fontWeight: 500, color: "var(--text-light)" }}>(Opcional)</span>
                  </label>
                  <div className="faculty-picker-grid">
                    {FACULTADES.filter(f => f !== "Todas" && !(addProfSel.facultades || [addProfSel.facultad]).includes(f)).map(f => {
                      const isSelected = addCursoFac.includes(f);
                      const c = FAC_COLOR[f] || B;
                      return (
                        <button key={f} type="button" className="faculty-picker-btn" title={f} aria-pressed={isSelected} onClick={() => {
                          if (isSelected) setAddCursoFac(addCursoFac.filter(x => x !== f));
                          else setAddCursoFac([...addCursoFac, f]);
                        }}
                        style={{ 
                          background: isSelected ? c : "var(--surface-subtle)",
                          color: isSelected ? "#fff" : "var(--text-medium)",
                          borderColor: isSelected ? c : "var(--border-color)",
                          boxShadow: isSelected ? `0 4px 12px ${c}38` : "none"
                        }}>
                          {isSelected ? <CheckIcon size={12} /> : <span style={{ width: 7, height: 7, borderRadius: "50%", background: c, flexShrink: 0 }} />}
                          <span className="faculty-picker-label">{shortFaculty(f)}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn-orange"
                  disabled={totalAGuardar === 0 || savingCursos}
                  onClick={async () => {
                    if (savingCursos) return;
                    setSavingCursos(true);
                    try {
                      await submitAgregarCurso();
                    } finally {
                      setSavingCursos(false);
                    }
                  }}
                  style={{ width: "100%", padding: "15px", fontSize: 15, borderRadius: 14 }}
                >
                  <BookIcon size={16} />
                  <span>
                    {savingCursos
                      ? "Guardando..."
                      : totalAGuardar > 1
                        ? `Guardar ${totalAGuardar} cursos en ${addProfSel.nombre}`
                        : `Guardar curso en ${addProfSel.nombre}`}
                  </span>
                </button>
                <Link
                  to={`/profesor/${addProfSel.id}`}
                  className="btn btn-ghost"
                  style={{ width: "100%", padding: "12px", fontSize: 13.5, borderRadius: 14, textDecoration: "none" }}
                >
                  Ver perfil de {addProfSel.nombre.split(" ")[0]} →
                </Link>
              </div>
            </div>
          )}

          {!addProfSel && (
            <div style={{ textAlign: "center", padding: "32px 16px", color: "var(--text-light)", fontSize: 14, fontWeight: 600, background: "var(--ghost-bg)", borderRadius: 14 }}>
              👆 Escribe arriba el nombre del profesor para seleccionarlo y añadirle su nuevo curso.
            </div>
          )}
        </div>
      )}
    </div>
  );
};
