import { useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Helmet } from "react-helmet-async";
import { B, OR } from "../constants.js";
import {
  NewsIcon,
  LightbulbIcon,
  PlusIcon,
  ImageIcon,
  SearchIcon,
  CloseIcon,
  ShieldIcon,
  CheckIcon,
} from "../components/UI/Icons.jsx";
import { formatFechaExacta, normalizeText, safeExternalHref, toMillis } from "../utils/helpers.js";
import { uploadNoticiaImage } from "../utils/imageUpload.js";

const COOLDOWN_KEY = "rmp_last_noticia_ts";
const COOLDOWN_MS = 60 * 1000;

export const Noticias = ({
  noticias = [],
  navigate,
  crearNoticiaComunidad,
  showToast,
}) => {
  const [busqueda, setBusqueda] = useState("");
  const [filtroTipo, setFiltroTipo] = useState("todas"); // todas | oficiales | comunidad
  const [showForm, setShowForm] = useState(false);
  const [titulo, setTitulo] = useState("");
  const [contenido, setContenido] = useState("");
  const [link, setLink] = useState("");
  const [imagenUrl, setImagenUrl] = useState("");
  const [uploadingImg, setUploadingImg] = useState(false);
  const [imgMeta, setImgMeta] = useState(null); // { sizeKB, width, height }
  const [submitting, setSubmitting] = useState(false);
  const [formErr, setFormErr] = useState("");
  const [expandedNews, setExpandedNews] = useState(null);
  const [nowMs] = useState(() => Date.now());
  const fileInputRef = useRef(null);

  const filteredNoticias = useMemo(() => {
    const q = normalizeText(busqueda.trim());
    return (noticias || []).filter((n) => {
      if (filtroTipo === "oficiales" && n.autorTipo === "comunidad") return false;
      if (filtroTipo === "comunidad" && n.autorTipo !== "comunidad") return false;
      if (!q) return true;
      return normalizeText(`${n.titulo || ""} ${n.contenido || ""}`).includes(q);
    });
  }, [noticias, busqueda, filtroTipo]);

  const handleImagePick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormErr("");
    setUploadingImg(true);
    try {
      const res = await uploadNoticiaImage(file);
      if (!res.publicUrl) throw new Error("No se pudo obtener la URL pública.");
      setImagenUrl(res.publicUrl);
      setImgMeta({ sizeKB: res.sizeKB, width: res.width, height: res.height });
      showToast?.(`🖼️ Imagen comprimida a ${res.sizeKB} KB y lista.`);
    } catch (err) {
      console.error("Error subiendo imagen de noticia:", err);
      const msg = err?.message || "No se pudo subir la imagen.";
      setFormErr(
        /bucket|not found|policy|row-level|security/i.test(msg)
          ? "Aún falta activar el almacenamiento de imágenes en Supabase o verificar permisos. Mientras tanto puedes pegar una URL externa."
          : msg
      );
    } finally {
      setUploadingImg(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting || uploadingImg) return;

    const cleanTitulo = titulo.trim();
    const cleanContenido = contenido.trim();
    const cleanLink = link.trim();
    const cleanImg = imagenUrl.trim();

    if (cleanTitulo.length < 3 || cleanTitulo.length > 120) {
      setFormErr("El título debe tener entre 3 y 120 caracteres.");
      return;
    }
    if (cleanContenido.length < 10 || cleanContenido.length > 1000) {
      setFormErr("El contenido debe tener entre 10 y 1000 caracteres.");
      return;
    }
    if (cleanLink && !safeExternalHref(cleanLink)) {
      setFormErr("Ingresa un enlace válido (https://...).");
      return;
    }
    if (cleanImg && !/^https?:\/\//i.test(cleanImg)) {
      setFormErr("La URL de la imagen debe empezar por https:// o http://.");
      return;
    }

    try {
      const lastTs = Number(localStorage.getItem(COOLDOWN_KEY) || 0);
      const diff = Date.now() - lastTs;
      if (lastTs && diff < COOLDOWN_MS) {
        const secs = Math.ceil((COOLDOWN_MS - diff) / 1000);
        setFormErr(`Espera ${secs}s antes de publicar otra noticia.`);
        return;
      }
    } catch {
      // ignorar si localStorage no está disponible
    }

    setFormErr("");
    setSubmitting(true);
    try {
      const ok = await crearNoticiaComunidad?.({
        titulo: cleanTitulo,
        contenido: cleanContenido,
        imagenUrl: cleanImg,
        link: cleanLink ? safeExternalHref(cleanLink) : "",
      });
      if (ok) {
        try {
          localStorage.setItem(COOLDOWN_KEY, String(Date.now()));
        } catch (storageErr) {
          console.warn("No se pudo guardar cooldown local de noticias:", storageErr);
        }
        setTitulo("");
        setContenido("");
        setLink("");
        setImagenUrl("");
        setImgMeta(null);
        setShowForm(false);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-shell-wide">
      <Helmet>
        <title>Noticias UCSUR (BETA) | ProfesoresUCSUR</title>
        <meta
          name="description"
          content="Noticias, avisos académicos y novedades de la comunidad de la Universidad Científica del Sur en fase de prueba."
        />
      </Helmet>

      {/* Hero Banner */}
      <section className="page-hero fade-in" aria-label="Noticias de la Universidad">
        <div className="page-hero-grid" aria-hidden="true" />
        <div className="page-hero-beam" aria-hidden="true" />
        <div className="page-hero-inner" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 20 }}>
          <div style={{ flex: "1 1 320px", maxWidth: 660 }}>
            <div className="page-hero-eyebrow">
              <NewsIcon size={13} style={{ color: "#fde68a" }} />
              <span>Fase de prueba</span>
              <span className="beta-badge">BETA</span>
            </div>
            <h1 className="page-hero-title">
              Noticias de la Universidad
            </h1>
            <p className="page-hero-subtitle">
              Avisos académicos, eventos, comunicados y novedades compartidas para la comunidad de la Científica del Sur. Estamos probando esta sección junto contigo.
            </p>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 10, flexShrink: 0 }}>
            <button
              type="button"
              className="btn-cta"
              onClick={() => setShowForm((v) => !v)}
              style={{ fontSize: 14, padding: "12px 20px", display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8 }}
            >
              {showForm ? <CloseIcon size={14} /> : <PlusIcon size={16} />}
              <span>{showForm ? "Cerrar formulario" : "Publicar noticia"}</span>
            </button>
            <button
              type="button"
              className="hero-quick-btn"
              onClick={() => navigate("feedback")}
              style={{ justifyContent: "center" }}
            >
              <LightbulbIcon size={15} style={{ color: "#fde68a" }} />
              <span>Danos tu opinión</span>
            </button>
          </div>
        </div>
      </section>

      {/* Aviso de Fase de Prueba */}
      <div
        className="card fade-in"
        style={{
          padding: "14px 18px",
          marginBottom: 22,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 14,
          flexWrap: "wrap",
          borderLeft: `4px solid ${OR}`,
          background: "var(--surface-subtle)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12, flex: "1 1 260px", minWidth: 0 }}>
          <span className="beta-badge beta-badge--surface">BETA</span>
          <p style={{ margin: 0, fontSize: 13.5, color: "var(--text-muted)", lineHeight: 1.5, fontWeight: 500 }}>
            Esta sección está en <strong style={{ color: "var(--text-dark)" }}>fase de prueba</strong>: cualquier estudiante puede publicar novedades con imagen (comprimida automáticamente para mantener rápida la web). ¿Algo no funciona o tienes una idea?
          </p>
        </div>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => navigate("feedback")}
          style={{ fontSize: 13, padding: "8px 14px", flexShrink: 0 }}
        >
          <LightbulbIcon size={14} style={{ color: "var(--orange-text)" }} />
          <span>Danos tu opinión →</span>
        </button>
      </div>

      {/* Formulario comunitario de nueva noticia */}
      {showForm && (
        <form onSubmit={handleSubmit} className="card card-pad fade-in" style={{ marginBottom: 24, border: `1.5px solid ${B}40` }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 18, flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 42, height: 42, borderRadius: 12, background: "var(--light-blue)", color: "var(--blue-text)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <NewsIcon size={20} />
              </div>
              <div>
                <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 18, color: "var(--text-dark)" }}>
                  Publicar noticia o aviso universitario
                </div>
                <div style={{ fontSize: 12.5, color: "var(--text-muted)", display: "inline-flex", alignItems: "center", gap: 5, marginTop: 2 }}>
                  <ShieldIcon size={13} style={{ color: "var(--green-text)" }} />
                  <span>Anónimo · Revisado por moderación</span>
                </div>
              </div>
            </div>
            <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)} style={{ padding: "7px 12px", fontSize: 12.5 }}>
              <CloseIcon size={13} />
              <span>Cerrar</span>
            </button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div>
              <label htmlFor="noticia-titulo" style={{ fontSize: 13, fontWeight: 700, color: "var(--text-dark)", display: "block", marginBottom: 6 }}>
                Título <span style={{ color: "var(--orange-text)" }}>*</span>
              </label>
              <input
                id="noticia-titulo"
                className="input"
                maxLength={120}
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="Ej. Ampliación de matrícula 2027-0 o Charla de investigación"
              />
            </div>

            <div>
              <label htmlFor="noticia-contenido" style={{ fontSize: 13, fontWeight: 700, color: "var(--text-dark)", display: "block", marginBottom: 6 }}>
                Detalles de la noticia <span style={{ color: "var(--orange-text)" }}>*</span>
              </label>
              <textarea
                id="noticia-contenido"
                className="textarea"
                maxLength={1000}
                value={contenido}
                onChange={(e) => setContenido(e.target.value)}
                placeholder="Explica fechas, sede, requisitos o de qué trata el comunicado..."
                style={{ minHeight: 105 }}
              />
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6, fontSize: 11.5, color: "var(--text-light)", fontWeight: 600 }}>
                <span className="font-mono tabular-nums">{contenido.length} / 1000</span>
                {contenido.trim().length > 0 && contenido.trim().length < 10 && (
                  <span style={{ color: "var(--orange-text)" }}>Mínimo 10 caracteres</span>
                )}
              </div>
            </div>

            {/* Imagen (Subir archivo comprimido a WebP o pegar URL) */}
            <div style={{ background: "var(--surface-subtle)", padding: 15, borderRadius: 14, border: "1px solid var(--border-color)" }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-dark)", marginBottom: 8, display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
                <ImageIcon size={15} style={{ color: "var(--blue-text)" }} />
                <span>Imagen de portada <span style={{ fontWeight: 500, color: "var(--text-muted)" }}>(opcional · compresión automática WebP)</span></span>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10, alignItems: "center" }}>
                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={handleImagePick}
                    style={{ display: "none" }}
                    id="noticia-file-input"
                  />
                  <label
                    htmlFor="noticia-file-input"
                    className="btn btn-blue"
                    style={{ fontSize: 13, padding: "10px 16px", cursor: uploadingImg ? "wait" : "pointer", opacity: uploadingImg ? 0.7 : 1 }}
                  >
                    <ImageIcon size={15} />
                    <span>{uploadingImg ? "Comprimiendo y subiendo..." : "Subir imagen"}</span>
                  </label>
                  {imagenUrl && (
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => { setImagenUrl(""); setImgMeta(null); }}
                      style={{ fontSize: 12.5, padding: "9px 12px" }}
                    >
                      <CloseIcon size={12} />
                      <span>Quitar</span>
                    </button>
                  )}
                </div>

                <input
                  className="input"
                  value={imagenUrl}
                  onChange={(e) => { setImagenUrl(e.target.value); setImgMeta(null); }}
                  placeholder="...o pega la URL de una imagen (https://...)"
                  style={{ fontSize: 13, padding: "10px 12px" }}
                />
              </div>

              {imagenUrl && (
                <div style={{ marginTop: 12, display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                  <img
                    src={imagenUrl}
                    alt="Vista previa"
                    onError={(e) => { e.currentTarget.style.display = "none"; }}
                    style={{ width: 120, height: 74, objectFit: "cover", borderRadius: 10, border: "1px solid var(--border-color)" }}
                  />
                  {imgMeta && (
                    <span className="pill font-mono" style={{ background: "rgba(16, 185, 129, 0.14)", color: "var(--green-text)", border: "1px solid rgba(16, 185, 129, 0.3)", fontSize: 11 }}>
                      <CheckIcon size={12} />
                      <span>Optimizada: {imgMeta.sizeKB} KB ({imgMeta.width}×{imgMeta.height})</span>
                    </span>
                  )}
                </div>
              )}
            </div>

            <div>
              <label htmlFor="noticia-link" style={{ fontSize: 13, fontWeight: 700, color: "var(--text-dark)", display: "block", marginBottom: 6 }}>
                Enlace externo o canal de WhatsApp <span style={{ fontWeight: 500, color: "var(--text-muted)" }}>(opcional)</span>
              </label>
              <input
                id="noticia-link"
                className="input"
                maxLength={300}
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="https://..."
              />
            </div>

            {formErr && (
              <div role="alert" style={{ color: "var(--danger-text)", background: "var(--danger-bg)", border: "1px solid var(--danger-border)", borderRadius: 12, padding: "10px 14px", fontSize: 13, fontWeight: 600 }}>
                {formErr}
              </div>
            )}

            <button
              type="submit"
              className="btn btn-blue"
              disabled={submitting || uploadingImg}
              style={{ padding: "13px 20px", fontSize: 14.5, alignSelf: "flex-start" }}
            >
              <NewsIcon size={16} />
              <span>{submitting ? "Publicando..." : "Publicar noticia ahora"}</span>
            </button>
          </div>
        </form>
      )}

      {/* Barra de búsqueda y filtro */}
      <div className="card" style={{ padding: "14px 16px", marginBottom: 22, display: "flex", gap: 12, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: "1 1 220px", minWidth: 0 }}>
          <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--text-light)", display: "flex", pointerEvents: "none" }}>
            <SearchIcon size={15} />
          </span>
          <input
            className="input"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar noticias o comunicados..."
            style={{ paddingLeft: 36, paddingRight: busqueda ? 34 : 14, fontSize: 13.5 }}
          />
          {busqueda && (
            <button
              type="button"
              onClick={() => setBusqueda("")}
              aria-label="Limpiar búsqueda"
              style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", border: "none", background: "none", color: "var(--text-light)", cursor: "pointer", fontWeight: 700 }}
            >
              ✕
            </button>
          )}
        </div>

        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {[
            ["todas", "Todas"],
            ["oficiales", "Oficiales"],
            ["comunidad", "Comunidad"],
          ].map(([k, label]) => {
            const active = filtroTipo === k;
            return (
              <button
                key={k}
                type="button"
                className="choice-pill"
                aria-pressed={active}
                onClick={() => setFiltroTipo(k)}
                style={{
                  minHeight: 36,
                  padding: "6px 14px",
                  fontSize: 12.5,
                  background: active ? "var(--primary-blue)" : "var(--surface-subtle)",
                  color: active ? "#fff" : "var(--text-medium)",
                  borderColor: active ? "var(--primary-blue)" : "var(--border-color)",
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Lista de Noticias */}
      {filteredNoticias.length === 0 ? (
        <div className="card" style={{ padding: "52px 24px", textAlign: "center" }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>📰</div>
          <div style={{ fontSize: 17.5, fontWeight: 800, color: "var(--text-dark)", marginBottom: 6 }}>
            {noticias.length === 0 ? "Aún no hay noticias publicadas" : "No hay noticias con esos filtros"}
          </div>
          <p style={{ fontSize: 14, color: "var(--text-muted)", maxWidth: 420, margin: "0 auto 20px", lineHeight: 1.55 }}>
            {noticias.length === 0
              ? "Sé el primero en compartir un aviso útil, evento o comunicado para los estudiantes de la UCSUR."
              : "Intenta cambiar la búsqueda o el filtro para ver otras publicaciones."}
          </p>
          {noticias.length === 0 ? (
            <button type="button" className="btn btn-blue" onClick={() => setShowForm(true)}>
              <PlusIcon size={15} />
              <span>Publicar primera noticia</span>
            </button>
          ) : (
            <button type="button" className="btn btn-ghost" onClick={() => { setBusqueda(""); setFiltroTipo("todas"); }}>
              Ver todas las noticias
            </button>
          )}
        </div>
      ) : (
        <div className="noticias-grid">
          {filteredNoticias.map((n, idx) => {
            const isNew = n.createdAt && (nowMs - toMillis(n.createdAt)) < 3 * 24 * 60 * 60 * 1000;
            const safeLink = safeExternalHref(n.link);
            const isComunidad = n.autorTipo === "comunidad";
            return (
              <article key={n.id} className="card fade-in noticias-card" style={{ animationDelay: `${Math.min(idx, 8) * 0.03}s` }}>
                {n.imagenUrl && (
                  <button
                    type="button"
                    onClick={() => setExpandedNews(n)}
                    aria-label={`Ampliar noticia ${n.titulo}`}
                    style={{ border: "none", padding: 0, background: "none", cursor: "pointer", display: "block", width: "100%" }}
                  >
                    <img
                      src={n.imagenUrl}
                      alt={n.titulo}
                      loading="lazy"
                      onError={(e) => { e.currentTarget.style.display = "none"; }}
                      className="noticias-card-img"
                    />
                  </button>
                )}

                <div style={{ padding: "18px 20px", display: "flex", flexDirection: "column", flex: 1, gap: 10 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                    <span
                      className="pill"
                      style={{
                        fontSize: 10.5,
                        padding: "3px 9px",
                        background: isComunidad ? "rgba(232, 119, 34, 0.14)" : "var(--light-blue)",
                        color: isComunidad ? "var(--orange-text)" : "var(--blue-text)",
                        border: `1px solid ${isComunidad ? "rgba(232, 119, 34, 0.35)" : "rgba(21, 96, 170, 0.25)"}`,
                      }}
                    >
                      {isComunidad ? "Comunidad · BETA" : "Oficial"}
                    </span>
                    {isNew && (
                      <span className="pill" style={{ background: "#EF4444", color: "#fff", fontSize: 10, padding: "2px 8px" }}>
                        NUEVO
                      </span>
                    )}
                    <span style={{ fontSize: 11.5, color: "var(--text-light)", fontWeight: 600, marginLeft: "auto" }}>
                      {formatFechaExacta(n.createdAt)}
                    </span>
                  </div>

                  <h2 style={{ fontFamily: "var(--font-display)", fontSize: 17.5, fontWeight: 700, color: "var(--text-dark)", lineHeight: 1.3, margin: 0 }}>
                    {n.titulo}
                  </h2>

                  <p className="news-preview-clamp" style={{ margin: 0, flex: 1 }}>
                    {n.contenido}
                  </p>

                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", paddingTop: 10, borderTop: "1px solid var(--border-color)" }}>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => setExpandedNews(n)}
                      style={{ fontSize: 12.5, padding: "8px 13px", flex: "1 1 110px" }}
                    >
                      🔍 Leer completo
                    </button>
                    {safeLink && (
                      <a
                        href={safeLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-blue"
                        style={{ fontSize: 12.5, padding: "8px 13px", textDecoration: "none", flex: "1 1 110px" }}
                      >
                        📲 Abrir enlace
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal para ampliar noticia */}
      {expandedNews && createPortal(
        <div onClick={() => setExpandedNews(null)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.72)", backdropFilter: "blur(6px)", zIndex: 99999, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div onClick={e => e.stopPropagation()} className="card fade-in" style={{ maxWidth: 580, width: "100%", maxHeight: "90vh", position: "relative", overflowY: "auto", background: "var(--card-bg)" }}>
            <button
              type="button"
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
                onError={(e) => { e.currentTarget.style.display = "none"; }}
                style={{ width: "100%", maxHeight: 320, objectFit: "cover", display: "block", borderTopLeftRadius: 16, borderTopRightRadius: 16 }}
              />
            )}
            <div style={{ padding: 24 }}>
              <h3 style={{ fontSize: 22, fontWeight: 800, color: "var(--text-dark)", marginBottom: 8, lineHeight: 1.3 }}>{expandedNews.titulo}</h3>
              <div style={{ fontSize: 12.5, color: "var(--text-light)", marginBottom: 18, fontWeight: 600 }}>🗓️ {formatFechaExacta(expandedNews.createdAt)}</div>
              <p style={{ fontSize: 15, color: "var(--text-muted)", lineHeight: 1.7, whiteSpace: "pre-wrap", marginBottom: 24 }}>{expandedNews.contenido}</p>

              {safeExternalHref(expandedNews.link) && (
                <a
                  href={safeExternalHref(expandedNews.link)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-blue"
                  style={{ display: "flex", width: "100%", padding: "14px", textDecoration: "none", marginBottom: 12, fontSize: 14.5 }}
                >
                  📲 Abrir enlace externo
                </a>
              )}

              <button type="button" className="btn btn-ghost" onClick={() => setExpandedNews(null)} style={{ width: "100%", padding: "12px", fontWeight: 800 }}>
                Cerrar
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
