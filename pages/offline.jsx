import Head from "next/head";

/* Shown when a reader is offline and opens a page they haven't visited before. */
export default function Offline() {
  return <main style={{ maxWidth: 520, margin: "0 auto", padding: "80px 24px", textAlign: "center" }}>
    <Head><title>You’re offline</title><meta name="robots" content="noindex" /></Head>
    <h1>You’re offline</h1>
    <p className="muted">This page hasn’t been saved on your device yet. Your library, reading progress and journal still work.</p>
    <p><a href="/" className="btn btn-primary">Open my library</a></p>
  </main>;
}
