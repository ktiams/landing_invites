const features = ["Invitaciones", "RSVP", "Recordatorios", "Recuerdos"];

export default function HomePage() {
  return (
    <main style={{ display: "grid", placeItems: "center", padding: "4rem 1.5rem", textAlign: "center" }}>
      <section style={{ maxWidth: 880 }}>
        <p style={{ color: "var(--gold)", letterSpacing: ".2em", textTransform: "uppercase" }}>Para cada celebración</p>
        <h1 style={{ fontFamily: "var(--font-display)", fontSize: "clamp(3rem, 8vw, 6.5rem)", lineHeight: 1, margin: "1rem 0" }}>
          Every moment deserves to be remembered.
        </h1>
        <p style={{ fontSize: "1.15rem", opacity: .76 }}>Beautiful invitations. Effortless planning. Unforgettable celebrations.</p>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: ".75rem", marginTop: "2.5rem" }}>
          {features.map((feature) => <span key={feature} style={{ border: "1px solid var(--warm-taupe)", borderRadius: 999, padding: ".65rem 1rem" }}>{feature}</span>)}
        </div>
      </section>
    </main>
  );
}
