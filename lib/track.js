/* Sends a site event (for example a Book now click) to whichever tracking
   tools are active. Does nothing if none are on or the visitor declined. */
export function track(event, params = {}) {
  if (typeof window === "undefined") return;
  try {
    if (typeof window.gtag === "function") window.gtag("event", event, params);
    if (typeof window.fbq === "function") {
      if (event === "book_now_click") window.fbq("track", "Contact", { content_name: params.book_title || "" });
      else window.fbq("trackCustom", event, params);
    }
    if (typeof window.clarity === "function") window.clarity("event", event);
  } catch (e) {}
}
