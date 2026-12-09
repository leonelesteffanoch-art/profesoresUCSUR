import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { SeoHead } from "../components/SEO/SeoHead.jsx";
import {
  AlertTriangleIcon,
  ArrowDownIcon,
  ArrowRightIcon,
  CheckIcon,
  HeartIcon,
  LightbulbIcon,
  ShieldIcon,
  SparklesIcon,
  UsersIcon,
} from "../components/UI/Icons.jsx";
import { FAC_COLOR } from "../constants.js";
import { fetchAcercaLecturasCount, incrementAcercaLecturasRpc } from "../services/dataService.js";
import { normalizeText } from "../utils/helpers.js";

const ACERCA_READ_KEY = "rmp_acerca_lectura_v1";

const DOCENTES_DESTACADOS = [
  {
    nombre: "Rolando Garro Aponte",
    tag: "Vocación y dominio",
    accent: "#38bdf8",
    nota: "Claridad al explicar, dominio total y compromiso real con sus alumnos.",
  },
  {
    nombre: "Bernard Pavel Barreto Veliz",
    tag: "Guía académica",
    accent: "#f97316",
    nota: "Impulsa a pensar como profesional y exige con verdadero criterio.",
  },
  {
    nombre: "Juan Carlos Quesada",
    tag: "Exigencia y cercanía",
    accent: "#a855f7",
    nota: "Convierte cursos clave en aprendizajes que se quedan para toda la vida.",
  },
];

const PRINCIPIOS_BENTO = [
  {
    id: "creador",
    span: "wide",
    eyebrow: "01 · HECHO A PULSO",
    titulo: "Diseñado y programado por un solo estudiante.",
    texto: (
      <>
        Sin empresas ni equipos grandes: este proyecto nació de un{" "}
        <em className="acerca-em">estudiante de la UCSUR</em>, entre código, café y el apoyo de{" "}
        <em className="acerca-em acerca-em--pink">Antigravity</em> para volverlo una herramienta útil para todos.
      </>
    ),
    icono: HeartIcon,
    accent: "#ec4899",
  },
  {
    id: "anonimato",
    span: "narrow",
    eyebrow: "02 · PRIVACIDAD",
    titulo: "100% anónimo, sin cuentas ni rastros.",
    texto: (
      <>
        Sin registros ni correos institucionales: comparte tu experiencia con{" "}
        <em className="acerca-em">total tranquilidad</em> y sin miedo a represalias.
      </>
    ),
    icono: ShieldIcon,
    accent: "#34d399",
  },
  {
    id: "moderacion",
    span: "narrow",
    eyebrow: "03 · RESPETO",
    titulo: "Crítica firme, cero hostilidad.",
    texto: (
      <>
        Evaluamos enseñanza, claridad, trato y exigencia. Insultos o datos privados{" "}
        <em className="acerca-em">se reportan</em> y se retiran en moderación.
      </>
    ),
    icono: CheckIcon,
    accent: "#fb923c",
  },
  {
    id: "colaboracion",
    span: "wide",
    eyebrow: "04 · COMUNIDAD",
    titulo: "Una guía viva que crece contigo.",
    texto: (
      <>
        Iniciativa <em className="acerca-em">100% independiente</em> de la universidad: cualquiera puede sumar
        profesores, cursos, pedir secciones adicionales o escribir al buzón.
      </>
    ),
    icono: UsersIcon,
    accent: "#38bdf8",
  },
];

const CHAPTERS = [
  { id: "origen", label: "01 · Origen" },
  { id: "contraste", label: "02 · Contraste" },
  { id: "principios", label: "03 · Creador & Principios" },
  { id: "manifiesto", label: "04 · Manifiesto" },
];

