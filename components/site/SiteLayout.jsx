import { SETTINGS, PUBLISHER } from "../../data/books";
import { href, BLOG_URL, BUY_URL } from "../../lib/links";
import { Brand } from "../ui";
import { WhatsAppButton } from "../WhatsAppButton";

/* Footer links, shared with the reading app's footer. */
export function FootLinks() {
  return <span className="footlinks"><a href={href("/books/")}>Books</a> · <a href={BLOG_URL} target="_blank" rel="noopener noreferrer">Blog</a> · <a href={href("/donate/")}>Donate</a> · <a href={BUY_URL} target="_blank" rel="noopener noreferrer">Buy</a></span>;
}

export function SiteLayout({ active, children }) {
  const nav = [["/", "Home", "read"], ["/books/", "Books", "books"], [BLOG_URL, "Blog", "blog"], ["/about/", "About Me", "about"], ["/donate/", "Donate", "donate"]];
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
      <FootLinks />
    </footer>
  </div>;
}
