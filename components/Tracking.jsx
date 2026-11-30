import { useState, useEffect } from "react";
import { SETTINGS } from "../data/books";
import { activeTrackers, activeCustom, parseCustom } from "../lib/tracking";

/* Loads the tracking tools switched on in Admin → Analytics, after the visitor
   accepts (when consent is required). Scripts are added from here rather than
   inline, so the site's security policy stays strict. Never runs on /admin/. */
const CONSENT_KEY = "ft-consent-v1";
const addScript = src => { const s = document.createElement("script"); s.async = true; s.src = src; document.head.appendChild(s); };

function load(list) {
  if (window.__ftTrackingLoaded) return;
  window.__ftTrackingLoaded = true;
  for (const c of activeCustom(SETTINGS)) {
    const p = parseCustom(c.code);
    p.inline.forEach(js => { const s = document.createElement("script"); s.textContent = js; document.head.appendChild(s); });
    p.src.forEach(addScript);
  }
  const g = list.filter(t => t.key === "ga4" || t.key === "gads");
  if (g.length || list.some(t => t.key === "gtm")) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
  }
  if (g.length) {
    window.gtag("js", new Date());
    g.forEach(t => window.gtag("config", t.id));
    addScript("https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(g[0].id));
  }
  const gtm = list.find(t => t.key === "gtm");
  if (gtm) {
    window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
    addScript("https://www.googletagmanager.com/gtm.js?id=" + encodeURIComponent(gtm.id));
  }
  const px = list.find(t => t.key === "metaPixel");
  if (px && !window.fbq) {
    const n = window.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
    window._fbq = n; n.push = n; n.loaded = true; n.version = "2.0"; n.queue = [];
    addScript("https://connect.facebook.net/en_US/fbevents.js");
    window.fbq("init", px.id); window.fbq("track", "PageView");
  }
  const cl = list.find(t => t.key === "clarity");
  if (cl && !window.clarity) {
    window.clarity = function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
    addScript("https://www.clarity.ms/tag/" + encodeURIComponent(cl.id));
  }
}

export function Tracking() {
  const list = activeTrackers(SETTINGS).filter(t => !t.meta);
  const hasCustom = activeCustom(SETTINGS).length > 0;
  const needConsent = (SETTINGS.tracking || {}).consent !== false;
  const [ask, setAsk] = useState(false);
  useEffect(() => {
    if (process.env.FT_PREVIEW || (!list.length && !hasCustom) || location.pathname.startsWith("/admin")) return;
    let choice = null;
    try { choice = localStorage.getItem(CONSENT_KEY); } catch (e) {}
    if (!needConsent || choice === "yes") load(list);
    else if (choice !== "no") setAsk(true);
  }, []);
  if (!ask) return null;
  const decide = yes => { try { localStorage.setItem(CONSENT_KEY, yes ? "yes" : "no"); } catch (e) {} setAsk(false); if (yes) load(list); };
  return <div className="consent" role="dialog" aria-label="Cookie choice">
    <p>We use cookies to understand how visitors use this site, so we can make it better. Your reading progress and reflections always stay private on your device.</p>
    <div className="consent-actions">
      <button className="btn btn-ghost btn-sm" onClick={() => decide(false)}>Decline</button>
      <button className="btn btn-primary btn-sm" onClick={() => decide(true)}>Accept</button>
    </div>
  </div>;
}

/* Reopens the choice (used by the "Cookie settings" link on the Progress page). */
export function resetConsent() { try { localStorage.removeItem(CONSENT_KEY); } catch (e) {} location.reload(); }
