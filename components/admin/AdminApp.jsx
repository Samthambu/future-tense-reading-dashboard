import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { Icon, Brand } from "../ui";
import { assemble, todayKey } from "../../lib/content";
import { ROLES, can, roleFor } from "../../lib/admin/roles";
import { githubBackend, signInWithGitHub, savedToken, saveToken } from "../../lib/admin/github";
import { demoBackend } from "../../lib/admin/demo";
import { href } from "../../lib/links";
import { saveFile } from "../../lib/download";
import config from "../../admin.config.json";
import { BooksAdmin, StatusBadge } from "./BooksAdmin";
import { BlogAdmin } from "./BlogAdmin";
import { DailyAdmin } from "./DailyAdmin";
import { SettingsAdmin } from "./SettingsAdmin";
import { PagesAdmin } from "./PagesAdmin";
import { BuyAdmin } from "./BuyAdmin";
import { UsersAdmin } from "./UsersAdmin";
import { AnalyticsAdmin } from "./AnalyticsAdmin";

const PREVIEW = !!process.env.FT_PREVIEW;
const configured = !/YOUR-/.test(config.owner + config.repo);

const NAV = [
  ["dashboard", "Dashboard", "grid", null],
  ["books", "Books", "library", "books"],
  ["blog", "Blog", "blog", "blog"],
  ["daily", "Today’s idea", "calendar", "daily"],
  ["pages", "Pages", "journal", "settings"],
  ["buy", "Buy page", "cart", "settings"],
  ["analytics", "Analytics", "progress", "settings"],
  ["settings", "Settings", "settings", "settings"],
  ["users", "Users", "users", "users"]
];

export default function AdminApp() {
  const [session, setSession] = useState(null); // { backend, user, role, files }
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const tTimer = useRef(null);
  const toast = useCallback(m => { setMsg(m); clearTimeout(tTimer.current); tTimer.current = setTimeout(() => setMsg(null), 4200); }, []);

  const start = async backend => {
    setBusy(true); setError("");
    try {
      const user = await backend.connect();
      const files = await backend.load();
      const content = assemble(files);
      const role = user.demoRole || roleFor(user.login, content.users, config.owner);
      if (!role) throw new Error("You’re signed in as " + user.login + ", but you haven’t been given access to this dashboard. Ask the Super admin to add you under Users.");
      setSession({ backend, user, role, files });
    } catch (e) {
      setError(e.message || String(e));
      if (backend.kind === "github") saveToken("");
    }
    setBusy(false);
  };

  useEffect(() => {
    if (!PREVIEW && configured && savedToken()) start(githubBackend(config, savedToken()));
  }, []);

  const signOut = () => { saveToken(""); setSession(null); };

  return <div className="admin">
    {session
      ? <AdminShell session={session} setSession={setSession} signOut={signOut} toast={toast} />
      : <Login start={start} busy={busy} error={error} />}
    {msg && <div className="toast" role="status">{msg}</div>}
  </div>;
}

function Login({ start, busy, error }) {
  const [showToken, setShowToken] = useState(false);
  const [token, setToken] = useState("");
  const github = async () => {
    try { const t = await signInWithGitHub(config.authUrl); saveToken(t); start(githubBackend(config, t)); }
    catch (e) { start({ kind: "github", connect: () => Promise.reject(e) }); }
  };
  return <div className="alogin">
    <div className="card alogin-card">
      <Brand />
      <h1>Admin dashboard</h1>
      {PREVIEW ? <>
        <p className="muted">This is the preview. Changes are saved only in this browser, so you can try everything safely. Choose a role to see what each person can do.</p>
        <div className="alogin-roles">{Object.entries(ROLES).map(([k, r]) =>
          <button key={k} className="arole" onClick={() => start(demoBackend(k))} disabled={busy}><b>Sign in as {r.label}</b><span>{r.about}</span></button>)}</div>
      </> : !configured ? <>
        <p className="muted">The dashboard isn’t connected to GitHub yet. Fill in <code>admin.config.json</code> with your GitHub username and repository name, then follow <code>ADMIN-SETUP.md</code>.</p>
      </> : <>
        <p className="muted">Sign in with the GitHub account the Super admin added.</p>
        <button className="abtn primary block" onClick={github} disabled={busy}><Icon name="lock" />{busy ? "Signing in…" : "Sign in with GitHub"}</button>
        <button className="linkbtn" style={{ marginTop: 14 }} onClick={() => setShowToken(!showToken)}>Use an access token instead</button>
        {showToken && <div style={{ marginTop: 10 }}>
          <input className="ai" type="password" value={token} onChange={e => setToken(e.target.value)} placeholder="github_pat_…" autoComplete="off" />
          <p className="af-hint">A fine-grained token with “Contents: Read and write” (and “Administration: Read and write” for the Super admin, to invite users) on this repository. It’s kept only in this browser tab.</p>
          <button className="abtn block" disabled={!token.trim() || busy} onClick={() => { saveToken(token.trim()); start(githubBackend(config, token.trim())); }}>Continue</button>
        </div>}
      </>}
      {error && <div className="anote warn" role="alert" style={{ marginTop: 14 }}>{error}</div>}
      <p className="small" style={{ marginTop: 18 }}><a href={href("/")} className="abtn ghost"><Icon name="eye" />Back to the site</a></p>
    </div>
  </div>;
}

