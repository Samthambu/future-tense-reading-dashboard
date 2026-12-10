/* Entry for the single-file preview build (npm run preview).
   The real site has separate pages (/, /books/…, /blog/…, /admin/); the preview
   has one page, so it switches between them using the #name in the address. */
import "@fontsource-variable/literata";
import "@fontsource/manrope/400.css";
import "@fontsource/manrope/500.css";
import "@fontsource/manrope/600.css";
import "@fontsource/manrope/700.css";
import "../styles/globals.css";
import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import App from "../components/App";
import AdminApp from "../components/admin/AdminApp";
import { BookPage, BooksIndex } from "../components/site/BookPage";
import { BlogIndex, BlogPost } from "../components/site/Blog";
import { DonatePage, AboutPage, BuyPage } from "../components/site/Pages";
import { bookById, postBySlug, SETTINGS } from "../data/books";
import { readTheme, applyTheme } from "../lib/theme";
applyTheme(readTheme());

const route = () => (location.hash || "").replace("#", "");

function Root() {
  const [r, setR] = useState(route());
  useEffect(() => {
    const h = () => {
      const next = route();
      // After saving in the preview admin, reload so the site shows the new content.
      let changed = false;
      try { changed = sessionStorage.getItem("ft-demo-changed") === "1"; } catch (e) {}
      if (changed && next !== "admin") { try { sessionStorage.removeItem("ft-demo-changed"); } catch (e) {} location.reload(); return; }
      setR(next); window.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", h);
    return () => window.removeEventListener("hashchange", h);
  }, []);

  let page = null, title = SETTINGS.seo.title || SETTINGS.siteName;
  if (r === "admin") { page = <AdminApp />; title = "Admin · " + SETTINGS.siteName; }
  else if (r === "books") { page = <BooksIndex />; title = "Books | " + SETTINGS.siteName; }
  else if (r === "donate") { page = <DonatePage />; title = "Donate | " + SETTINGS.siteName; }
  else if (r === "buy") { page = <BuyPage />; title = "Buy | " + SETTINGS.siteName; }
  else if (r === "about") { page = <AboutPage />; title = "About | " + SETTINGS.siteName; }
  else if (r === "blog") { page = <BlogIndex />; title = "Blog | " + SETTINGS.siteName; }
  else if (r.startsWith("book-") && bookById(r.slice(5))) { const b = bookById(r.slice(5)); page = <BookPage book={b} />; title = (b.seo.title || b.title + " | " + SETTINGS.siteName); }
  else if (r.startsWith("post-") && postBySlug(r.slice(5))) { const p = postBySlug(r.slice(5)); page = <BlogPost post={p} />; title = (p.seo.title || p.title + " | " + SETTINGS.siteName); }
  useEffect(() => { document.title = title; }, [title]);
  return page || <App />;
}

createRoot(document.getElementById("root")).render(<Root />);
