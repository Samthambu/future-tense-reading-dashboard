import { Field, Text, Area, ImageField } from "./fields";
import { Icon } from "../ui";
import { plainText } from "../site/Markdown";

/* SEO fields, a Google search preview and a checklist with fixes. */
export function SeoPanel({ kind, seo, setSeo, title, slug, path, settings, body, intro, imageAlt, hasImage, uploads, setUploads, toast, disabled }) {
  const s = seo || {};
  const set = (k, v) => setSeo({ ...s, [k]: v });
  const site = settings.siteName || "";
  const effTitle = s.title || (title ? title + " | " + site : "");
  const effDesc = s.description || plainText(intro || "").slice(0, 158);
  const kw = (s.keyword || "").trim().toLowerCase();
  const text = plainText(body || "");
  const words = text ? text.split(" ").length : 0;
  const has = (hay, needle) => needle && String(hay || "").toLowerCase().includes(needle);
  const checks = [
    [!!kw, "Add a focus keyword (the phrase people would search for)"],
    [kw && has(effTitle, kw), "Use the focus keyword in the search title"],
    [kw && has(effDesc, kw), "Use the focus keyword in the meta description"],
    [kw && has(slug, kw.replace(/\s+/g, "-")), "Use the focus keyword in the page address"],
    [kw && has(text.slice(0, 600), kw), "Mention the focus keyword near the start of the text"],
    [effTitle.length >= 30 && effTitle.length <= 60, "Keep the search title between 30 and 60 characters (now " + effTitle.length + ")"],
    [effDesc.length >= 120 && effDesc.length <= 160, "Keep the meta description between 120 and 160 characters (now " + effDesc.length + ")"],
    kind === "post"
      ? [words >= 300, "Write at least 300 words (now " + words + ")"]
      : [words >= 80, "Write a full description of at least 80 words (now " + words + ")"],
    [hasImage && !!(imageAlt || "").trim(), hasImage ? "Add alt text to the " + (kind === "post" ? "cover image" : "book cover") : "Add a " + (kind === "post" ? "cover image" : "book cover") + " with alt text"],
    ...(kind === "post" ? [
      [/^#{2,3}\s/m.test(body || ""), "Break the post up with at least one subheading"],
      [/\]\((\/|https?:\/\/[^)]*futuretense)/i.test(body || ""), "Link to one of your book pages or posts"]
    ] : [])
  ];
  const ok = checks.filter(c => c[0]).length;
  const pct = Math.round(ok / checks.length * 100);
  const url = (settings.siteUrl || "").replace(/^https?:\/\//, "").replace(/\/+$/, "") + path;

  return <div className="seo">
    <div className="seo-grid">
      <div>
        <Field label="Focus keyword" hint="The main phrase you want this page found for, e.g. “advent devotional book”.">
          <Text value={s.keyword} onChange={v => set("keyword", v)} disabled={disabled} placeholder="e.g. advent devotional" />
        </Field>
        <Field label="Search title" count={effTitle} min={30} max={60} hint="Shown as the blue link in Google. Leave empty to use the title.">
          <Text value={s.title} onChange={v => set("title", v)} disabled={disabled} placeholder={title ? title + " | " + site : ""} />
        </Field>
        <Field label="Meta description" count={effDesc} min={120} max={160} hint="The grey text under the link in Google. Leave empty to use the opening text.">
          <Area value={s.description} onChange={v => set("description", v)} rows={3} disabled={disabled} placeholder={effDesc} />
        </Field>
        <Field label="Social share image (optional)" hint="Shown when the link is shared on WhatsApp, Facebook or X. Uses the cover if empty. Best at 1200 × 630.">
          <ImageField value={s.image} onChange={v => set("image", v)} kind="social" folder="social" name={slug} uploads={uploads} setUploads={setUploads} toast={toast} aspect="1200/630" disabled={disabled} />
        </Field>
      </div>
      <div>
        <div className="serp" aria-label="Google search preview">
          <div className="serp-site">{site}<span>{url}</span></div>
          <div className="serp-title">{effTitle || "Your page title"}</div>
          <div className="serp-desc">{effDesc ? (effDesc.length > 160 ? effDesc.slice(0, 157) + "…" : effDesc) : "Add a meta description to control this text."}</div>
        </div>
        <div className="seo-score">
          <div className="seo-meter"><i style={{ width: pct + "%", background: pct >= 80 ? "#3c8d4f" : pct >= 50 ? "var(--yellow)" : "var(--orange)" }} /></div>
          <b>SEO checklist: {ok} of {checks.length}</b>
        </div>
        <ul className="seo-checks">{checks.map(([pass, label], k) =>
          <li key={k} className={pass ? "pass" : ""}><Icon name={pass ? "check" : "x"} />{label}</li>)}</ul>
      </div>
    </div>
  </div>;
}
