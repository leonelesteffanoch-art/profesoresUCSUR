import { useEffect, useMemo, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import {
  ArrowDownIcon,
  ArrowRightIcon,
  BookIcon,
  CheckIcon,
  LightbulbIcon,
  ShieldIcon,
  SparklesIcon,
  UsersIcon,
} from "../components/UI/Icons.jsx";
import { FAC_COLOR } from "../constants.js";
import { normalizeText } from "../utils/helpers.js";

const DOCENTES_DESTACADOS = [
  {
    nombre: "Rolando Garro Aponte",
    tag: "Vocación y dominio",
    nota: "Referente por su capacidad de enseñar, claridad en clase y compromiso genuino con sus alumnos.",
  },
  {
    nombre: "Bernard Parreto Veliz",
    tag: "Guía académica",
    nota: "Reconocido por impulsar a los estudiantes a pensar como profesionales y exigir con criterio.",
  },
  {
    nombre: "Juan Carlos Quesada",
    tag: "Exigencia y cercanía",
    nota: "Ejemplo de cómo la pasión por enseñar transforma cursos clave en aprendizajes que quedan.",
  },
];

const PRINCIPIOS_BENTO = [
  {
    id: "independiente",
    span: "wide",
    eyebrow: "01 · INDEPENDENCIA",
    titulo: "Creada por y para estudiantes, sin afiliación institucional.",
    texto:
      "ProfesoresUCSUR es una iniciativa estudiantil independiente. No pertenece ni está administrada por la Universidad Científica del Sur. Cada calificación y reseña refleja únicamente la experiencia individual de quien cursó la materia.",
    icono: BookIcon,
    accent: "#38bdf8",
  },
  {
    id: "anonimato",
    span: "narrow",
    eyebrow: "02 · PRIVACIDAD",
    titulo: "100% anónimo, sin cuentas ni rastros.",
    texto:
      "No pedimos registro ni correos institucionales. Queremos que puedas compartir tu experiencia académica con total tranquilidad.",
    icono: ShieldIcon,
    accent: "#34d399",
  },
  {
    id: "moderacion",
    span: "narrow",
    eyebrow: "03 · RESPETO",
    titulo: "Crítica académica firme, cero hostilidad.",
    texto:
      "La comunidad puede reportar reseñas con insultos personales, difamación o datos privados. Evaluamos enseñanza, metodología, trato y exigencia.",
    icono: CheckIcon,
    accent: "#fb923c",
  },
  {
    id: "colaboracion",
    span: "wide",
    eyebrow: "04 · COMUNIDAD",
    titulo: "Una guía viva que mejora con cada aporte tuyo.",
    texto:
      "Puedes registrar docentes nuevos, asignar cursos adicionales desde cualquier perfil, solicitar secciones de mejora y escribir directamente al buzón si encuentras algún error o tienes una idea.",
    icono: UsersIcon,
    accent: "#a78bfa",
  },
];

const CHAPTERS = [
  { id: "origen", label: "01 Origen" },
  { id: "contraste", label: "02 Contraste" },
  { id: "principios", label: "03 Principios" },
  { id: "manifiesto", label: "04 Manifiesto" },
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
      { threshold: 0.14, rootMargin: "0px 0px -40px 0px" }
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
      <Helmet>
        <title>Sobre la plataforma | ProfesoresUCSUR</title>
        <meta
          name="description"
          content="La historia detrás de ProfesoresUCSUR: por qué nació esta plataforma estudiantil para la Universidad Científica del Sur, nuestros principios y compromiso con el anonimato."
        />
      </Helmet>

      {/* Barra de lectura superior estilo Apple / Rockstar */}
      <div className="acerca-progress-track" aria-hidden="true">
        <div className="acerca-progress-fill" style={{ width: `${scrollPct}%` }} />
      </div>

      {/* Navegación rápida de capítulos (escritorio) */}
      <nav className="acerca-chapter-rail" aria-label="Capítulos de la historia">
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
      </nav>

      {/* HERO CINEMATOGRÁFICO FULL-BLEED */}
      <section className="acerca-hero" aria-label="Introducción">
        <div className="acerca-hero-aura acerca-hero-aura--blue" aria-hidden="true" />
        <div className="acerca-hero-aura acerca-hero-aura--amber" aria-hidden="true" />
        <div className="acerca-hero-grid" aria-hidden="true" />
        <div className="acerca-hero-scanline" aria-hidden="true" />

        <div className="acerca-container acerca-hero-inner">
          <div className="acerca-eyebrow fade-in">
            <SparklesIcon size={13} style={{ color: "#fb923c" }} />
            <span>HISTORIA DEL PROYECTO · UCSUR</span>
          </div>

          <h1 className="acerca-hero-title fade-in">
            Un buen maestro
            <span className="acerca-hero-gradient">te cambia la carrera.</span>
          </h1>

          <p className="acerca-hero-lead fade-in">
            ProfesoresUCSUR no nació como un simple buscador de notas. Nació de comprobar en carne propia cuánto puede
            definir tu vocación el docente que te toca desde el primer ciclo.
          </p>

          <div className="acerca-hero-actions fade-in">
            <button type="button" className="acerca-btn-primary" onClick={() => jumpTo("origen")}>
              <span>Leer la historia</span>
              <ArrowDownIcon size={15} />
            </button>
            <button type="button" className="acerca-btn-glass" onClick={() => navigate("home")}>
              <span>Explorar docentes</span>
              <ArrowRightIcon size={15} />
            </button>
          </div>

          {/* Telemetría viva estilo spec bar */}
          <div className="acerca-telemetry fade-in" role="list" aria-label="Cifras de la comunidad">
            <div className="acerca-telemetry-item" role="listitem">
              <span className="acerca-telemetry-val">{stats.totalProfs > 0 ? `+${stats.totalProfs}` : "UCSUR"}</span>
              <span className="acerca-telemetry-lbl">Docentes registrados</span>
            </div>
            <div className="acerca-telemetry-sep" aria-hidden="true" />
            <div className="acerca-telemetry-item" role="listitem">
              <span className="acerca-telemetry-val">{stats.totalResenas > 0 ? `+${stats.totalResenas}` : "Reales"}</span>
              <span className="acerca-telemetry-lbl">Reseñas estudiantiles</span>
            </div>
            <div className="acerca-telemetry-sep" aria-hidden="true" />
            <div className="acerca-telemetry-item" role="listitem">
              <span className="acerca-telemetry-val">{stats.totalCursos > 0 ? `+${stats.totalCursos}` : "Todas"}</span>
              <span className="acerca-telemetry-lbl">Cursos y facultades</span>
            </div>
            <div className="acerca-telemetry-sep" aria-hidden="true" />
            <div className="acerca-telemetry-item" role="listitem">
              <span className="acerca-telemetry-val acerca-telemetry-val--accent">100%</span>
              <span className="acerca-telemetry-lbl">Anónimo e independiente</span>
            </div>
          </div>
        </div>
      </section>

      {/* CAPÍTULO 01: EL ORIGEN */}
      <section id="origen" className="acerca-section acerca-section--story">
        <div className="acerca-container">
          <RevealBlock>
            <div className="acerca-story-grid">
              <div className="acerca-story-left">
                <div className="acerca-chapter-num" aria-hidden="true">01</div>
                <div className="acerca-section-tag">CAPÍTULO 01 // EL PRIMER MENTOR</div>
                <h2 className="acerca-section-title">
                  A los 16 años entendí lo que vale un maestro de verdad.
                </h2>

                <div className="acerca-milestone-card">
                  <div className="acerca-milestone-badge">EL PUNTO DE PARTIDA</div>
                  <p className="acerca-milestone-quote">
                    “A pesar de ser el decano de mi carrera, enseñaba con la paciencia y dedicación de un mentor: si le
                    hablabas te tomaba importancia, te escuchaba y te recordaba.”
                  </p>
                </div>
              </div>

              <div className="acerca-story-right">
                <p className="acerca-prose acerca-prose--highlight">
                  Antes de llegar a la Universidad Científica del Sur, estudié en otra universidad privada. Ahí, con
                  apenas 16 años, llevé el curso de Introducción a mi carrera con un docente que logró algo enorme: hizo
                  que realmente amara lo que había elegido y me naciera seguir aprendiendo por cuenta propia.
                </p>
                <p className="acerca-prose">
                  Esa experiencia me dejó claro algo que no se olvida: cuando alguien enseña con vocación en los primeros
                  ciclos, no solo dicta un sílabo — te da dirección para los próximos cinco años de tu vida universitaria.
                </p>
                <p className="acerca-prose">
                  Tiempo después me trasladé a la Científica del Sur y decidí no convalidar cursos para empezar desde
                  cero. Ahí descubrí la otra cara de la moneda: volver a llevar exactamente esa misma materia con otra
                  enseñanza me abrió los ojos sobre cuánto puede cambiar una carrera según quién esté frente al aula.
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
              <div className="acerca-section-tag">CAPÍTULO 02 // DOS REALIDADES EN EL AULA</div>
              <h2 className="acerca-section-title acerca-section-title--center">
                Mismo curso. Experiencias opuestas.
              </h2>
              <p className="acerca-center-sub">
                Haber recorrido los mismos cursos más de una vez me dio una perspectiva distinta para notar por qué
                algunos compañeros terminan frustrados... y por qué otros salen admirando su profesión.
              </p>
            </div>
          </RevealBlock>

          <div className="acerca-compare-grid">
            <RevealBlock delay={40}>
              <article className="acerca-compare-card acerca-compare-card--muted">
                <div className="acerca-compare-kicker">CUANDO FALTA COMPROMISO</div>
                <h3 className="acerca-compare-title">La frustración en cursos clave</h3>
                <p className="acerca-compare-text">
                  En materias troncales de carrera, cuando un docente no explica con claridad, se ausenta o parece no
                  importarle el aprendizaje del grupo, el daño va mucho más allá de una nota: muchos estudiantes terminan
                  odiando pilares esenciales de la profesión que eligieron y sintiendo que no salen preparados.
                </p>
                <div className="acerca-compare-meta">
                  Sin orientación previa, cada ciclo se vuelve una moneda al aire.
                </div>
              </article>
            </RevealBlock>

            <RevealBlock delay={140}>
              <article className="acerca-compare-card acerca-compare-card--bright">
                <div className="acerca-compare-kicker acerca-compare-kicker--blue">CUANDO ENSEÑAN CON ALMA</div>
                <h3 className="acerca-compare-title">Docentes UCSUR que dejan huella</h3>
                <p className="acerca-compare-text">
                  En la Científica también hay profesores extraordinarios que dominan su especialidad, comprenden al
                  estudiante y demuestran ganas reales de vernos sobresalir y convertirnos en profesionales a la altura
                  de lo que exige el futuro. Ellos merecen todo el reconocimiento de la comunidad.
                </p>
                <div className="acerca-compare-meta acerca-compare-meta--blue">
                  Reconocer a los buenos docentes eleva la vara para todos.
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
                    RECONOCIMIENTO // PROFESORES QUE INSPIRAN EN UCSUR
                  </div>
                  <h3 className="acerca-mentors-title">
                    Algunos de los maestros que demuestran por qué amamos aprender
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
                  const accent = prof ? FAC_COLOR[prof.facultad] || "#38bdf8" : "#38bdf8";
                  const CardContent = (
                    <>
                      <div className="acerca-mentor-top">
                        <span className="acerca-mentor-tag" style={{ borderColor: `${accent}55`, color: accent }}>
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
                          <span className="acerca-mentor-link">
                            <span>Ver perfil en la plataforma</span>
                            <ArrowRightIcon size={13} />
                          </span>
                        ) : (
                          <span className="acerca-mentor-sub">Mención del creador</span>
                        )}
                      </div>
                    </>
                  );

                  return prof ? (
                    <Link
                      key={item.nombre}
                      to={`/profesor/${prof.id}`}
                      className="acerca-mentor-card acerca-mentor-card--linked"
                    >
                      {CardContent}
                    </Link>
                  ) : (
                    <div key={item.nombre} className="acerca-mentor-card">
                      {CardContent}
                    </div>
                  );
                })}
              </div>
              <p className="acerca-mentors-more">
                ...y muchos más docentes en todas las sedes y facultades que día a día dan lo mejor en el aula.
              </p>
            </div>
          </RevealBlock>
        </div>
      </section>

      {/* CAPÍTULO 03: BENTO GRID DE RESPONSABILIDAD Y TRANSPARENCIA */}
      <section id="principios" className="acerca-section acerca-section--bento">
        <div className="acerca-container">
          <RevealBlock>
            <div className="acerca-center-head">
              <div className="acerca-section-tag">CAPÍTULO 03 // REGLAS CLARAS</div>
              <h2 className="acerca-section-title acerca-section-title--center">
                Responsabilidad, anonimato y criterio.
              </h2>
              <p className="acerca-center-sub">
                Cómo funciona la plataforma por dentro y qué cuidamos para que siga siendo un espacio útil, honesto y
                seguro para toda la comunidad.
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

      {/* CAPÍTULO 04: MANIFIESTO FINAL */}
      <section id="manifiesto" className="acerca-finale">
        <div className="acerca-finale-glow" aria-hidden="true" />
        <div className="acerca-container acerca-finale-inner">
          <RevealBlock>
            <div className="acerca-section-tag" style={{ justifyContent: "center" }}>
              CAPÍTULO 04 // EL FUTURO ES NUESTRO
            </div>
            <blockquote className="acerca-finale-quote">
              “El cambio está en la unión de todos nosotros,{" "}
              <span className="acerca-hero-gradient">no con hostilidad, sino con las acciones.</span>”
            </blockquote>
            <p className="acerca-finale-sub">
              El futuro depende de nosotros como profesionales: construir una universidad mejor y un país del que todos
              estemos realmente orgullosos de vivir.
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
            <div className="acerca-finale-sign">
              ProfesoresUCSUR · Iniciativa estudiantil independiente
            </div>
          </RevealBlock>
        </div>
      </section>
    </div>
  );
};