function AdminShell({ session, setSession, signOut, toast }) {
  const { backend, user, role, files } = session;
  const content = useMemo(() => assemble(files), [files]);
  const items = NAV.filter(n => !n[3] || can(role, n[3]));
  const [view, setView] = useState(role === "editor" ? "books" : "dashboard");
  const [deploy, setDeploy] = useState(null);
  const [lastSave, setLastSave] = useState(0);

  const save = useCallback(async (changes, message) => {
    await backend.commit(changes, message + (backend.kind === "github" ? "\n\nSaved from the admin dashboard by " + user.login : ""));
    setSession(s => {
      const next = { ...s.files };
      for (const c of changes) if (c.path.startsWith("content/")) { if (c.delete) delete next[c.path]; else next[c.path] = c.json; }
      return { ...s, files: next };
    });
    setLastSave(Date.now());
  }, [backend, user, setSession]);

  /* Show whether the site rebuild after the last save has finished. */
  useEffect(() => {
    let alive = true, timer;
    const poll = async () => {
      try { const d = await backend.deployStatus(); if (alive) setDeploy(d); if (d && d.status !== "completed") timer = setTimeout(poll, 10000); } catch (e) {}
    };
    timer = setTimeout(poll, lastSave ? 4000 : 0);
    return () => { alive = false; clearTimeout(timer); };
  }, [lastSave]);

  const ctx = {
    files, content, role, user, backend, owner: backend.kind === "demo" ? "you (repo owner)" : config.owner, toast, save,
    saveNote: backend.kind === "demo" ? "Saved. Open the site to see your change." : "Saved. The live site updates in about 2 minutes."
  };
  const go = v => { setView(v); window.scrollTo({ top: 0 }); };

  return <div className="ashell">
    <aside className="aside">
      <Brand />
      <div className="aside-tag">Admin{backend.kind === "demo" ? " · Preview" : ""}</div>
      <nav>{items.map(([id, label, icon]) => <button key={id} className={"anav" + (view === id ? " on" : "")} onClick={() => go(id)} aria-current={view === id ? "page" : undefined}><Icon name={icon} /><span>{label}</span></button>)}</nav>
      <div className="aside-foot">
        <a className="anav" href={href("/")} target={backend.kind === "demo" ? undefined : "_blank"} rel="noopener"><Icon name="eye" /><span>View site</span></a>
        <div className="auser">
          {user.avatar ? <img src={user.avatar} alt="" /> : <div className="avatar">{user.login.charAt(0).toUpperCase()}</div>}
          <div><b>{user.name}</b><span>{ROLES[role].label}</span></div>
          <button className="iconbtn sm" onClick={signOut} aria-label="Sign out" title="Sign out"><Icon name="logout" /></button>
        </div>
      </div>
    </aside>
    <div className="amain">
      {backend.kind === "demo" && <a className="abtn view-site" href={href("/")}><Icon name="eye" />View site</a>}
      <DeployBar deploy={deploy} kind={backend.kind} label={backend.label} />
      {view === "dashboard" && <Dashboard ctx={ctx} go={go} deploy={deploy} />}
      {view === "books" && <BooksAdmin ctx={ctx} />}
      {view === "blog" && can(role, "blog") && <BlogAdmin ctx={ctx} />}
      {view === "daily" && can(role, "daily") && <DailyAdmin ctx={ctx} />}
      {view === "analytics" && can(role, "settings") && <AnalyticsAdmin ctx={ctx} />}
      {view === "pages" && can(role, "settings") && <PagesAdmin ctx={ctx} />}
      {view === "buy" && can(role, "settings") && <BuyAdmin ctx={ctx} />}
      {view === "settings" && can(role, "settings") && <SettingsAdmin ctx={ctx} />}
      {view === "users" && can(role, "users") && <UsersAdmin ctx={ctx} />}
    </div>
  </div>;
}

function DeployBar({ deploy, kind, label }) {
  if (kind === "demo") return <div className="adeploy demo"><Icon name="eye" />Preview mode: changes are saved in this browser only.</div>;
  if (!deploy) return <div className="adeploy"><Icon name="ext" />Connected to {label}</div>;
  const running = deploy.status !== "completed";
  const failed = !running && deploy.conclusion !== "success";
  return <div className={"adeploy" + (running ? " run" : failed ? " fail" : " ok")}>
    <Icon name={running ? "progress" : failed ? "x" : "check"} />
    {running ? "Publishing your latest changes to the site…" : failed ? "The last site update failed. " : "The live site is up to date."}
    {deploy.url && <a href={deploy.url} target="_blank" rel="noopener noreferrer">Details</a>}
  </div>;
}

