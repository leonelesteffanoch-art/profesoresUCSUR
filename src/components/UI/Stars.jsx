import { OR } from "../../constants.js";

export const Stars = ({ value = 0, onChange, size = 16, gap = 2 }) => {
  const rounded = Math.round(value);
  const interactive = typeof onChange === "function";

  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: interactive ? Math.max(gap, 4) : gap }}>
      {[1, 2, 3, 4, 5].map(s => {
        const filled = s <= rounded;
        const sharedStyle = {
          width: interactive ? Math.max(size + 12, 36) : size,
          height: interactive ? Math.max(size + 12, 36) : size,
          color: filled ? OR : "var(--star-empty, #dce3ee)",
          cursor: interactive ? "pointer" : "default",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 10,
          border: "none",
          padding: 0,
          background: interactive && filled ? "rgba(232, 119, 34, 0.1)" : "transparent",
          transition: "transform .18s cubic-bezier(0.34, 1.56, 0.64, 1), color .18s ease, background-color .18s ease",
          filter: filled ? "drop-shadow(0 1px 2px rgba(232,119,34,0.28))" : "none"
        };

        const glyph = (
          <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 2.4l2.85 5.78 6.38.93-4.62 4.5 1.09 6.35L12 16.96l-5.7 3 1.09-6.35-4.62-4.5 6.38-.93L12 2.4z" />
          </svg>
        );

        if (interactive) {
          return (
            <button
              key={s}
              type="button"
              onClick={() => onChange(s)}
              aria-label={`Calificar con ${s} ${s === 1 ? "estrella" : "estrellas"}`}
              aria-pressed={filled}
              style={sharedStyle}
              onMouseEnter={e => { e.currentTarget.style.transform = "scale(1.14)"; }}
              onMouseLeave={e => { e.currentTarget.style.transform = "scale(1)"; }}
            >
              {glyph}
            </button>
          );
        }

        return (
          <span key={s} style={sharedStyle} aria-hidden="true">
            {glyph}
          </span>
        );
      })}
    </span>
  );
};
