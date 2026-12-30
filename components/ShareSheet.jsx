import { useState } from "react";
import { Icon, Sheet } from "./ui";
import { track } from "../lib/track";
import { SITE_URL } from "../data/books";

/* Share something on any app. Phones (and some browsers) open the device's own
   share menu, which lists every installed app; elsewhere a sheet offers the
   common ones and "Copy link". */
const enc = encodeURIComponent;
const TARGETS = [
  ["WhatsApp", (t, u) => "https://wa.me/?text=" + enc(t + "\n" + u)],
  ["Facebook", (t, u) => "https://www.facebook.com/sharer/sharer.php?u=" + enc(u)],
  ["X (Twitter)", (t, u) => "https://twitter.com/intent/tweet?text=" + enc(t) + "&url=" + enc(u)],
  ["LinkedIn", (t, u) => "https://www.linkedin.com/sharing/share-offsite/?url=" + enc(u)],
  ["Telegram", (t, u) => "https://t.me/share/url?url=" + enc(u) + "&text=" + enc(t)],
  ["Email", (t, u, title) => "mailto:?subject=" + enc(title) + "&body=" + enc(t + "\n\n" + u)],
];

/* Full address of a share page (falls back to this site's address). */
export const shareUrl = path => (SITE_URL || location.origin).replace(/\/$/, "") + path;

export async function share({ title, text, url }, openSheet) {
  track("share", { content: title });
  if (navigator.share) {
    try { await navigator.share({ title, text, url }); return; }
    catch (e) { if (e && e.name === "AbortError") return; }
  }
  openSheet();
}

export function ShareSheet({ title, text, url, onClose }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); }
    catch (e) { const ta = document.createElement("textarea"); ta.value = url; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); }
    setCopied(true); setTimeout(() => setCopied(false), 1800);
  };
  return <Sheet onClose={onClose} label={"Share " + title}>
    <div className="sheet-head">
      <div><span className="small muted">Share</span><h2 style={{ fontSize: 22 }}>{title}</h2></div>
      <button className="iconbtn" onClick={onClose} aria-label="Close"><Icon name="x" /></button>
    </div>
    <div className="share-grid">
      {TARGETS.map(([name, fn]) => <a key={name} className="share-opt" href={fn(text, url, title)} target="_blank" rel="noopener noreferrer" onClick={() => track("share_target", { target: name })}>{name}</a>)}
      <button className="share-opt" onClick={copy}>{copied ? "Link copied ✓" : "Copy link"}</button>
    </div>
  </Sheet>;
}
