import Document, { Html, Head, Main, NextScript } from "next/document";
import adminConfig from "../admin.config.json";
import { SETTINGS } from "../data/books";
import { cspSources, activeTrackers } from "../lib/tracking";
import { createHash } from "node:crypto";

const T = cspSources(SETTINGS);
const hashes = T.inline.map(js => "'sha256-" + createHash("sha256").update(js, "utf8").digest("base64") + "'").join(" ");
const add = s => (s ? " " + s : "");

/* Content Security Policy.
   GitHub Pages cannot send custom HTTP headers, so the policy is set with a
   <meta> tag. Public pages only allow scripts, fonts and data from this site.
   The admin page may also talk to GitHub (to save content) and to the sign-in
   helper. It is skipped in development because the dev server needs eval(). */
const origin = u => { try { return new URL(u).origin; } catch (e) { return ""; } };
const csp = admin => [
  "default-src 'self'",
  "script-src 'self'" + (admin ? "" : add(T.script) + add(hashes)),
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  "img-src 'self' data: blob:" + (admin ? " https://avatars.githubusercontent.com" : add(T.img)),
  "connect-src 'self'" + (admin ? " https://api.github.com " + origin(adminConfig.authUrl) : add(T.connect)),
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
  "upgrade-insecure-requests"
].join("; ").replace(/\s+;/g, ";");

export default class MyDocument extends Document {
  render() {
    const prod = process.env.NODE_ENV === "production";
    const admin = (this.props.__NEXT_DATA__ && this.props.__NEXT_DATA__.page || "").startsWith("/admin");
    return (
      <Html lang="en">
        <Head>
          {prod && <meta httpEquiv="Content-Security-Policy" content={csp(admin)} />}
          <meta name="referrer" content="strict-origin-when-cross-origin" />
          {activeTrackers(SETTINGS).filter(t => t.meta).map(t => <meta key={t.key} name={t.meta} content={t.id} />)}
          <meta name="theme-color" content="#4A120B" />
          <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        </Head>
        <body>
          <Main />
          <NextScript />
        </body>
      </Html>
    );
  }
}