function Dashboard({ ctx, go }) {
  const { content, role, user, backend } = ctx;
  const b = content.books, p = content.posts;
  const today = content.daily[todayKey()];
  const todos = [];
  if (can(role, "settings") && /910000000000/.test(content.settings.whatsappLink)) todos.push(["Add your real WhatsApp number for the Book now button", "settings"]);
  if (can(role, "settings") && !content.settings.logo) todos.push(["Upload your logo", "settings"]);
  const noPrice = b.filter(x => x.status !== "draft" && (x.price === null || x.price === ""));
  if (noPrice.length) todos.push([noPrice.length + " book" + (noPrice.length > 1 ? "s have" : " has") + " no price", "books"]);
  const noCover = b.filter(x => x.status !== "draft" && !x.cover);
  if (noCover.length) todos.push([noCover.length + " book" + (noCover.length > 1 ? "s use" : " uses") + " the designed cover instead of an uploaded one", "books"]);
  const noSeo = b.filter(x => x.status !== "draft" && !(x.seo && x.seo.description) && !x.description);
  if (noSeo.length) todos.push([noSeo.length + " book" + (noSeo.length > 1 ? "s need" : " needs") + " a full description or meta description for SEO", "books"]);
  const drafts = b.filter(x => x.status === "draft");
  if (drafts.length && can(role, "books.status")) todos.push([drafts.length + " hidden draft book" + (drafts.length > 1 ? "s" : "") + " waiting to go live", "books"]);
  if (can(role, "blog") && p.some(x => x.slug === "welcome")) todos.push(["Edit or delete the sample “Welcome” blog post", "blog"]);

  return <div>
    <div className="ahead"><div><h1>Welcome, {user.name.split(" ")[0]}</h1><p className="muted">You’re signed in as {ROLES[role].label}.</p></div></div>
    <div className="astats">
      <button className="card astat" onClick={() => go("books")}><b>{b.filter(x => x.status === "available").length}</b><span>Live books</span></button>
      <button className="card astat" onClick={() => go("books")}><b>{b.filter(x => x.status === "soon").length}</b><span>Coming soon</span></button>
      {can(role, "blog") && <button className="card astat" onClick={() => go("blog")}><b>{p.filter(x => x.status === "published").length}</b><span>Blog posts</span></button>}
      {can(role, "daily") && <button className="card astat" onClick={() => go("daily")}><b>{Object.keys(content.daily).length}</b><span>Scheduled ideas</span></button>}
    </div>
    {todos.length > 0 && <section className="asec"><div className="asec-h"><h2>To do</h2></div>
      <div className="alist">{todos.map(([t, v], k) => <button key={k} className="arow" onClick={() => go(v)}><Icon name="star" /><div className="arow-main"><b>{t}</b></div><Icon name="right" /></button>)}</div>
    </section>}
    <section className="asec"><div className="asec-h"><h2>Quick actions</h2></div>
      <div className="aquick">
        <button className="abtn" onClick={() => go("books")}><Icon name="plus" />Add or edit a book</button>
        {can(role, "blog") && <button className="abtn" onClick={() => go("blog")}><Icon name="pen" />Write a blog post</button>}
        {can(role, "daily") && <button className="abtn" onClick={() => go("daily")}><Icon name="calendar" />{today ? "Change" : "Set"} today’s idea</button>}
      </div>
    </section>
    {backend.kind === "demo" && <PreviewData backend={backend} toast={ctx.toast} />}
  </div>;
}

/* Preview only: download everything changed in this browser, so it can be
   merged into the project files before going live. */
function PreviewData({ backend, toast }) {
  const [confirmReset, setConfirmReset] = useState(false);
  const changes = backend.changes();
  const paths = Object.keys(changes);
  const content = paths.filter(p => p.startsWith("content/")).length;
  const images = paths.length - content;
  const exportAll = async () => {
    const payload = { format: "future-tense-changes-v1", exported: new Date().toISOString(), files: changes };
    try {
      const r = await saveFile("future-tense-changes-" + new Date().toISOString().slice(0, 10) + ".json", JSON.stringify(payload));
      if (r === "saved") toast("Downloaded. Attach the file in the chat to add these changes to the project.");
    } catch (e) { toast(e.message); }
  };
  return <section className="asec"><div className="asec-h"><h2>Your preview changes</h2></div>
    {paths.length === 0
      ? <p className="small muted" style={{ marginTop: 0 }}>No changes yet. Everything you save in this preview is kept in this browser until you export it.</p>
      : <>
        <p className="small" style={{ marginTop: 0 }}>{content} content file{content === 1 ? "" : "s"} and {images} image{images === 1 ? "" : "s"} changed in this browser. Export them, then attach the file in the chat to add them to the project before it goes to GitHub.</p>
        <div className="aquick">
          <button className="abtn primary" onClick={exportAll}><Icon name="ext" />Export my changes</button>
          {!confirmReset
            ? <button className="abtn ghost" onClick={() => setConfirmReset(true)}>Reset preview data</button>
            : <span className="adel">Discard all preview changes? <button className="abtn danger" onClick={() => { backend.reset(); location.hash = "home"; location.reload(); }}>Yes, reset</button> <button className="abtn ghost" onClick={() => setConfirmReset(false)}>Keep them</button></span>}
        </div>
      </>}
  </section>;
}
