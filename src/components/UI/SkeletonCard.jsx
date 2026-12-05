export const SkeletonCard = ({ count = 6 }) => (
  <>
    {Array(count).fill(0).map((_, i) => (
      <div
        key={i}
        className="card"
        style={{
          padding: "20px 20px 16px",
          display: "flex",
          flexDirection: "column",
          gap: 14
        }}
      >
        <div style={{ display: "flex", alignItems: "flex-start", gap: 13 }}>
          <div className="shimmer" style={{ width: 48, height: 48, borderRadius: 16, flexShrink: 0 }} />
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
            <div className="shimmer" style={{ width: "68%", height: 17, borderRadius: 6 }} />
            <div className="shimmer" style={{ width: "44%", height: 13, borderRadius: 6 }} />
          </div>
          <div className="shimmer" style={{ width: 60, height: 28, borderRadius: 10, flexShrink: 0 }} />
        </div>
        <div style={{ display: "flex", gap: 7, paddingTop: 12, borderTop: "1px solid var(--border-color)" }}>
          <div className="shimmer" style={{ width: 76, height: 24, borderRadius: 99 }} />
          <div className="shimmer" style={{ width: 116, height: 24, borderRadius: 99 }} />
          <div className="shimmer" style={{ width: 54, height: 24, borderRadius: 99, marginLeft: "auto" }} />
        </div>
      </div>
    ))}
  </>
);
