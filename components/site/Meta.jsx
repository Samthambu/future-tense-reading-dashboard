import Head from "next/head";

/* Search and social tags for one page (used by the Next.js pages only). */
export function Meta({ m, noindex }) {
  const ld = m.jsonLd ? JSON.stringify(m.jsonLd).replace(/</g, "\\u003c") : null;
  return <Head>
    <title>{m.title}</title>
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    {m.description && <meta name="description" content={m.description} />}
    {noindex && <meta name="robots" content="noindex, nofollow" />}
    {m.url && <link rel="canonical" href={m.url} />}
    <meta property="og:type" content={m.type === "article" ? "article" : m.type === "book" ? "book" : "website"} />
    <meta property="og:title" content={m.title} />
    {m.description && <meta property="og:description" content={m.description} />}
    {m.url && <meta property="og:url" content={m.url} />}
    {m.image && <meta property="og:image" content={m.image} />}
    <meta name="twitter:card" content={m.image ? "summary_large_image" : "summary"} />
    {ld && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ld }} />}
  </Head>;
}
