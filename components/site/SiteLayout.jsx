import { SETTINGS, PUBLISHER } from "../../data/books";
import { href } from "../../lib/links";
import { Brand } from "../ui";
import { WhatsAppButton } from "../WhatsAppButton";

export function SiteLayout({ active, children }) {
  const nav = [["/", "Read", "read"], ["/books/", "Books", "books"], ["/blog/", "Blog", "blog"]];
  return <div className="site">
    <header className="site-head">
      <a href={href("/")} className="site-brand" aria-label={SETTINGS.siteName + " home"}><Brand /></a>
      <nav aria-label="Site">
        {nav.map(([p, l, id]) => <a key={id} href={href(p)} className={active === id ? "on" : ""} aria-current={active === id ? "page" : undefined}>{l}</a>)}
        {process.env.FT_PREVIEW && <a href="#admin" className="admin-link">Admin</a>}
      </nav>
    </header>
    <main className="site-main">{children}</main>
    <WhatsAppButton />
    <footer className="site-foot">
      <span>© {new Date().getFullYear()} {PUBLISHER} | Digital Partner: ValamAI</span>
      <span><a href={href("/books/")}>Books</a> · <a href={href("/blog/")}>Blog</a> · <a href={href("/")}>Reading app</a></span>
    </footer>
  </div>;
}
