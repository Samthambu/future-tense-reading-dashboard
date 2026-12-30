/* A small, safe Markdown renderer for blog posts and book descriptions.
   It builds React elements directly (never raw HTML), so nothing typed in the
   admin can run as code on the site. Supported: ## headings, **bold**, *italic*,
   `code`, [links](url), ![images](url), - lists, 1. lists, > quotes, --- lines. */
import { assetUrl, SITE_URL } from "../../data/books";
import { href } from "../../lib/links";

const safeUrl = u => /^(https?:|mailto:|\/|#)/i.test(u) && !/^\/\//.test(u) ? u : null;
const INLINE = /(\*\*([^*]+)\*\*)|(\*([^*\s][^*]*)\*)|(_([^_\s][^_]*)_)|(`([^`]+)`)|(!\[([^\]]*)\]\(([^)\s]+)\))|(\[([^\]]+)\]\(([^)\s]+)\))/g;

export function Inline({ text }) {
  const out = [];
  let last = 0, m, k = 0;
  INLINE.lastIndex = 0;
  while ((m = INLINE.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1]) out.push(<strong key={k++}><Inline text={m[2]} /></strong>);
    else if (m[3]) out.push(<em key={k++}><Inline text={m[4]} /></em>);
    else if (m[5]) out.push(<em key={k++}><Inline text={m[6]} /></em>);
    else if (m[7]) out.push(<code key={k++}>{m[8]}</code>);
    else if (m[9]) {
      const src = safeUrl(m[11]);
      out.push(src ? <img key={k++} src={assetUrl(src)} alt={m[10]} loading="lazy" /> : m[0]);
    } else if (m[12]) {
      const url = safeUrl(m[14]);
      const external = url && /^https?:/i.test(url) && !(SITE_URL && url.startsWith(SITE_URL));
      out.push(url
        ? <a key={k++} href={url.startsWith("/") ? href(url) : url} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}><Inline text={m[13]} /></a>
        : m[13]);
    }
    last = INLINE.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return <>{out}</>;
}

export function parseBlocks(src) {
  const lines = String(src || "").replace(/\r\n?/g, "\n").split("\n");
  const blocks = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    let m;
    if ((m = line.match(/^(#{1,4})\s+(.*)$/))) { blocks.push({ t: "h", level: Math.min(4, Math.max(2, m[1].length)), text: m[2] }); i++; continue; }
    if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) { blocks.push({ t: "hr" }); i++; continue; }
    if ((m = line.match(/^!\[([^\]]*)\]\(([^)\s]+)\)\s*$/))) { blocks.push({ t: "img", alt: m[1], src: m[2] }); i++; continue; }
    if (/^>\s?/.test(line)) {
      const q = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, ""));
      blocks.push({ t: "quote", text: q.join(" ") }); continue;
    }
    if (/^\s*[-*]\s+/.test(line) || /^\s*\d+[.)]\s+/.test(line)) {
      const ordered = /^\s*\d+[.)]\s+/.test(line);
      const re = ordered ? /^\s*\d+[.)]\s+/ : /^\s*[-*]\s+/;
      const items = [];
      while (i < lines.length && re.test(lines[i])) items.push(lines[i++].replace(re, ""));
      blocks.push({ t: ordered ? "ol" : "ul", items }); continue;
    }
    const p = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|>|\s*[-*]\s+|\s*\d+[.)]\s+|!\[)/.test(lines[i]) && !/^\s*(-{3,}|\*{3,})\s*$/.test(lines[i])) p.push(lines[i++].trim());
    blocks.push({ t: "p", text: p.join(" ") });
  }
  return blocks;
}

export function Markdown({ source, className = "prose" }) {
  return <div className={className}>{parseBlocks(source).map((b, k) => {
    if (b.t === "h") { const H = "h" + b.level; return <H key={k}><Inline text={b.text} /></H>; }
    if (b.t === "hr") return <hr key={k} />;
    if (b.t === "img") { const src = safeUrl(b.src); return src ? <figure key={k}><img src={assetUrl(src)} alt={b.alt} loading="lazy" />{b.alt && <figcaption>{b.alt}</figcaption>}</figure> : null; }
    if (b.t === "quote") return <blockquote key={k}><Inline text={b.text} /></blockquote>;
    if (b.t === "ul") return <ul key={k}>{b.items.map((t, j) => <li key={j}><Inline text={t} /></li>)}</ul>;
    if (b.t === "ol") return <ol key={k}>{b.items.map((t, j) => <li key={j}><Inline text={t} /></li>)}</ol>;
    return <p key={k}><Inline text={b.text} /></p>;
  })}</div>;
}

/* Text written in an admin rich text box: formatted, sized by its container. */
export function Rich({ source, className = "" }) {
  if (!String(source || "").trim()) return null;
  return <Markdown source={source} className={("rt " + className).trim()} />;
}

/* Plain text version, for word counts, excerpts and SEO checks. */
export function plainText(src) {
  return String(src || "")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`]/g, "").replace(/^\s*[-\d.)]+\s+/gm, "").replace(/\s+/g, " ").trim();
}
