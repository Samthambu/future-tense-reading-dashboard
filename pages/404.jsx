export default function NotFound() {
  return (
    <main style={{ padding: "60px 24px", textAlign: "center" }}>
      <h1>Page not found</h1>
      <p>This page doesn’t exist. Return to your library to keep reading.</p>
      <a href="/" className="btn btn-primary">Go to the library</a>
      <footer style={{ marginTop: 60, fontSize: 13, color: "var(--muted)" }}>© {new Date().getFullYear()} Future Tense Publishing | Digital Partner: ValamAI</footer>
    </main>
  );
}
