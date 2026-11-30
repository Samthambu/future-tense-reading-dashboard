import { SETTINGS } from "../data/books";
import { track } from "../lib/track";

/* Floating WhatsApp button on every public page. It opens the WhatsApp link
   set in Admin → Settings (your catalogue). */
export function WhatsAppButton({ hidden }) {
  const url = (SETTINGS.whatsappLink || "").trim();
  if (hidden || !/^https:\/\//i.test(url)) return null;
  return <a className="wa-fab" href={url} target="_blank" rel="noopener noreferrer" aria-label="Open our WhatsApp catalogue" title="Browse our books on WhatsApp" onClick={() => track("whatsapp_click", { page_path: location.pathname + location.hash })}>
    <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><path fill="currentColor" d="M16 3C8.8 3 3 8.7 3 15.8c0 2.5.7 4.8 2 6.8L3.2 29l6.6-1.7c1.9 1 4 1.6 6.2 1.6 7.2 0 13-5.7 13-12.8S23.2 3 16 3zm0 23.5c-2 0-3.9-.5-5.6-1.5l-.4-.2-3.9 1 1-3.8-.3-.4c-1.1-1.7-1.7-3.7-1.7-5.8C5.1 9.9 10 5.2 16 5.2s10.9 4.7 10.9 10.6S22 26.5 16 26.5zm6-7.9c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-1 1.2-.2.2-.4.2-.7.1-.3-.2-1.4-.5-2.6-1.6-1-.9-1.6-1.9-1.8-2.2-.2-.3 0-.5.1-.7l.5-.6c.2-.2.2-.3.3-.6.1-.2 0-.4 0-.6-.1-.2-.7-1.7-1-2.3-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.7s1.2 3.1 1.4 3.3c.2.2 2.4 3.6 5.7 5 .8.3 1.4.5 1.9.7.8.3 1.5.2 2.1.1.6-.1 1.9-.8 2.2-1.5.3-.8.3-1.4.2-1.5-.1-.2-.3-.3-.6-.4z"/></svg>
    <span className="wa-tip">Order on WhatsApp</span>
  </a>;
}
