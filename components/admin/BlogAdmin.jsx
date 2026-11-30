import { useState, useMemo } from "react";
import { Icon } from "../ui";
import { Field, Text, Area, Select, ImageField, MarkdownEditor, Section } from "./fields";
import { SeoPanel } from "./SeoPanel";
import { slugify, todayKey } from "../../lib/content";
import { href } from "../../lib/links";
import { fmtDate } from "../site/Blog";
import { assetUrl } from "../../data/books";

const blankPost = author => ({
  title: "", date: todayKey(), author, status: "draft", excerpt: "", cover: "", coverAlt: "", tags: [],
  body: "", seo: { title: "", description: "", keyword: "", image: "" }
});

export function BlogAdmin({ ctx }) {
  const [editing, setEditing] = useState(null);
  const [filter, setFilter] = useState("all");
  const posts = ctx.content.posts.filter(p => filter === "all" || p.status === filter);
  if (editing) return <PostEditor ctx={ctx} slug={editing === "new" ? null : editing} onDone={() => setEditing(null)} />;
  return <div>
    <div className="ahead">
      <div><h1>Blog</h1><p className="muted">{ctx.content.posts.filter(p => p.status === "published").length} published · {ctx.content.posts.filter(p => p.status !== "published").length} drafts</p></div>
      <button className="abtn primary" onClick={() => setEditing("new")}><Icon name="pen" />Write a post</button>
    </div>
    <div className="chips" style={{ marginBottom: 14 }}>
      {[["all", "All"], ["published", "Published"], ["draft", "Drafts"]].map(([v, l]) =>
        <button key={v} className={"chip" + (filter === v ? " on" : "")} onClick={() => setFilter(v)}>{l}</button>)}
    </div>
    {posts.length === 0 ? <div className="empty"><h3>No posts here</h3><p>Write your first SEO-friendly article.</p><button className="abtn primary" onClick={() => setEditing("new")}>Write a post</button></div> :
      <div className="alist">{posts.map(p => <button key={p.slug} className="arow" onClick={() => setEditing(p.slug)}>
        <div className="arow-thumb">{p.cover ? <img src={assetUrl(p.cover)} alt="" /> : <Icon name="blog" />}</div>
        <div className="arow-main"><b>{p.title || "Untitled"}</b><span className="small muted">{fmtDate(p.date)} · /blog/{p.slug}/</span></div>
        <span className={"abadge " + (p.status === "published" ? "s-available" : "s-draft")}>{p.status === "published" ? "Published" : "Draft"}</span>
        <Icon name="right" />
      </button>)}</div>}
  </div>;
}

