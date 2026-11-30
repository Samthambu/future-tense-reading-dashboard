/* Saves admin changes straight to the GitHub repo. Each save is one commit on the
   main branch, and the existing GitHub Actions workflow then rebuilds and deploys
   the site (about 1–2 minutes). The access token stays in this browser tab only. */
const API = "https://api.github.com";
const TOKEN_KEY = "ft-admin-token";

const b64ToText = b64 => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\n/g, "")), c => c.charCodeAt(0)));

export const savedToken = () => { try { return sessionStorage.getItem(TOKEN_KEY) || ""; } catch (e) { return ""; } };
export const saveToken = t => { try { t ? sessionStorage.setItem(TOKEN_KEY, t) : sessionStorage.removeItem(TOKEN_KEY); } catch (e) {} };

/* Opens the sign-in helper (see admin-auth-worker/) in a popup and waits for the token. */
export function signInWithGitHub(authUrl) {
  return new Promise((resolve, reject) => {
    let origin;
    try { origin = new URL(authUrl).origin; } catch (e) { return reject(new Error("The sign-in helper address in admin.config.json is not set up yet.")); }
    const popup = window.open(authUrl.replace(/\/+$/, "") + "/auth", "ft-github-auth", "width=600,height=720");
    if (!popup) return reject(new Error("Your browser blocked the sign-in window. Allow pop-ups for this site and try again."));
    const done = (fn, v) => { window.removeEventListener("message", onMsg); clearInterval(timer); fn(v); };
    const onMsg = e => {
      if (e.origin !== origin || !e.data || e.data.type !== "ft-admin-auth") return;
      if (e.data.error) done(reject, new Error(e.data.error)); else done(resolve, e.data.token);
    };
    window.addEventListener("message", onMsg);
    const timer = setInterval(() => { if (popup.closed) done(reject, new Error("Sign-in window was closed.")); }, 600);
  });
}

export function githubBackend({ owner, repo, branch }, token) {
  const repoPath = "/repos/" + owner + "/" + repo;
  async function api(path, opts = {}) {
    const r = await fetch(API + path, {
      ...opts,
      headers: {
        Authorization: "Bearer " + token, Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28", ...(opts.body ? { "Content-Type": "application/json" } : {})
      }
    });
    if (!r.ok) {
      const body = await r.json().catch(() => ({}));
      const err = new Error(body.message ? "GitHub: " + body.message : "GitHub error " + r.status);
      err.status = r.status; throw err;
    }
    return r.status === 204 ? null : r.json();
  }

  return {
    kind: "github",
    label: owner + "/" + repo,
    async connect() {
      const user = await api("/user");
      const info = await api(repoPath);
      if (!info.permissions || !info.permissions.push) throw new Error("Your GitHub account (" + user.login + ") doesn’t have write access to " + owner + "/" + repo + ". Ask the Super admin to add you.");
      return { login: user.login, name: user.name || user.login, avatar: user.avatar_url };
    },
    async load() {
      const tree = await api(repoPath + "/git/trees/" + encodeURIComponent(branch) + "?recursive=1");
      const wanted = tree.tree.filter(t => t.type === "blob" && /^content\/.+\.json$/.test(t.path));
      const files = {};
      await Promise.all(wanted.map(async t => {
        const blob = await api(repoPath + "/git/blobs/" + t.sha);
        try { files[t.path] = JSON.parse(b64ToText(blob.content)); } catch (e) { console.warn("Skipping invalid JSON", t.path); }
      }));
      return files;
    },
    /* changes: [{ path, json } | { path, base64 } | { path, delete: true }] -> one commit */
    async commit(changes, message) {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const ref = await api(repoPath + "/git/ref/heads/" + encodeURIComponent(branch));
          const base = await api(repoPath + "/git/commits/" + ref.object.sha);
          const entries = [];
          for (const c of changes) {
            if (c.delete) entries.push({ path: c.path, mode: "100644", type: "blob", sha: null });
            else if (c.base64) {
              const blob = await api(repoPath + "/git/blobs", { method: "POST", body: JSON.stringify({ content: c.base64, encoding: "base64" }) });
              entries.push({ path: c.path, mode: "100644", type: "blob", sha: blob.sha });
            } else entries.push({ path: c.path, mode: "100644", type: "blob", content: JSON.stringify(c.json, null, 2) + "\n" });
          }
          const tree = await api(repoPath + "/git/trees", { method: "POST", body: JSON.stringify({ base_tree: base.tree.sha, tree: entries }) });
          const commit = await api(repoPath + "/git/commits", { method: "POST", body: JSON.stringify({ message, tree: tree.sha, parents: [ref.object.sha] }) });
          await api(repoPath + "/git/refs/heads/" + encodeURIComponent(branch), { method: "PATCH", body: JSON.stringify({ sha: commit.sha }) });
          return commit.sha;
        } catch (e) {
          if (attempt === 0 && e.status === 422) continue; // someone else saved at the same moment: retry once
          throw e;
        }
      }
    },
    async invite(login) { await api(repoPath + "/collaborators/" + encodeURIComponent(login), { method: "PUT", body: JSON.stringify({ permission: "push" }) }); },
    async uninvite(login) {
      try { await api(repoPath + "/collaborators/" + encodeURIComponent(login), { method: "DELETE" }); }
      catch (e) { if (e.status !== 404 && e.status !== 403) throw e; }
    },
    async deployStatus() {
      const r = await api(repoPath + "/actions/runs?branch=" + encodeURIComponent(branch) + "&per_page=1");
      const run = r.workflow_runs && r.workflow_runs[0];
      return run ? { status: run.status, conclusion: run.conclusion, url: run.html_url, at: run.updated_at, title: run.display_title } : null;
    }
  };
}
