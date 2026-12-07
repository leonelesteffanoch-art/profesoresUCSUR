import { Component } from "react";

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Error inesperado al renderizar la vista:", error, errorInfo);
  }

  handleGoHome = () => {
    this.setState({ hasError: false });
    if (this.props.onGoHome) {
      this.props.onGoHome();
    } else {
      window.location.assign("/");
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="page-transition" style={{ maxWidth: 560, margin: "72px auto", padding: "0 16px", textAlign: "center" }}>
          <div className="card" style={{ padding: "44px 28px" }}>
            <div style={{ fontSize: 48, marginBottom: 14 }}>⚠️</div>
            <h2 style={{ fontFamily: "var(--font-display)", fontSize: 20, fontWeight: 700, color: "var(--text-dark)", marginBottom: 8 }}>
              Ocurrió un problema al cargar esta página
            </h2>
            <p style={{ fontSize: 14, color: "var(--text-muted)", lineHeight: 1.55, marginBottom: 24 }}>
              Puede deberse a una actualización reciente de la web o a un corte breve de conexión.
            </p>
            <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
              <button type="button" className="btn btn-blue" onClick={() => window.location.reload()}>
                Recargar página
              </button>
              <button type="button" className="btn btn-ghost" onClick={this.handleGoHome}>
                ← Volver al inicio
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
