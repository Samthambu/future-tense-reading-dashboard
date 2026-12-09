import { POSTS, BOOKS, SETTINGS, assetUrl } from "../../data/books";
import { href, postPath, bookPath } from "../../lib/links";
import { BookCover } from "../ui";
import { Markdown, plainText } from "./Markdown";
import { SiteLayout } from "./SiteLayout";

export const fmtDate = d => { try { return new Date(d + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }); } catch (e) { return d; } };
export const readMins = body => Math.max(1, Math.round(plainText(body).split(" ").length / 200));

export function BlogIndex() {
  return <SiteLayout active="blog">
    <h1 className="h-page">Blog</h1>
    <p className="sub">Reflections, reading plans and news from {SETTINGS.publisher}.</p>
    {POSTS.length === 0 ? <div className="empty" style={{ marginTop: 24 }}><h3>No posts yet</h3><p>New articles will appear here.</p></div> :
      <div className="postgrid">{POSTS.map(p => <article key={p.slug} className="postcard">
        {p.cover && <a href={href(postPath(p.slug))} tabIndex={-1} aria-hidden="true"><img src={assetUrl(p.cover)} alt="" loading="lazy" /></a>}
        <div className="pc-body">
          <p className="small muted">{fmtDate(p.date)} · {readMins(p.body)} min read</p>
          <h2><a href={href(postPath(p.slug))}>{p.title}</a></h2>
          <p>{p.excerpt}</p>
        </div>
      </article>)}</div>}
  </SiteLayout>;
}

export function BlogPost({ post }) {
  const books = BOOKS.slice(0, 4);
  return <SiteLayout active="blog">
    <nav className="crumbs small" aria-label="Breadcrumb"><a href={href("/blog/")}>Blog</a></nav>
    {/* With a cover image, the post opens with it as a full-width banner. */}
    {post.cover && <div className="post-hero"><img src={assetUrl(post.cover)} alt={post.coverAlt || ""} /></div>}
    <article className="post">
      <h1>{post.title}</h1>
      <p className="muted small">{fmtDate(post.date)}{post.author ? " · " + post.author : ""} · {readMins(post.body)} min read</p>
      <Markdown source={post.body} />
      {post.tags && post.tags.length > 0 && <p className="tags">{post.tags.map(t => <span key={t} className="chip">{t}</span>)}</p>}
    </article>
    <section><h2 className="h-sec">Books from {SETTINGS.siteName}</h2>
      <div className="shelf">{books.map(b => <a key={b.id} className="bookitem" href={href(bookPath(b.id))}><BookCover book={b} /><div className="meta"><b>{b.title}</b></div></a>)}</div>
    </section>
  </SiteLayout>;
}
