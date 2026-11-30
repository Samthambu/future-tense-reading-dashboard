/* Sign-in helper for the Future Tense admin dashboard (a Cloudflare Worker, free plan).
   GitHub sign-in needs a secret that can't live in a static website, so this tiny
   worker does that one step and hands the sign-in back to /admin/.

   Settings → Variables in Cloudflare:
     GITHUB_CLIENT_ID      from your GitHub OAuth App
     GITHUB_CLIENT_SECRET  from your GitHub OAuth App (add it as a Secret)
     SITE_ORIGIN           https://futuretensebangalore.com
   See ADMIN-SETUP.md for the full steps. */
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === "/auth") {
      const state = crypto.randomUUID();
      const gh = new URL("https://github.com/login/oauth/authorize");
      gh.searchParams.set("client_id", env.GITHUB_CLIENT_ID);
      gh.searchParams.set("redirect_uri", url.origin + "/callback");
      gh.searchParams.set("scope", "repo");
      gh.searchParams.set("state", state);
      return new Response(null, { status: 302, headers: {
        Location: gh.toString(),
        "Set-Cookie": "ft_state=" + state + "; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600"
      } });
    }
    if (url.pathname === "/callback") {
      const state = ((req.headers.get("Cookie") || "").match(/ft_state=([^;]+)/) || [])[1];
      if (!state || state !== url.searchParams.get("state")) return done(env, { error: "Sign-in expired. Please try again." });
      const r = await fetch("https://github.com/login/oauth/access_token", {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code: url.searchParams.get("code"), redirect_uri: url.origin + "/callback" })
      });
      const data = await r.json().catch(() => ({}));
      if (!data.access_token) return done(env, { error: data.error_description || "GitHub sign-in failed." });
      return done(env, { token: data.access_token });
    }
    return new Response("Future Tense admin sign-in helper is running.", { headers: { "Content-Type": "text/plain" } });
  }
};

function done(env, payload) {
  const msg = JSON.stringify({ type: "ft-admin-auth", ...payload }).replace(/</g, "\\u003c");
  const html = "<!doctype html><meta charset=\"utf-8\"><title>Future Tense sign-in</title>" +
    "<p style=\"font-family:system-ui,sans-serif;padding:24px\">" + (payload.error ? "Sign-in failed. You can close this window." : "Signed in. You can close this window.") + "</p>" +
    "<script>if(window.opener){window.opener.postMessage(" + msg + "," + JSON.stringify(env.SITE_ORIGIN) + ");}setTimeout(function(){window.close()},300);</script>";
  return new Response(html, { headers: {
    "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store",
    "Set-Cookie": "ft_state=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax"
  } });
}
