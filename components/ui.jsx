import { useState, useEffect, useRef, useCallback } from "react";
import { TAGLINE, SETTINGS, assetUrl } from "../data/books";

const P = {
  home: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z",
  library: "M4 4h4v16H4zM10 4h4v16h-4zM16 5l3.5-.8 2 15.6-3.5.8z",
  idea: "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z",
  stash: "M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z",
  journal: "M5 3h11l3 3v15H5zM9 8h6M9 12h6M9 16h3",
  progress: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5",
  sun: "M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4",
  moon: "M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z",
  left: "M15 18l-6-6 6-6", right: "M9 18l6-6-6-6",
  share: "M4 12v8h16v-8M12 3v13M7 8l5-5 5 5",
  book: "M4 4h6a3 3 0 0 1 3 3v14a2 2 0 0 0-2-2H4zM20 4h-6a3 3 0 0 0-3 3v14a2 2 0 0 1 2-2h7z",
  pen: "M4 20h4L19 9l-4-4L4 16zM14 6l4 4",
  lock: "M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4",
  check: "M5 12l5 5L20 7", x: "M6 6l12 12M18 6 6 18",
  plus: "M12 5v14M5 12h14", trash: "M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14",
  star: "M12 3l2.8 5.8 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 3 1.1-6.2L3 9.7l6.2-.9z",
  ext: "M14 4h6v6M20 4l-9 9M18 14v6H4V6h6",
  whatsapp: "M20 11.6A8.4 8.4 0 0 1 7.6 19L3 20.5l1.5-4.4A8.4 8.4 0 1 1 20 11.6zM9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.6-2-1-1 .9a5 5 0 0 1-2.8-2.8l.9-1-1-2z",
  cart: "M3 4h2l2.4 11h10.2L20 7H6.2M9 20h.01M17 20h.01",
  blog: "M4 5h16M4 10h16M4 15h10M4 20h7",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v5M16 3v5",
  settings: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-2.8-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3.2 14H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.8l-.1-.1A2 2 0 1 1 7 4.3l.1.1a1.7 1.7 0 0 0 2.8-1.2V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z",
  users: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21v-1a6 6 0 0 1 12 0v1M16 3.5a4 4 0 0 1 0 7.5M22 21v-1a6 6 0 0 0-4-5.6",
  image: "M4 4h16v16H4zM4 16l5-5 4 4 3-3 4 4M15 8.5h.01",
  logout: "M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11",
  up: "M6 15l6-6 6 6", down: "M6 9l6 6 6-6",
  grip: "M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  heart: "M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z",
  feet: "M4 16v-2.4C4 11.5 3 10.5 3 8c0-2.7 1.5-6 4.5-6C9.4 2 10 3.8 10 5.5c0 3.1-2 5.7-2 8.7V16a2 2 0 1 1-4 0zM20 20v-2.4c0-2.1 1-3.1 1-5.6 0-2.7-1.5-6-4.5-6C14.6 6 14 7.8 14 9.5c0 3.1 2 5.7 2 8.7V20a2 2 0 1 0 4 0z",
  globe: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20",
  question: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01",
  cap: "M22 10 12 5 2 10l10 5 10-5zM6 12v5c3 2 9 2 12 0v-5",
  phone: "M8.5 2h7A2.5 2.5 0 0 1 18 4.5v15a2.5 2.5 0 0 1-2.5 2.5h-7A2.5 2.5 0 0 1 6 19.5v-15A2.5 2.5 0 0 1 8.5 2zM11 18h2",
  people: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8",
  arrow: "M5 12h14M13 6l6 6-6 6",
  menu: "M4 6h16M4 12h16M4 18h16",
  user: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"
};
export function Icon({ name, fill }) {
  return <svg viewBox="0 0 24 24" fill={fill ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[name]} /></svg>;
}

export const VIEWS = [
  { id: "home", label: "Home", icon: "home" },
  { id: "library", label: "Library", icon: "library" },
  { id: "explore", label: "Ideas", full: "Idea Explorer", icon: "idea" },
  { id: "stash", label: "Stash", full: "My Stash", icon: "stash" },
  { id: "journal", label: "Journal", full: "Reflection Journal", icon: "journal" },
  { id: "progress", label: "Progress", full: "My Progress", icon: "progress" }
];


export function Brand() {
  return <div className="brand">
    {SETTINGS.logo
      ? <img className="logo-img" src={assetUrl(SETTINGS.logo)} alt="" />
      : <div className="mark"><span>{(SETTINGS.siteName || "F").charAt(0)}</span></div>}
    <div className="brand-txt"><b>{SETTINGS.siteName}</b><small>{TAGLINE}</small></div>
  </div>;
}

export function BookCover({ book, large, onClick }) {
  const p = book.palette || { bg: "#4A120B", fg: "#F5A536", sun: "#DA7028", sun2: "#FBE9C9" };
  const El = onClick ? "button" : "div";
  if (book.cover) return <El className={"cover img" + (large ? " lg" : "")} onClick={onClick} aria-label={onClick ? "Open " + book.title : undefined}>
    <img src={assetUrl(book.cover)} alt={onClick ? "" : (book.coverAlt || book.title + " book cover")} />
    {book.status === "soon" && <span className="c-soon">Soon</span>}
  </El>;
  return <El className={"cover" + (large ? " lg" : "")} style={{ background: p.bg, color: p.fg }} onClick={onClick} aria-label={onClick ? "Open " + book.title : undefined}>
    <span className="c-sun" style={{ width: 90, height: 90, background: p.sun, right: -28, top: 34 }} />
    <span className="c-sun" style={{ width: 40, height: 40, background: p.sun2, right: 30, top: 18, opacity: .9 }} />
    {book.status === "soon" && <span className="c-soon">Soon</span>}
    <span className="c-pub">FUTURE TENSE</span>
    <span className="c-title">{book.title}</span>
  </El>;
}

export function ProgressBar({ value }) {
  return <div className="bar" role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin="0" aria-valuemax="100"><i style={{ width: value + "%" }} /></div>;
}

export function Sheet({ onClose, children, label }) {
  useEffect(() => {
    const k = e => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = ""; };
  }, [onClose]);
  return <div className="overlay" onClick={onClose}>
    <div className="sheet" role="dialog" aria-modal="true" aria-label={label} onClick={e => e.stopPropagation()}>{children}</div>
  </div>;
}

export function bookStats(book, state) {
  const total = book.ideas.length;
  const done = book.ideas.filter(i => state.completed[i.id]).length;
  return { total, done, pct: total ? Math.round(done / total * 100) : 0 };
}