function useRevealObserver() {
  const ref = useRef(null);
  const [visible, setVisible] = useState(() => {
    if (typeof window === "undefined") return true;
    return window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches || !("IntersectionObserver" in window);
  });

  useEffect(() => {
    if (visible || !ref.current || typeof IntersectionObserver === "undefined") return;
    const node = ref.current;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  return [ref, visible];
}

function RevealBlock({ children, className = "", delay = 0 }) {
  const [ref, visible] = useRevealObserver();
  return (
    <div
      ref={ref}
      className={`acerca-reveal${visible ? " is-visible" : ""}${className ? ` ${className}` : ""}`}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  );
}

export const Acerca = ({ navigate, profesores = [] }) => {
  const [scrollPct, setScrollPct] = useState(0);
  const [activeChapter, setActiveChapter] = useState("origen");
  const [lecturasCount, setLecturasCount] = useState(null);
  const [lecturaEnviando, setLecturaEnviando] = useState(false);
  const [yaLeyoHastaElFinal, setYaLeyoHastaElFinal] = useState(() => {
    try {
      return localStorage.getItem(ACERCA_READ_KEY) === "true";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    let cancelled = false;
    fetchAcercaLecturasCount()
      .then((count) => {
        if (!cancelled) setLecturasCount(count);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const handleConfirmarLectura = async () => {
    if (yaLeyoHastaElFinal || lecturaEnviando) return;
    setLecturaEnviando(true);
    setYaLeyoHastaElFinal(true);
    setLecturasCount((prev) => (prev === null ? 1 : prev + 1));
    try {
      localStorage.setItem(ACERCA_READ_KEY, "true");
    } catch {
      // Ignora bloqueo de almacenamiento en modo privado
    }
    try {
      const nextCount = await incrementAcercaLecturasRpc();
      if (Number.isFinite(nextCount) && nextCount > 0) {
        setLecturasCount(nextCount);
      }
    } catch {
      // Mantiene el reconocimiento anónimo local si aún no se creó la RPC en Supabase
    } finally {
      setLecturaEnviando(false);
    }
  };

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const total = Math.max(1, doc.scrollHeight - window.innerHeight);
      setScrollPct(Math.min(100, Math.max(0, (window.scrollY / total) * 100)));

      for (let i = CHAPTERS.length - 1; i >= 0; i -= 1) {
        const el = document.getElementById(CHAPTERS[i].id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= window.innerHeight * 0.42) {
            setActiveChapter(CHAPTERS[i].id);
            break;
          }
        }
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const stats = useMemo(() => {
    const totalProfs = profesores.length;
    const totalResenas = profesores.reduce((acc, p) => acc + (p.totalReseñas || 0), 0);
    const totalCursos = new Set(profesores.flatMap((p) => p.cursos || [])).size;
    return { totalProfs, totalResenas, totalCursos };
  }, [profesores]);

  const docentesMatched = useMemo(() => {
    return DOCENTES_DESTACADOS.map((item) => {
      const target = normalizeText(item.nombre);
      const match = profesores.find((p) => {
        const norm = normalizeText(p.nombre);
        return norm === target || norm.includes(target) || target.includes(norm);
      });
      return { ...item, prof: match || null };
    });
  }, [profesores]);

  const jumpTo = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="acerca-cinema">
      <SeoHead routeKey="acerca" />

      {/* Barra superior horizontal estilo Apple (sin solapar el contenido) */}
      <div className="acerca-subnav-wrap">
        <div className="acerca-progress-track" aria-hidden="true">
          <div className="acerca-progress-fill" style={{ width: `${scrollPct}%` }} />
        </div>
        <nav className="acerca-container acerca-subnav" aria-label="Capítulos de la historia">
          <span className="acerca-subnav-brand">
            <SparklesIcon size={13} style={{ color: "#fb923c" }} />
            <span>HISTORIA &amp; PROPÓSITO</span>
          </span>
          <div className="acerca-subnav-pills hide-scrollbar">
            {CHAPTERS.map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => jumpTo(ch.id)}
                className={`acerca-chapter-pill${activeChapter === ch.id ? " is-active" : ""}`}
              >
                {ch.label}
              </button>
            ))}
          </div>
        </nav>
      </div>

      {/* HERO CINEMATOGRÁFICO FULL-BLEED ESTILO ROCKSTAR / APPLE */}
      <section className="acerca-hero" aria-label="Introducción">
        <div className="acerca-hero-aura acerca-hero-aura--blue" aria-hidden="true" />
        <div className="acerca-hero-aura acerca-hero-aura--amber" aria-hidden="true" />
        <div className="acerca-hero-aura acerca-hero-aura--violet" aria-hidden="true" />
        <div className="acerca-hero-grid" aria-hidden="true" />
        <div className="acerca-hero-beam" aria-hidden="true" />

        <div className="acerca-container acerca-hero-inner">
          <div className="acerca-eyebrow fade-in">
            <SparklesIcon size={13} style={{ color: "#fde68a" }} />
            <span>UCSUR · PROYECTO ESTUDIANTIL INDEPENDIENTE</span>
          </div>

          <h1 className="acerca-hero-title fade-in">
            Un buen maestro
            <span className="acerca-hero-gradient">
              <em>te cambia la carrera.</em>
            </span>
          </h1>

          <p className="acerca-hero-lead fade-in">
            No nació solo para ver notas: nació de vivir en carne propia cómo{" "}
            <em className="acerca-em">un verdadero mentor en el primer ciclo</em> te hace amar tu carrera.
          </p>

          <div className="acerca-hero-actions fade-in">
            <button type="button" className="acerca-btn-primary" onClick={() => jumpTo("origen")}>
              <span>Descubrir la historia</span>
              <ArrowDownIcon size={15} />
            </button>
            <button type="button" className="acerca-btn-glass" onClick={() => navigate("home")}>
              <span>Explorar docentes</span>
              <ArrowRightIcon size={15} />
            </button>
          </div>

          {/* Telemetría viva */}
          <div className="acerca-telemetry fade-in" role="list" aria-label="Cifras de la comunidad">
            <div className="acerca-telemetry-item" role="listitem">
              <span className="acerca-telemetry-val acerca-telemetry-val--cyan">
                {stats.totalProfs > 0 ? `+${stats.totalProfs}` : "UCSUR"}
              </span>
              <span className="acerca-telemetry-lbl">Docentes registrados</span>
            </div>
            <div className="acerca-telemetry-sep" aria-hidden="true" />
            <div className="acerca-telemetry-item" role="listitem">
              <span className="acerca-telemetry-val acerca-telemetry-val--pink">
                {stats.totalResenas > 0 ? `+${stats.totalResenas}` : "Reales"}
              </span>
              <span className="acerca-telemetry-lbl">Reseñas anónimas</span>
            </div>
            <div className="acerca-telemetry-sep" aria-hidden="true" />
            <div className="acerca-telemetry-item" role="listitem">
              <span className="acerca-telemetry-val acerca-telemetry-val--violet">
                {stats.totalCursos > 0 ? `+${stats.totalCursos}` : "Todas"}
              </span>
              <span className="acerca-telemetry-lbl">Cursos y facultades</span>
            </div>
            <div className="acerca-telemetry-sep" aria-hidden="true" />
            <div className="acerca-telemetry-item" role="listitem">
              <span className="acerca-telemetry-val acerca-telemetry-val--accent">1</span>
              <span className="acerca-telemetry-lbl">Estudiante creador</span>
            </div>
          </div>
        </div>
      </section>

      {/* CAPÍTULO 01: EL ORIGEN Y HOMENAJE AL PRIMER MENTOR */}
      <section id="origen" className="acerca-section acerca-section--story">
        <div className="acerca-story-glow" aria-hidden="true" />
        <div className="acerca-container">
          <RevealBlock>
            <div className="acerca-story-grid">
              <div className="acerca-story-left">
                <div className="acerca-chapter-num" aria-hidden="true">01</div>
                <div className="acerca-section-tag">CAPÍTULO 01 // EL MENTOR QUE LO INICIÓ TODO</div>
                <h2 className="acerca-section-title">
                  El docente que, a los 16 años, me hizo{" "}
                  <em className="acerca-em acerca-em--amber">amar mi carrera.</em>
                </h2>

                <div className="acerca-milestone-card">
                  <div className="acerca-milestone-badge">
                    HOMENAJE · MI PRIMER MAESTRO (OTRA UNIVERSIDAD)
                  </div>
                  <p className="acerca-milestone-quote">
                    “A pesar de ser decano, enseñaba Introducción con una humildad y paciencia inmensas. Al terminar la
                    clase te escuchaba de verdad y siempre te recordaba.”
                  </p>
                  <div className="acerca-milestone-foot">
                    Con él entendí qué significa enseñar con vocación desde el día uno.
                  </div>
                </div>
              </div>

              <div className="acerca-story-right">
                <p className="acerca-prose acerca-prose--highlight">
                  Antes de la UCSUR pasé por otra universidad. Con 16 años conocí al decano que dictaba{" "}
                  <em className="acerca-em">Introducción a mi carrera</em>: su entrega hizo que me naciera investigar y
                  enamorarme de lo que estudiaba.
                </p>
                <p className="acerca-prose">
                  Me demostró que <em className="acerca-em">un solo gran docente</em> al inicio te da propósito para
                  todos tus ciclos universitarios.
                </p>
                <p className="acerca-prose">
                  Al trasladarme a la Científica del Sur elegí no convalidar y llevar Introducción desde cero. Vivir ese
                  contraste tan marcado fue la chispa que dio vida a esta guía.
                </p>
              </div>
            </div>
          </RevealBlock>
        </div>
      </section>

      {/* CAPÍTULO 02: EL CONTRASTE Y RECONOCIMIENTO */}
      <section id="contraste" className="acerca-section acerca-section--contrast">
        <div className="acerca-contrast-glow" aria-hidden="true" />
        <div className="acerca-container">
          <RevealBlock>
            <div className="acerca-center-head">
              <div className="acerca-section-tag acerca-section-tag--cyan">
                CAPÍTULO 02 // DOS CARAS DE LA ENSEÑANZA
              </div>
              <h2 className="acerca-section-title acerca-section-title--center">
                Mismo curso.{" "}
                <em className="acerca-em acerca-em--gradient">Dos mundos distintos.</em>
              </h2>
              <p className="acerca-center-sub">
                Volver a llevar cursos base me ayudó a entender por qué un docente puede apagar tu motivación... o
                despertar tu mejor versión.
              </p>
            </div>
          </RevealBlock>

          <div className="acerca-compare-grid">
            <RevealBlock delay={40}>
              <article className="acerca-compare-card acerca-compare-card--muted">
                <div className="acerca-compare-kicker">EL IMPACTO DE LA INDIFERENCIA</div>
                <h3 className="acerca-compare-title">Cuando parece no importar</h3>
                <p className="acerca-compare-text">
                  Cuando falta claridad o compromiso en cursos base,{" "}
                  <em className="acerca-em">muchos terminan rechazando partes clave de su propia carrera</em> y sienten
                  que avanzan sin la base que merecen.
                </p>
                <div className="acerca-compare-meta">
                  Sin referencias previas, cada matrícula era una apuesta a ciegas.
                </div>
              </article>
            </RevealBlock>

            <RevealBlock delay={140}>
              <article className="acerca-compare-card acerca-compare-card--bright">
                <div className="acerca-compare-kicker acerca-compare-kicker--blue">VOCACIÓN EN LA CIENTÍFICA</div>
                <h3 className="acerca-compare-title">Maestros que nos impulsan</h3>
                <p className="acerca-compare-text">
                  Por suerte, la UCSUR tiene docentes extraordinarios que{" "}
                  <em className="acerca-em">dominan su materia, comprenden al alumno y nos retan</em> a estar a la
                  altura de nuestra futura profesión.
                </p>
                <div className="acerca-compare-meta acerca-compare-meta--blue">
                  Visibilizar a los buenos maestros eleva el nivel de todos.
                </div>
              </article>
            </RevealBlock>
          </div>

          {/* Muro tributo a docentes inspiradores */}
          <RevealBlock delay={180}>
            <div className="acerca-mentors-wrap">
              <div className="acerca-mentors-head">
                <div>
                  <div className="acerca-section-tag" style={{ marginBottom: 6 }}>
                    RECONOCIMIENTO // DOCENTES QUE DEJAN HUELLA EN UCSUR
                  </div>
                  <h3 className="acerca-mentors-title">
                    Maestros que demuestran{" "}
                    <em className="acerca-em acerca-em--amber">pasión real por formar profesionales</em>
                  </h3>
                </div>
                <button type="button" className="acerca-btn-glass" onClick={() => navigate("ranking")}>
                  <span>Ver Top Ranking</span>
                  <ArrowRightIcon size={14} />
                </button>
              </div>

              <div className="acerca-mentors-grid">
                {docentesMatched.map((item) => {
                  const prof = item.prof;
                  const accent = prof ? FAC_COLOR[prof.facultad] || item.accent : item.accent;
                  const CardContent = (
                    <>
                      <div className="acerca-mentor-top">
                        <span
                          className="acerca-mentor-tag"
                          style={{ borderColor: `${accent}66`, color: accent, background: `${accent}18` }}
                        >
                          {item.tag}
                        </span>
                        {prof && Number(prof.rating) > 0 && (
                          <span className="acerca-mentor-score">★ {Number(prof.rating).toFixed(1)}</span>
                        )}
                      </div>
                      <div className="acerca-mentor-name">{item.nombre}</div>
                      <p className="acerca-mentor-note">{item.nota}</p>
                      <div className="acerca-mentor-foot">
                        {prof ? (
                          <span className="acerca-mentor-link" style={{ color: accent }}>
                            <span>Ver perfil en la plataforma</span>
                            <ArrowRightIcon size={13} />
                          </span>
                        ) : (
                          <span className="acerca-mentor-sub">Reconocimiento del creador</span>
                        )}
                      </div>
                    </>
                  );

                  return prof ? (
                    <Link
                      key={item.nombre}
                      to={`/profesor/${prof.id}`}
                      className="acerca-mentor-card acerca-mentor-card--linked"
                      style={{ "--mentor-accent": accent }}
                    >
                      {CardContent}
                    </Link>
                  ) : (
                    <div
                      key={item.nombre}
                      className="acerca-mentor-card"
                      style={{ "--mentor-accent": accent }}
                    >
                      {CardContent}
                    </div>
                  );
                })}
              </div>
              <p className="acerca-mentors-more">
                ...y muchos otros docentes en cada sede y facultad que{" "}
                <em>enseñan con verdadera vocación</em> cada ciclo.
              </p>
            </div>
          </RevealBlock>
        </div>
      </section>

      {/* CAPÍTULO 03: BENTO GRID DE CREADOR, PRIVACIDAD Y TRANSPARENCIA */}
      <section id="principios" className="acerca-section acerca-section--bento">
        <div className="acerca-bento-glow" aria-hidden="true" />
        <div className="acerca-container">
          <RevealBlock>
            <div className="acerca-center-head">
              <div className="acerca-section-tag acerca-section-tag--pink">
                CAPÍTULO 03 // DETRÁS DEL PROYECTO &amp; PRINCIPIOS
              </div>
              <h2 className="acerca-section-title acerca-section-title--center">
                Hecho por un estudiante.{" "}
                <em className="acerca-em acerca-em--gradient">Pensado para todos.</em>
              </h2>
              <p className="acerca-center-sub">
                Cómo se creó esta plataforma y qué reglas cuidan a los estudiantes y el respeto académico.
              </p>
            </div>
          </RevealBlock>

          <div className="acerca-bento-grid">
            {PRINCIPIOS_BENTO.map((card, i) => {
              const Icon = card.icono;
              return (
                <RevealBlock key={card.id} delay={i * 70} className={`acerca-bento-slot acerca-bento-slot--${card.span}`}>
                  <article className="acerca-bento-card" style={{ "--bento-accent": card.accent }}>
                    <div className="acerca-bento-top">
                      <span className="acerca-bento-eyebrow">{card.eyebrow}</span>
                      <div className="acerca-bento-icon" aria-hidden="true">
                        <Icon size={18} />
                      </div>
                    </div>
                    <h3 className="acerca-bento-title">{card.titulo}</h3>
                    <p className="acerca-bento-text">{card.texto}</p>
                  </article>
                </RevealBlock>
              );
            })}
          </div>
        </div>
      </section>

      {/* CAPÍTULO 04: MANIFIESTO FINAL Y DESCARGO DE RESPONSABILIDAD */}
      <section id="manifiesto" className="acerca-finale">
        <div className="acerca-finale-glow" aria-hidden="true" />
        <div className="acerca-container">
          <div className="acerca-finale-inner">
            <RevealBlock>
              <div className="acerca-section-tag" style={{ justifyContent: "center" }}>
                CAPÍTULO 04 // EL FUTURO ESTÁ EN NUESTRAS MANOS
              </div>
              <blockquote className="acerca-finale-quote">
                “El cambio está en la unión de todos nosotros,{" "}
                <em className="acerca-hero-gradient">no con hostilidad, sino con las acciones.</em>”
              </blockquote>
              <p className="acerca-finale-sub">
                El futuro depende de nosotros como profesionales: construir{" "}
                <em className="acerca-em">una universidad mejor y un país mejor</em> del que todos estemos realmente
                orgullosos de vivir.
              </p>
              <div className="acerca-finale-actions">
                <button type="button" className="acerca-btn-primary" onClick={() => navigate("home")}>
                  <span>Explorar profesores</span>
                  <ArrowRightIcon size={15} />
                </button>
                <button type="button" className="acerca-btn-glass" onClick={() => navigate("feedback")}>
                  <LightbulbIcon size={15} />
                  <span>Escribir al creador / Sugerencias</span>
                </button>
              </div>
            </RevealBlock>
          </div>

          {/* Descargo de responsabilidad al cierre, separado del manifiesto emocional */}
          <RevealBlock delay={100}>
            <div className="acerca-disclaimer-card" role="note" aria-label="Descargo de responsabilidad">
              <div className="acerca-disclaimer-head">
                <div className="acerca-disclaimer-icon" aria-hidden="true">
                  <AlertTriangleIcon size={18} />
                </div>
                <div>
                  <div className="acerca-disclaimer-eyebrow">TRANSPARENCIA LEGAL &amp; ACADÉMICA</div>
                  <h2 className="acerca-disclaimer-title">Descargo de responsabilidad</h2>
                </div>
              </div>
              <div className="acerca-disclaimer-body">
                <p>
                  Plataforma estudiantil independiente: <em className="acerca-em">no avala información privada filtrada</em>.
                  Si ves datos personales sin autorización, repórtalos en la reseña o en{" "}
                  <button
                    type="button"
                    className="acerca-inline-link"
                    onClick={() => navigate("feedback")}
                  >
                    Sugerencias y Reportes
                  </button>{" "}
                  para retirarlos.
                </p>
              </div>
            </div>
          </RevealBlock>

          {/* Reconocimiento anónimo para quienes leen hasta el final */}
          <RevealBlock delay={140}>
            <div className={`acerca-read-card${yaLeyoHastaElFinal ? " is-done" : ""}`}>
              <div className="acerca-read-copy">
                <div className="acerca-read-eyebrow">
                  {yaLeyoHastaElFinal ? "HUELLA ANÓNIMA REGISTRADA" : "SI LLEGASTE HASTA EL FINAL"}
                </div>
                <p className="acerca-read-msg">
                  {yaLeyoHastaElFinal
                    ? "Gracias por tomarte el tiempo de leer esta historia completa. ¡Muchos éxitos este ciclo en la Científica!"
                    : "Gracias por leer hasta aquí. Si esta historia te representó, deja tu señal 100% anónima (solo 1 vez por persona)."}
                </p>
              </div>

              <div className="acerca-read-actions">
                <button
                  type="button"
                  className={`acerca-read-btn${yaLeyoHastaElFinal ? " is-done" : ""}`}
                  onClick={handleConfirmarLectura}
                  disabled={yaLeyoHastaElFinal || lecturaEnviando}
                  aria-pressed={yaLeyoHastaElFinal}
                >
                  <span className="acerca-read-btn-icon" aria-hidden="true">
                    {yaLeyoHastaElFinal ? <CheckIcon size={14} /> : <SparklesIcon size={14} />}
                  </span>
                  <span>
                    {yaLeyoHastaElFinal ? "Leído hasta el final" : "¡Leí hasta el final! · Mucho ánimo"}
                  </span>
                  {lecturasCount !== null && lecturasCount > 0 && (
                    <span className="acerca-read-count font-mono tabular-nums">{lecturasCount}</span>
                  )}
                </button>
                <div className="acerca-read-meta font-mono">
                  {lecturasCount === null || lecturasCount === 0
                    ? "100% anónimo · Sin registro"
                    : yaLeyoHastaElFinal
                    ? lecturasCount === 1
                      ? "Eres el primer estudiante en llegar hasta aquí"
                      : `Tú y ${lecturasCount - 1} ${lecturasCount - 1 === 1 ? "estudiante más llegaron" : "estudiantes más llegaron"} al final`
                    : `${lecturasCount} ${lecturasCount === 1 ? "persona llegó" : "personas llegaron"} hasta aquí`}
                </div>
              </div>
            </div>
          </RevealBlock>
        </div>
      </section>
    </div>
  );
};
