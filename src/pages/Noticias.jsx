import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { SeoHead } from "../components/SEO/SeoHead.jsx";
import {
  NewsIcon,
  LightbulbIcon,
  PlusIcon,
  ImageIcon,
  SearchIcon,
  CloseIcon,
  ShieldIcon,
  CheckIcon,
  ShareIcon,
  ArrowRightIcon,
  SparklesIcon,
} from "../components/UI/Icons.jsx";
import { formatFechaExacta, normalizeText, toMillis } from "../utils/helpers.js";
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
  const [soloConImagen, setSoloConImagen] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [showPhotoBox, setShowPhotoBox] = useState(false);
  const [showUrlField, setShowUrlField] = useState(false);
  const [titulo, setTitulo] = useState("");
  const [contenido, setContenido] = useState("");
  const [imagenUrl, setImagenUrl] = useState("");
  const [uploadingImg, setUploadingImg] = useState(false);
  const [imgMeta, setImgMeta] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formErr, setFormErr] = useState("");
  const [expandedNews, setExpandedNews] = useState(null);
  const [brokenImgs, setBrokenImgs] = useState({});
  const [dragOver, setDragOver] = useState(false);
  const [nowMs] = useState(() => Date.now());
  const fileInputRef = useRef(null);
  const titleInputRef = useRef(null);

  // Solo noticias de la comunidad/universidad (separadas de los avisos principales del Admin en Inicio)
  const noticiasComunidad = useMemo(
    () => (noticias || []).filter((n) => n.autorTipo === "comunidad"),
    [noticias]
  );

  const filteredNoticias = useMemo(() => {
    const q = normalizeText(busqueda.trim());
    return noticiasComunidad.filter((n) => {
      if (soloConImagen && !n.imagenUrl) return false;
      if (!q) return true;
      return normalizeText(`${n.titulo || ""} ${n.contenido || ""}`).includes(q);
    });
  }, [noticiasComunidad, busqueda, soloConImagen]);

  // Cerrar modales con Escape
  useEffect(() => {
    if (!showForm && !expandedNews) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") {
        if (expandedNews) setExpandedNews(null);
        else if (showForm) setShowForm(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showForm, expandedNews]);

  // Nunca dispara el selector de archivos automáticamente: solo abre el modal
  const openComposer = ({ withPhotoZone = false, focusTitle = true } = {}) => {
    setFormErr("");
    setShowPhotoBox(withPhotoZone || Boolean(imagenUrl));
    setShowForm(true);
    if (focusTitle) {
      setTimeout(() => titleInputRef.current?.focus(), 80);
    }
  };

  const processImageFile = async (file) => {
    if (!file) return;
    setFormErr("");
    setUploadingImg(true);
    try {
      const res = await uploadNoticiaImage(file);
      if (!res.publicUrl) throw new Error("No se pudo obtener la URL pública.");
      setImagenUrl(res.publicUrl);
      setImgMeta({ sizeKB: res.sizeKB, width: res.width, height: res.height });
      showToast?.(`🖼️ Imagen lista (${res.sizeKB} KB).`);
    } catch (err) {
      console.error("Error subiendo imagen de noticia:", err);
      const msg = err?.message || "No se pudo subir la imagen.";
      setFormErr(
        /bucket|not found|policy|row-level|security/i.test(msg)
          ? "Aún falta activar el almacenamiento de imágenes en Supabase o verificar permisos. Puedes pegar una URL externa."
          : msg
      );
    } finally {
      setUploadingImg(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleImagePick = (e) => {
    const file = e.target.files?.[0];
    if (file) processImageFile(file);
  };

  const handlePaste = (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type?.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          setShowPhotoBox(true);
          processImageFile(file);
          return;
        }
      }
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (file && file.type?.startsWith("image/")) {
      setShowPhotoBox(true);
      processImageFile(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting || uploadingImg) return;

    const cleanTitulo = titulo.trim();
    const cleanContenido = contenido.trim();
    const cleanImg = imagenUrl.trim();

    if (cleanTitulo.length < 3 || cleanTitulo.length > 120) {
      setFormErr("El título debe tener entre 3 y 120 caracteres.");
      return;
    }
    if (cleanContenido.length < 10 || cleanContenido.length > 1000) {
      setFormErr("El contenido debe tener entre 10 y 1000 caracteres.");
      return;
    }
    if (cleanImg && !/^https?:\/\//i.test(cleanImg)) {
      setFormErr("La URL debe empezar por https:// o http://.");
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
      });
      if (ok) {
        try {
          localStorage.setItem(COOLDOWN_KEY, String(Date.now()));
        } catch (storageErr) {
          console.warn("No se pudo guardar cooldown local de noticias:", storageErr);
        }
        setTitulo("");
        setContenido("");
        setImagenUrl("");
        setImgMeta(null);
        setShowPhotoBox(false);
        setShowUrlField(false);
        setShowForm(false);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleShareNews = async (item) => {
    const shareText = `${item.titulo}\n\n${item.contenido?.slice(0, 160) || ""} — Noticias UCSUR`;
    const shareUrl = `${window.location.origin}/noticias`;
    try {
      if (navigator.share) {
        await navigator.share({ title: item.titulo, text: shareText, url: shareUrl });
        return;
      }
    } catch {
      // Usuario canceló navigator.share o no soportado; fallback a copiar
    }
    try {
      await navigator.clipboard.writeText(`${item.titulo} — ${shareUrl}`);
      showToast?.("🔗 Enlace copiado.");
    } catch {
      showToast?.("📰 Copia la URL desde tu navegador.");
    }
  };

  const canPublish = titulo.trim().length >= 3 && contenido.trim().length >= 10 && !submitting && !uploadingImg;

  return (
    <div className="page-shell-wide">
      <SeoHead routeKey="noticias" />

      {/* Hero Colorido y Centrado */}
      <section className="page-hero noticias-hero fade-in" aria-label="Noticias de la Universidad">
        <div className="noticias-hero-orb noticias-hero-orb--cyan" aria-hidden="true" />
        <div className="noticias-hero-orb noticias-hero-orb--orange" aria-hidden="true" />
        <div className="noticias-hero-orb noticias-hero-orb--violet" aria-hidden="true" />
        <div className="page-hero-grid" aria-hidden="true" />
        <div className="page-hero-beam" aria-hidden="true" />

        {/* Elementos gráficos flotantes decorativos */}
        <div className="noticias-hero-float noticias-hero-float--left" aria-hidden="true">
          <NewsIcon size={20} style={{ color: "#38bdf8" }} />
        </div>
        <div className="noticias-hero-float noticias-hero-float--right" aria-hidden="true">
          <SparklesIcon size={20} style={{ color: "#fb923c" }} />
        </div>

        <div className="page-hero-inner noticias-hero-inner">
          <div className="page-hero-eyebrow">
            <SparklesIcon size={13} style={{ color: "#fde68a" }} />
            <span>Comunidad UCSUR</span>
            <span className="beta-badge">BETA</span>
          </div>

          <h1 className="page-hero-title noticias-hero-title">
            Noticias <span className="noticias-hero-accent">UCSUR</span>
          </h1>

          <p className="page-hero-subtitle noticias-hero-sub">
            Eventos, becas y comunicados compartidos por estudiantes.
          </p>

          <div className="noticias-hero-actions">
            <button
              type="button"
              className="btn-cta noticias-hero-cta"
              onClick={() => openComposer({ withPhotoZone: false, focusTitle: true })}
            >
              <PlusIcon size={16} />
              <span>Crear noticia</span>
            </button>
            <button
              type="button"
              className="hero-quick-btn"
              onClick={() => navigate("feedback")}
            >
              <LightbulbIcon size={15} style={{ color: "#fde68a" }} />
              <span>Sugerencias</span>
            </button>
          </div>
        </div>
      </section>

      {/* Barra estilo Facebook limpia y compacta */}
      <div className="card fb-composer-card fade-in">
        <div className="fb-composer-top">
          <div className="noticias-author-avatar" aria-hidden="true">U</div>
          <button
            type="button"
            className="fb-composer-trigger"
            onClick={() => openComposer({ withPhotoZone: false, focusTitle: true })}
          >
            ¿Qué noticia quieres compartir hoy?
          </button>
        </div>

        <div className="fb-composer-actions">
          <button
            type="button"
            className="fb-composer-action-btn fb-composer-action-btn--green"
            onClick={() => openComposer({ withPhotoZone: true, focusTitle: false })}
          >
            <ImageIcon size={16} />
            <span>Foto / Flyer</span>
          </button>
          <button
            type="button"
            className="fb-composer-action-btn fb-composer-action-btn--blue"
            onClick={() => openComposer({ withPhotoZone: false, focusTitle: true })}
          >
            <NewsIcon size={16} />
            <span>Aviso o evento</span>
          </button>
        </div>
      </div>

      {/* Barra de búsqueda y filtro */}
      {noticiasComunidad.length > 0 && (
        <div className="card noticias-filter-bar">
          <div style={{ position: "relative", flex: "1 1 220px", minWidth: 0 }}>
            <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--text-light)", display: "flex", pointerEvents: "none" }}>
              <SearchIcon size={15} />
            </span>
            <input
              className="input"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar eventos, charlas, becas..."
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

          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className="choice-pill"
              aria-pressed={soloConImagen}
              onClick={() => setSoloConImagen((v) => !v)}
              style={{
                minHeight: 34,
                fontSize: 12,
                padding: "5px 12px",
                background: soloConImagen ? "var(--light-blue)" : "var(--surface-subtle)",
                color: soloConImagen ? "var(--blue-text)" : "var(--text-muted)",
                borderColor: soloConImagen ? "var(--primary-blue)" : "var(--border-color)",
              }}
            >
              <ImageIcon size={13} />
              <span>Con foto</span>
            </button>
            <span className="font-mono tabular-nums" style={{ fontSize: 12, fontWeight: 700, color: "var(--text-light)", padding: "0 4px" }}>
              {filteredNoticias.length} {filteredNoticias.length === 1 ? "noticia" : "noticias"}
            </span>
          </div>
        </div>
      )}

      {/* Lista o estado vacío centrado con elementos gráficos */}
      {filteredNoticias.length === 0 ? (
        <div className="card noticias-empty fade-in">
          <div className="noticias-empty-graphic" aria-hidden="true">
            <span className="noticias-empty-ring" />
            <span className="noticias-empty-badge">
              <NewsIcon size={28} />
            </span>
            <span className="noticias-empty-spark">
              <SparklesIcon size={14} />
            </span>
          </div>

          <h2 className="noticias-empty-title">
            {noticiasComunidad.length === 0 ? "Aún no hay noticias" : "Sin resultados"}
          </h2>
          <p className="noticias-empty-desc">
            {noticiasComunidad.length === 0
              ? "Comparte el primer evento, beca o aviso para UCSUR."
              : "Prueba con otras palabras o quita el filtro."}
          </p>
          {noticiasComunidad.length === 0 ? (
            <button
              type="button"
              className="btn btn-blue"
              onClick={() => openComposer({ withPhotoZone: false, focusTitle: true })}
              style={{ padding: "11px 22px", fontSize: 14, borderRadius: 14 }}
            >
              <PlusIcon size={15} />
              <span>Publicar primera noticia</span>
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => { setBusqueda(""); setSoloConImagen(false); }}
            >
              Ver todas
            </button>
          )}
        </div>
      ) : (
        <div className="noticias-grid">
          {filteredNoticias.map((n, idx) => {
            const isNew = n.createdAt && (nowMs - toMillis(n.createdAt)) < 3 * 24 * 60 * 60 * 1000;
            const hasValidImg = Boolean(n.imagenUrl) && !brokenImgs[n.id];
            return (
              <article key={n.id} className="card fade-in noticias-card" style={{ animationDelay: `${Math.min(idx, 8) * 0.03}s` }}>
                <div className="noticias-card-head">
                  <div className="noticias-author-avatar" style={{ width: 34, height: 34, fontSize: 12 }} aria-hidden="true">U</div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-dark)", display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                      <span>Comunidad UCSUR</span>
                      {isNew && (
                        <span className="pill" style={{ background: "linear-gradient(135deg, #ef4444, #f97316)", color: "#fff", fontSize: 9.5, padding: "1px 8px" }}>
                          NUEVO
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 11.5, color: "var(--text-light)", fontWeight: 600 }}>
                      {formatFechaExacta(n.createdAt)}
                    </div>
                  </div>
                </div>

                {hasValidImg && (
                  <button
                    type="button"
                    className="noticias-card-media-btn"
                    onClick={() => setExpandedNews(n)}
                    aria-label={`Ampliar noticia ${n.titulo}`}
                  >
                    <img
                      src={n.imagenUrl}
                      alt={n.titulo}
                      loading="lazy"
                      onError={() => setBrokenImgs((prev) => ({ ...prev, [n.id]: true }))}
                      className="noticias-card-img"
                    />
                    <span className="noticias-card-zoom-pill">Ver completa</span>
                  </button>
                )}

                <div className="noticias-card-body">
                  <h2
                    onClick={() => setExpandedNews(n)}
                    className="noticias-card-title"
                  >
                    {n.titulo}
                  </h2>

                  <p className="news-preview-clamp noticias-card-text">
                    {n.contenido}
                  </p>

                  <div className="noticias-card-foot">
                    <button
                      type="button"
                      className="btn btn-blue"
                      onClick={() => setExpandedNews(n)}
                      style={{ fontSize: 12.5, padding: "8px 14px", flex: 1 }}
                    >
                      <span>Leer completa</span>
                      <ArrowRightIcon size={13} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => handleShareNews(n)}
                      aria-label={`Compartir ${n.titulo}`}
                      style={{ fontSize: 12.5, padding: "8px 12px" }}
                    >
                      <ShareIcon size={14} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal estilo Facebook: Crear publicación */}
      {showForm && createPortal(
        <div
          className="fb-modal-backdrop"
          onClick={() => { if (!submitting && !uploadingImg) setShowForm(false); }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="fb-create-title"
        >
          <form
            className="fb-modal-card fade-in"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSubmit}
            onPaste={handlePaste}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            style={dragOver ? { borderColor: "var(--primary-blue)", boxShadow: "0 0 0 3px rgba(59, 130, 246, 0.35)" } : undefined}
          >
            <div className="fb-modal-header">
              <h2 id="fb-create-title" className="fb-modal-title">Crear noticia</h2>
              <button
                type="button"
                className="fb-modal-close"
                onClick={() => setShowForm(false)}
                aria-label="Cerrar ventana"
              >
                <CloseIcon size={15} />
              </button>
            </div>

            <div className="fb-modal-body">
              <div className="fb-modal-author">
                <div className="noticias-author-avatar" aria-hidden="true">U</div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14.5, color: "var(--text-dark)", lineHeight: 1.2 }}>
                    Estudiante UCSUR
                  </div>
                  <div className="fb-audience-pill">
                    <ShieldIcon size={11} style={{ color: "var(--green-text)" }} />
                    <span>Público · Anónimo</span>
                  </div>
                </div>
              </div>

              <input
                ref={titleInputRef}
                id="noticia-titulo"
                className="fb-title-input"
                maxLength={120}
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="Título corto..."
              />

              <div>
                <textarea
                  id="noticia-contenido"
                  className="fb-textarea"
                  maxLength={1000}
                  value={contenido}
                  onChange={(e) => setContenido(e.target.value)}
                  placeholder="Cuéntanos de qué trata (fecha, sede o detalles)..."
                />
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, color: "var(--text-light)", fontWeight: 600 }}>
                  <span className="font-mono tabular-nums">{contenido.length} / 1000</span>
                  {contenido.trim().length > 0 && contenido.trim().length < 10 && (
                    <span style={{ color: "var(--orange-text)" }}>Mínimo 10 caracteres</span>
                  )}
                </div>
              </div>

              {/* Dropzone explícita: solo abre archivos al presionarla */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleImagePick}
                style={{ display: "none" }}
                id="noticia-file-input"
              />

              {uploadingImg && (
                <div className="fb-dropzone-loading">
                  Optimizando y subiendo imagen...
                </div>
              )}

              {!uploadingImg && imagenUrl && (
                <div className="fb-media-preview-box">
                  <button
                    type="button"
                    className="fb-media-remove"
                    onClick={() => { setImagenUrl(""); setImgMeta(null); }}
                    aria-label="Quitar imagen"
                  >
                    <CloseIcon size={13} />
                  </button>
                  <img
                    src={imagenUrl}
                    alt="Vista previa de portada"
                    onError={(e) => { e.currentTarget.style.display = "none"; }}
                    className="fb-media-preview-img"
                  />
                  {imgMeta && (
                    <div style={{ padding: "8px 12px", display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, fontWeight: 700, color: "var(--green-text)", borderTop: "1px solid var(--border-color)" }}>
                      <CheckIcon size={13} />
                      <span>Optimizada ({imgMeta.sizeKB} KB)</span>
                    </div>
                  )}
                </div>
              )}

              {!uploadingImg && !imagenUrl && showPhotoBox && (
                <button
                  type="button"
                  className="fb-dropzone-btn fade-in"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <span className="fb-dropzone-icon">
                    <ImageIcon size={20} />
                  </span>
                  <span style={{ fontWeight: 700, fontSize: 13.5, color: "var(--text-dark)" }}>
                    Toca para elegir una foto o flyer
                  </span>
                  <span style={{ fontSize: 11.5, color: "var(--text-light)" }}>
                    También puedes arrastrarla o pegarla aquí
                  </span>
                </button>
              )}

              {showUrlField && (
                <div className="fade-in" style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <input
                    className="input"
                    value={imagenUrl}
                    onChange={(e) => { setImagenUrl(e.target.value); setImgMeta(null); }}
                    placeholder="Pega la URL de una imagen (https://...)"
                    style={{ fontSize: 13, padding: "9px 12px", flex: 1 }}
                  />
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => setShowUrlField(false)}
                    style={{ padding: "8px 11px", fontSize: 12 }}
                  >
                    Cerrar
                  </button>
                </div>
              )}

              {/* Barra inferior "Agrega a tu publicación" */}
              <div className="fb-add-bar">
                <span style={{ fontSize: 13, fontWeight: 700, color: "var(--text-dark)" }}>
                  Agrega a tu publicación
                </span>
                <div className="fb-add-bar-tools">
                  <button
                    type="button"
                    className="fb-tool-circle fb-tool-circle--green"
                    onClick={() => {
                      setShowPhotoBox(true);
                      fileInputRef.current?.click();
                    }}
                    title="Subir foto"
                    aria-label="Subir foto"
                    disabled={uploadingImg}
                  >
                    <ImageIcon size={17} />
                  </button>
                  <button
                    type="button"
                    className="fb-tool-circle fb-tool-circle--blue"
                    onClick={() => setShowUrlField((v) => !v)}
                    title="URL de imagen"
                    aria-label="URL de imagen"
                    aria-pressed={showUrlField}
                  >
                    <NewsIcon size={16} />
                  </button>
                </div>
              </div>

              {formErr && (
                <div role="alert" style={{ color: "var(--danger-text)", background: "var(--danger-bg)", border: "1px solid var(--danger-border)", borderRadius: 12, padding: "10px 14px", fontSize: 13, fontWeight: 600 }}>
                  {formErr}
                </div>
              )}

              <button
                type="submit"
                className="btn btn-blue"
                disabled={!canPublish}
                style={{ width: "100%", padding: "13px 20px", fontSize: 15, borderRadius: 12, opacity: canPublish ? 1 : 0.55 }}
              >
                {submitting ? "Publicando..." : "Publicar"}
              </button>
            </div>
          </form>
        </div>,
        document.body
      )}

      {/* Modal para ampliar noticia */}
      {expandedNews && createPortal(
        <div
          className="fb-modal-backdrop"
          onClick={() => setExpandedNews(null)}
          role="dialog"
          aria-modal="true"
          aria-label={expandedNews.titulo}
        >
          <div onClick={(e) => e.stopPropagation()} className="card fade-in" style={{ maxWidth: 600, width: "100%", maxHeight: "90vh", position: "relative", overflowY: "auto", background: "var(--card-bg)", borderRadius: 22 }}>
            <button
              type="button"
              onClick={() => setExpandedNews(null)}
              aria-label="Cerrar noticia"
              style={{ position: "absolute", top: 14, right: 14, background: "rgba(0,0,0,0.68)", color: "white", border: "1px solid rgba(255,255,255,0.2)", width: 34, height: 34, borderRadius: "50%", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 }}
            >
              <CloseIcon size={15} />
            </button>

            {expandedNews.imagenUrl && !brokenImgs[expandedNews.id] && (
              <img
                src={expandedNews.imagenUrl}
                alt={expandedNews.titulo}
                onError={() => setBrokenImgs((prev) => ({ ...prev, [expandedNews.id]: true }))}
                style={{ width: "100%", maxHeight: 360, objectFit: "cover", display: "block", borderTopLeftRadius: 22, borderTopRightRadius: 22 }}
              />
            )}
            <div style={{ padding: 24 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
                <div className="noticias-author-avatar" style={{ width: 32, height: 32, fontSize: 12 }} aria-hidden="true">U</div>
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: "var(--text-dark)" }}>Comunidad UCSUR</div>
                  <div style={{ fontSize: 12, color: "var(--text-light)", fontWeight: 600 }}>
                    {formatFechaExacta(expandedNews.createdAt)}
                  </div>
                </div>
              </div>

              <h3 style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 700, color: "var(--text-dark)", marginBottom: 12, lineHeight: 1.25 }}>
                {expandedNews.titulo}
              </h3>
              <p style={{ fontSize: 15, color: "var(--text-muted)", lineHeight: 1.72, whiteSpace: "pre-wrap", marginBottom: 22 }}>
                {expandedNews.contenido}
              </p>

              <div style={{ display: "flex", gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-blue"
                  onClick={() => handleShareNews(expandedNews)}
                  style={{ flex: 1, padding: "11px" }}
                >
                  <ShareIcon size={14} />
                  <span>Compartir</span>
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setExpandedNews(null)}
                  style={{ flex: 1, padding: "11px", fontWeight: 700 }}
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
