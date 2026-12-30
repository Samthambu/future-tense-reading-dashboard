import { SETTINGS, PUBLISHER } from "../../data/books";
import { href, BLOG_URL } from "../../lib/links";
import { useState, useEffect } from "react";
import { Brand, Icon } from "../ui";
import { readTheme, writeTheme, isDarkNow } from "../../lib/theme";
import { WhatsAppButton } from "../WhatsAppButton";

/* Footer links, shared with the reading app's footer. */
export function FootLinks() {
  return <span className="footlinks"><a href={href("/books/")}>Library</a> · <a href={BLOG_URL} target="_blank" rel="noopener noreferrer">Blog</a> · <a href={href("/donate/")}>Donate</a> · <a href={href("/buy/")}>Buy</a></span>;
}

/* Same light/dark switch as the reading app, saved to the same place. */
function ThemeToggle() {
  const [dark, setDark] = useState(null);
  useEffect(() => { setDark(isDarkNow(readTheme())); }, []);
  if (dark === null) return <span className="iconbtn" aria-hidden="true" />;
  return <button className="iconbtn" onClick={() => { writeTheme(dark ? "light" : "dark"); setDark(!dark); }} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}><Icon name={dark ? "sun" : "moon"} /></button>;
}

export function SiteLayout({ active, children }) {
  const nav = [["/", "Home", "read"], ["/books/", "Books", "books"], [BLOG_URL, "Blog", "blog"], ["/about/", "About Me", "about"], ["/donate/", "Donate", "donate"], ["/buy/", "Buy", "buy"]];
  return <div className="site">
    <header className="site-head">
      <a href={href("/")} className="site-brand" aria-label={SETTINGS.siteName + " home"}><Brand /></a>
      <nav aria-label="Site">
        {nav.map(([p, l, id]) => <a key={id} href={p.startsWith("http") ? p : href(p)} {...(p.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})} className={active === id ? "on" : ""} aria-current={active === id ? "page" : undefined}>{l}</a>)}
        {process.env.FT_PREVIEW && <a href="#admin" className="admin-link">Admin</a>}
      </nav>
      <ThemeToggle />
    </header>
    <main className="site-main">{children}</main>
    <WhatsAppButton />
    <footer className="site-foot">
      <span>© {new Date().getFullYear()} {PUBLISHER} | Digital Partner: ValamAI</span>
      <FootLinks />
    </footer>
  </div>;
}