function PostEditor({ ctx, slug: origSlug, onDone }) {
  const { content, toast, save, user } = ctx;
  const original = origSlug ? ctx.files["content/blog/" + origSlug + ".json"] : null;
  const fresh = useMemo(() => blankPost(content.settings.publisher), []);
  const [form, setForm] = useState(() => JSON.parse(JSON.stringify(original || fresh)));
  const [slug, setSlug] = useState(origSlug || "");
  const [slugTouched, setSlugTouched] = useState(!!origSlug);
  const [uploads, setUploads] = useState({});
  const [busy, setBusy] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const initial = useMemo(() => JSON.stringify(original || fresh) + (origSlug || ""), []);
  const dirty = JSON.stringify(form) + slug !== initial;
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const setTitle = v => { set("title", v); if (!slugTouched) setSlug(slugify(v)); };
  const wasPublished = original && original.status === "published";

  const problems = [];
  if (!form.title.trim()) problems.push("Add a title.");
  if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) problems.push("Add a page address using lowercase letters, numbers and hyphens.");
  if (slug !== origSlug && content.posts.some(p => p.slug === slug)) problems.push("Another post already uses /blog/" + slug + "/.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date || "")) problems.push("Choose a date.");
  if (form.status === "published" && !form.body.trim()) problems.push("Write the post before publishing it.");

  const doSave = async status => {
    if (problems.length) { toast(problems[0]); return; }
    setBusy(true);
    try {
      const data = { ...form, status: status || form.status };
      if (wasPublished && data.status === "published") data.updated = todayKey();
      const used = JSON.stringify(data);
      const changes = [{ path: "content/blog/" + slug + ".json", json: data },
        ...Object.entries(uploads).filter(([p]) => used.includes(p.replace(/^public/, ""))).map(([path, u]) => ({ path, ...u }))];
      if (origSlug && origSlug !== slug) changes.push({ path: "content/blog/" + origSlug + ".json", delete: true });
      await save(changes, (data.status === "published" ? "Publish" : "Save draft") + " post: " + data.title + " (by " + user.login + ")");
      toast(data.status === "published" ? ctx.saveNote : "Draft saved. It isn’t on the site yet.");
      onDone();
    } catch (e) { toast(e.message); }
    setBusy(false);
  };
  const doDelete = async () => {
    setBusy(true);
    try { await save([{ path: "content/blog/" + origSlug + ".json", delete: true }], "Delete post: " + form.title); toast("Post deleted."); onDone(); }
    catch (e) { toast(e.message); setBusy(false); }
  };

  return <div className="aedit">
    <div className="ahead sticky">
      <div>
        <button className="linkbtn" onClick={() => dirty ? setLeaving(true) : onDone()}>← All posts</button>
        <h1>{form.title || (origSlug ? "Untitled post" : "New post")}</h1>
      </div>
      <div className="ahead-actions">
        {wasPublished && <a className="abtn ghost" href={href("/blog/" + origSlug + "/")} target="_blank" rel="noopener"><Icon name="eye" />View</a>}
        {form.status === "published"
          ? <><button className="abtn ghost" onClick={() => doSave("draft")} disabled={busy}>Unpublish</button><button className="abtn primary" onClick={() => doSave()} disabled={busy || !dirty}>{busy ? "Saving…" : "Update post"}</button></>
          : <><button className="abtn ghost" onClick={() => doSave("draft")} disabled={busy}>Save draft</button><button className="abtn primary" onClick={() => doSave("published")} disabled={busy}>{busy ? "Saving…" : "Publish"}</button></>}
      </div>
    </div>
    {leaving && <div className="anote warn">You have unsaved changes. <button className="abtn danger" onClick={onDone}>Discard them</button> <button className="abtn ghost" onClick={() => setLeaving(false)}>Keep editing</button></div>}

    <Section title="Post">
      <Field label="Title" required count={form.title} max={70}><Text value={form.title} onChange={setTitle} className="ai ai-lg" placeholder="A clear title with your main keyword" /></Field>
      <div className="agrid">
        <Field label="Page address" hint={wasPublished ? "Changing this breaks links already shared." : null}>
          <div className="aprefix"><span>/blog/</span><input className="ai" value={slug} onChange={e => { setSlugTouched(true); setSlug(slugify(e.target.value)); }} /></div>
        </Field>
        <Field label="Date"><Text type="date" value={form.date} onChange={v => set("date", v)} /></Field>
        <Field label="Author"><Text value={form.author} onChange={v => set("author", v)} /></Field>
        <Field label="Tags" hint="Separate with commas."><Text value={(form.tags || []).join(", ")} onChange={v => set("tags", v.split(",").map(t => t.trim()).filter((t, i, a) => t || i === a.length - 1))} onBlur={e => set("tags", e.target.value.split(",").map(t => t.trim()).filter(Boolean))} /></Field>
      </div>
      <Field label="Excerpt" count={form.excerpt} max={200} hint="Shown on the blog list and used as the Google description if you leave that empty.">
        <Area value={form.excerpt} onChange={v => set("excerpt", v)} rows={2} />
      </Field>
    </Section>

    <Section title="Cover image">
      <div className="agrid">
        <ImageField value={form.cover} onChange={v => set("cover", v)} kind="blog" folder="blog" name={slug} uploads={uploads} setUploads={setUploads} toast={toast} aspect="16/9" />
        <Field label="Cover alt text" hint="Describe the image for screen readers and Google Images."><Area value={form.coverAlt} onChange={v => set("coverAlt", v)} rows={2} /></Field>
      </div>
    </Section>

    <Section title="Writing space">
      <MarkdownEditor value={form.body} onChange={v => set("body", v)} rows={22} uploads={uploads} setUploads={setUploads} toast={toast} folder="blog" name={slug}
        placeholder={"Start with a short opening paragraph that uses your focus keyword.\n\n## A subheading\n\nKeep paragraphs short. Link to a book page, e.g. [Advent Devotions](/books/advent-devotions/)."} />
    </Section>

    <Section title="SEO">
      <SeoPanel kind="post" seo={form.seo} setSeo={v => set("seo", v)} title={form.title} slug={slug} path={"/blog/" + (slug || "") + "/"}
        settings={content.settings} body={form.body} intro={form.excerpt || form.body} imageAlt={form.coverAlt} hasImage={!!form.cover}
        uploads={uploads} setUploads={setUploads} toast={toast} />
    </Section>

    <div className="afoot">
      {origSlug && (!confirmDel
        ? <button className="abtn danger ghost" onClick={() => setConfirmDel(true)}><Icon name="trash" />Delete post</button>
        : <span className="adel">Delete this post for good? <button className="abtn danger" onClick={doDelete} disabled={busy}>Yes, delete</button> <button className="abtn ghost" onClick={() => setConfirmDel(false)}>Keep it</button></span>)}
    </div>
  </div>;
}
