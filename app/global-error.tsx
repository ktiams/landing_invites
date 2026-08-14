"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="es">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#f6f0e5", color: "#243126" }}>
        <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
          <section style={{ maxWidth: 480, textAlign: "center" }}>
            <p style={{ letterSpacing: ".18em", textTransform: "uppercase", fontSize: 12 }}>Senzai</p>
            <h1>No pudimos iniciar la aplicación.</h1>
            <p>Intenta nuevamente. Si el problema continúa, revisa el estado de los servicios.</p>
            {error.digest && <p style={{ fontSize: 12 }}>Referencia: {error.digest}</p>}
            <button
              type="button"
              onClick={reset}
              style={{ marginTop: 16, border: 0, borderRadius: 999, padding: "12px 20px", cursor: "pointer" }}
            >
              Intentar de nuevo
            </button>
          </section>
        </main>
      </body>
    </html>
  );
}
