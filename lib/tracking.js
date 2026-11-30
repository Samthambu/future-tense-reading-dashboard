/* Tracking tools set in Admin → Analytics → Tracking codes.
   Each tool has an ID the admin pastes in; the site loads only the tools that
   are switched on, and (if consent is required) only after the visitor accepts. */

export const TRACKERS = [
  { key: "ga4", group: "Google", name: "Google Analytics 4", field: "Measurement ID", placeholder: "G-XXXXXXXXXX",
    pattern: /^G-[A-Z0-9]{4,15}$/, help: "Google Analytics → Admin → Data streams → your website → Measurement ID.",
    scripts: ["https://www.googletagmanager.com"], connect: ["https://*.google-analytics.com", "https://*.analytics.google.com", "https://*.googletagmanager.com"], img: ["https://*.google-analytics.com", "https://*.googletagmanager.com"] },
  { key: "gtm", group: "Google", name: "Google Tag Manager", field: "Container ID", placeholder: "GTM-XXXXXXX",
    pattern: /^GTM-[A-Z0-9]{4,12}$/, help: "Tag Manager → your container → the ID at the top (GTM-…). Tags you add inside Tag Manager may need their websites allowed: ask your developer.",
    scripts: ["https://www.googletagmanager.com"], connect: ["https://*.google-analytics.com", "https://*.analytics.google.com", "https://*.googletagmanager.com"], img: ["https://*.google-analytics.com", "https://*.googletagmanager.com"] },
  { key: "gads", group: "Google", name: "Google Ads", field: "Conversion ID", placeholder: "AW-123456789",
    pattern: /^AW-\d{6,15}$/, help: "Google Ads → Goals → Conversions → Tag setup → the AW-… ID.",
    scripts: ["https://www.googletagmanager.com", "https://www.googleadservices.com", "https://googleads.g.doubleclick.net"], connect: ["https://*.doubleclick.net", "https://www.google.com", "https://www.googleadservices.com"], img: ["https://*.doubleclick.net", "https://www.google.com", "https://www.google.co.in", "https://www.googleadservices.com"] },
  { key: "gsc", group: "Google", name: "Google Search Console", field: "Verification code", placeholder: "abc123…", meta: "google-site-verification",
    pattern: /^[A-Za-z0-9_-]{20,80}$/, help: "Search Console → Add property → HTML tag. Paste only the content=\"…\" value." },
  { key: "metaPixel", group: "Meta", name: "Meta Pixel (Facebook & Instagram)", field: "Pixel ID", placeholder: "123456789012345",
    pattern: /^\d{10,20}$/, help: "Meta Events Manager → Data sources → your pixel → the number under its name.",
    scripts: ["https://connect.facebook.net"], connect: ["https://www.facebook.com", "https://connect.facebook.net"], img: ["https://www.facebook.com"] },
  { key: "metaDomain", group: "Meta", name: "Meta domain verification", field: "Verification code", placeholder: "abc123…", meta: "facebook-domain-verification",
    pattern: /^[a-z0-9]{20,40}$/, help: "Meta Business Settings → Brand safety → Domains → Add → Meta-tag. Paste only the content=\"…\" value." },
  { key: "clarity", group: "Microsoft", name: "Microsoft Clarity", field: "Project ID", placeholder: "abcd1234ef",
    pattern: /^[a-z0-9]{8,12}$/, help: "Clarity → your project → Settings → Overview → Project ID.",
    scripts: ["https://www.clarity.ms", "https://*.clarity.ms"], connect: ["https://*.clarity.ms"], img: ["https://*.clarity.ms"] },
  { key: "bing", group: "Microsoft", name: "Bing Webmaster Tools", field: "Verification code", placeholder: "ABCDEF123…", meta: "msvalidate.01",
    pattern: /^[A-F0-9]{20,40}$/i, help: "Bing Webmaster Tools → Add site → HTML Meta Tag. Paste only the content=\"…\" value." }
];

export const activeTrackers = settings => {
  const t = (settings && settings.tracking) || {};
  return TRACKERS.filter(d => t[d.key] && t[d.key].enabled && d.pattern.test(String(t[d.key].id || "").trim()))
    .map(d => ({ ...d, id: String(t[d.key].id).trim() }));
};

/* Finds a tool's ID in whatever was pasted: the ID itself, or the full code
   snippet the tool gives you (gtag, Tag Manager, Pixel, Clarity, <meta> tag). */
const EXTRACT = {
  ga4: [/\b(G-[A-Z0-9]{4,15})\b/],
  gtm: [/\b(GTM-[A-Z0-9]{4,12})\b/],
  gads: [/\b(AW-\d{6,15})\b/],
  metaPixel: [/fbq\(\s*['"]init['"]\s*,\s*['"](\d{10,20})['"]/, /facebook\.com\/tr\?id=(\d{10,20})/, /^\s*(\d{10,20})\s*$/],
  clarity: [/["']clarity["']\s*,\s*["']script["']\s*,\s*["']([a-z0-9]{8,12})["']/i, /clarity\.ms\/tag\/([a-z0-9]{8,12})/i],
};
export function extractId(def, input) {
  const raw = String(input || "").trim();
  if (def.pattern.test(raw)) return raw;
  const meta = raw.match(/content\s*=\s*["']([^"']+)["']/i);
  if (def.meta && meta && def.pattern.test(meta[1].trim())) return meta[1].trim();
  for (const re of EXTRACT[def.key] || []) { const m = raw.match(re); if (m && def.pattern.test(m[1])) return m[1]; }
  return null;
}

/* Custom code for other tools: the <script> parts of a pasted snippet.
   Inline scripts are allowed by an exact fingerprint (hash) at build time, and
   external scripts by their website, so the site's security policy stays tight. */
export function parseCustom(code) {
  const out = { inline: [], src: [] };
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(String(code || "")))) {
    const src = (m[1].match(/\bsrc\s*=\s*["']([^"']+)["']/i) || [])[1];
    if (src) { if (/^https:\/\//i.test(src)) out.src.push(src); }
    else if (m[2].trim() && !/type\s*=\s*["'](?!text\/javascript|module)/i.test(m[1])) out.inline.push(m[2]);
  }
  return out;
}
export const activeCustom = settings => (((settings && settings.tracking) || {}).custom || []).filter(c => c && c.enabled && c.code);

/* Extra websites the Content Security Policy must allow for the active tools. */
export function cspSources(settings) {
  const a = activeTrackers(settings);
  const uniq = k => [...new Set(a.flatMap(d => d[k] || []))].join(" ");
  const custom = activeCustom(settings);
  const origins = [...new Set(custom.flatMap(c => parseCustom(c.code).src).map(u => { try { return new URL(u).origin; } catch (e) { return ""; } }).filter(Boolean))];
  return {
    script: [uniq("scripts"), ...origins].filter(Boolean).join(" "),
    connect: custom.length ? "https:" : uniq("connect"),
    img: custom.length ? "https:" : uniq("img"),
    inline: custom.flatMap(c => parseCustom(c.code).inline)
  };
}
