import { SETTINGS, PUBLISHER } from "../../data/books";
import { href, BLOG_URL } from "../../lib/links";
import { Brand } from "../ui";
import { WhatsAppButton } from "../WhatsAppButton";

export function SiteLayout({ active, children }) {
  const nav = [["/", "Read", "read"], ["/books/", "Books", "books"], [BLOG_URL, "Blog", "blog"]];
  return <div className="site">
    <header className="site-head">
      <a href={href("/")} className="site-brand" aria-label={SETTINGS.siteName + " home"}><Brand /></a>
      <nav aria-label="Site">
        {nav.map(([p, l, id]) => <a key={id} href={p.startsWith("http") ? p : href(p)} {...(p.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})} className={active === id ? "on" : ""} aria-current={active === id ? "page" : undefined}>{l}</a>)}
        {process.env.FT_PREVIEW && <a href="#admin" className="admin-link">Admin</a>}
      </nav>
    </header>
    <main className="site-main">{children}</main>
    <WhatsAppButton />
    <footer className="site-foot">
      <span>© {new Date().getFullYear()} {PUBLISHER} | Digital Partner: ValamAI</span>
      <span><a href={href("/books/")}>Books</a> · <a href={BLOG_URL} target="_blank" rel="noopener noreferrer">Blog</a> · <a href={href("/")}>Reading app</a></span>
    </footer>
  </div>;
}
