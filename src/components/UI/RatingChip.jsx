import { ratingColor, ratingLabel } from "../../utils/helpers.js";

const StarGlyph = ({ size = 13 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ flexShrink: 0 }}>
    <path d="M12 2.4l2.85 5.78 6.38.93-4.62 4.5 1.09 6.35L12 16.96l-5.7 3 1.09-6.35-4.62-4.5 6.38-.93L12 2.4z" />
  </svg>
);

export const RatingChip = ({ r, large = false }) => {
  if (!r) {
    return (
      <span
        style={{
          background: "var(--surface-subtle)",
          color: "var(--text-muted)",
          fontFamily: "var(--font-mono)",
          fontSize: large ? 12.5 : 11,
          fontWeight: 700,
          padding: large ? "9px 15px" : "5px 10px",
          borderRadius: 10,
          border: "1px solid var(--border-color)",
          display: "inline-flex",
          alignItems: "center",
          gap: 4
        }}
      >
        Sin notas
      </span>
    );
  }
  const c = ratingColor(r);

  return large ? (
    <div style={{ textAlign: "center" }}>
      <div
        className="font-mono tabular-nums"
        style={{
          background: `linear-gradient(145deg, ${c}24 0%, ${c}12 100%)`,
          color: c,
          fontWeight: 700,
          fontSize: 30,
          padding: "11px 20px",
          borderRadius: 16,
          lineHeight: 1.15,
          display: "inline-flex",
          alignItems: "center",
          gap: 7,
          border: `1.5px solid ${c}48`,
          boxShadow: `0 8px 20px ${c}1e, inset 0 1px 0 rgba(255,255,255,0.22)`
        }}
      >
        <StarGlyph size={22} />
        <span>{r.toFixed(1)}</span>
      </div>
      <div style={{ fontFamily: "var(--font-mono)", fontSize: 11.5, color: c, fontWeight: 700, marginTop: 8, letterSpacing: 0.6, textTransform: "uppercase" }}>
        {ratingLabel(r)}
      </div>
    </div>
  ) : (
    <span
      className="font-mono tabular-nums"
      style={{
        background: `${c}1c`,
        color: c,
        fontWeight: 700,
        fontSize: 13.5,
        minWidth: 60,
        padding: "5px 10px",
        borderRadius: 10,
        border: `1px solid ${c}44`,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 4
      }}
    >
      <StarGlyph size={12} />
      <span>{r.toFixed(1)}</span>
    </span>
  );
};
