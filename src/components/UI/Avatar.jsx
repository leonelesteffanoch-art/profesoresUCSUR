import { FAC_COLOR, B } from "../../constants.js";
import { initials } from "../../utils/helpers.js";

export const Avatar = ({ name, fac, size = 48 }) => {
  const accent = FAC_COLOR[fac] || B;
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.34),
        backgroundColor: "var(--card-bg)",
        backgroundImage: `linear-gradient(145deg, ${accent}24 0%, ${accent}10 100%)`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "var(--font-display)",
        fontSize: Math.round(size * 0.35),
        fontWeight: 700,
        color: accent,
        flexShrink: 0,
        border: `1.5px solid ${accent}48`,
        boxShadow: `0 6px 16px ${accent}1f, inset 0 1px 1px rgba(255,255,255,0.38)`,
        letterSpacing: "-0.5px",
        position: "relative",
        overflow: "hidden"
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(180deg, rgba(255,255,255,0.22) 0%, transparent 55%)",
          pointerEvents: "none"
        }}
      />
      <span style={{ position: "relative", zIndex: 1 }}>{initials(name)}</span>
    </div>
  );
};
