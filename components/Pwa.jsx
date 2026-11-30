import { useState, useEffect } from "react";

/* Registers the service worker on the real site (not in the Claude preview,
   not on /admin/) and shows a "new version" bar after you publish changes. */
export function PwaUpdates() {
  const [waiting, setWaiting] = useState(null);
  useEffect(() => {
    if (process.env.FT_PREVIEW || process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator) || location.pathname.startsWith("/admin")) return;
    let reloading = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (!reloading) { reloading = true; location.reload(); } });
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).then(reg => {
      const watch = w => w && w.addEventListener("statechange", () => { if (w.state === "installed" && navigator.serviceWorker.controller) setWaiting(w); });
      if (reg.waiting && navigator.serviceWorker.controller) setWaiting(reg.waiting);
      reg.addEventListener("updatefound", () => watch(reg.installing));
      const share = () => {
        const urls = performance.getEntriesByType("resource").map(r => r.name).concat(location.href);
        (reg.active || navigator.serviceWorker.controller) && (reg.active || navigator.serviceWorker.controller).postMessage({ type: "CACHE_URLS", urls });
      };
      navigator.serviceWorker.ready.then(() => setTimeout(share, 1500));
      // Check for a new version when the app comes back to the foreground.
      document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") reg.update().catch(() => {}); });
    }).catch(() => {});
  }, []);
  if (!waiting) return null;
  return <div className="pwa-bar" role="status">
    <span>A new version is available.</span>
    <button className="btn btn-primary btn-sm" onClick={() => waiting.postMessage({ type: "SKIP_WAITING" })}>Refresh</button>
  </div>;
}

/* "Install the app" card for the home screen. Android/desktop Chrome get a real
   install button; iPhone/iPad get the Share → Add to Home Screen steps. */
const DISMISS = "ft-install-dismissed";
export function InstallCard() {
  const [prompt, setPrompt] = useState(null);
  const [ios, setIos] = useState(false);
  const [hidden, setHidden] = useState(true);
  useEffect(() => {
    if (process.env.FT_PREVIEW) return;
    const standalone = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;
    let dismissed = false;
    try { dismissed = Number(localStorage.getItem(DISMISS) || 0) > Date.now() - 30 * 864e5; } catch (e) {}
    if (standalone || dismissed) return;
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (isIos) { setIos(true); setHidden(false); }
    const onPrompt = e => { e.preventDefault(); setPrompt(e); setHidden(false); };
    const onInstalled = () => setHidden(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => { window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled); };
  }, []);
  if (hidden) return null;
  const dismiss = () => { try { localStorage.setItem(DISMISS, String(Date.now())); } catch (e) {} setHidden(true); };
  const install = async () => { prompt.prompt(); try { await prompt.userChoice; } catch (e) {} setPrompt(null); setHidden(true); };
  return <div className="card install">
    <img src="/icons/icon-192.png" alt="" width="48" height="48" />
    <div className="grow">
      <b>Read on your phone, even offline</b>
      {ios
        ? <p className="small muted">Tap <ShareGlyph /> <b>Share</b> in Safari, then <b>Add to Home Screen</b>. Your progress and journal stay safer there too.</p>
        : <p className="small muted">Add Future Tense to your home screen for one-tap daily reading.</p>}
    </div>
    <div className="install-actions">
      {prompt && <button className="btn btn-primary btn-sm" onClick={install}>Install app</button>}
      <button className="linkbtn small" onClick={dismiss}>Not now</button>
    </div>
  </div>;
}
const ShareGlyph = () => <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" style={{ verticalAlign: "-2px" }} aria-hidden="true"><path d="M4 12v8h16v-8M12 3v13M7 8l5-5 5 5" /></svg>;
