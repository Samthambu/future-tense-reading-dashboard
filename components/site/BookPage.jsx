import { BOOKS, SETTINGS } from "../../data/books";
import { href, bookPath, readPath } from "../../lib/links";
import { BookCover, Icon } from "../ui";
import { BookNow, BUY_BUTTONS_ON } from "./BookNow";
import { SiteLayout } from "./SiteLayout";
import { Markdown, Rich, plainText } from "./Markdown";


export function BookPage({ book }) {
  const more = BOOKS.filter(b => b.id !== book.id).slice(0, 6);
  const canRead = book.status === "available" && book.ideas.length > 0;
  return <SiteLayout active="books">
    <nav className="crumbs small" aria-label="Breadcrumb"><a href={href("/books/")}>Books</a> <span aria-hidden="true">›</span> <span>{book.category}</span></nav>
    <article className="bookpage">
      <div className="bp-top">
        <BookCover book={book} large />
        <div className="bp-info">
          {book.status === "soon" && <span className="sample">Coming soon</span>}
          <h1>{book.title}</h1>
          {book.headline && <p className="bp-headline">{book.headline}</p>}
          <p className="muted">{[book.subtitle, book.author && "by " + book.author].filter(Boolean).join(" · ")}</p>
          <Rich source={book.blurb} className="bp-blurb" />
          <div className="bp-actions">
            <BookNow book={book} />
            {canRead && <a className="btn btn-ghost" href={href(readPath(book.id))}><Icon name="book" />Start Reading</a>}
          </div>
        </div>
      </div>
      {book.description && <section className="bp-sec"><h2>About this book</h2><Markdown source={book.description} /></section>}
      {book.ideas.length > 0 && <section className="bp-sec">
        <h2>Inside: {book.ideas.length} {(book.unitLabel || "idea").toLowerCase()}{book.ideas.length === 1 ? "" : "s"}</h2>
        <ol className="idea-list">{book.ideas.map(i => <li key={i.id}><b>{i.title}</b>{i.greek && <span className="muted"> · {i.greek}</span>}<span className="small muted"> — {i.ref}</span></li>)}</ol>
      </section>}
      {BUY_BUTTONS_ON && <div className="card daily bp-cta">
        <div><h3>Order {book.title}</h3><p className="muted small">Message us on WhatsApp and we’ll help you get your copy.</p></div>
        <BookNow book={book} />
      </div>}
    </article>
    {more.length > 0 && <section><h2 className="h-sec">More from {SETTINGS.siteName}</h2>
      <div className="shelf">{more.map(b => <a key={b.id} className="bookitem" href={href(bookPath(b.id))}><BookCover book={b} /><div className="meta"><b>{b.title}</b><span className="muted">{b.category}</span></div></a>)}</div>
    </section>}
  </SiteLayout>;
}

export function BooksIndex() {
  const cats = [...new Set([...SETTINGS.categories, ...BOOKS.map(b => b.category)])].filter(c => BOOKS.some(b => b.category === c));
  return <SiteLayout active="books">
    <h1 className="h-page">Books</h1>
    <p className="sub">Short Christian books from {SETTINGS.publisher}. {SETTINGS.tagline}</p>
    {cats.map(c => <section key={c}>
      <h2 className="h-sec">{c}</h2>
      <div className="bookgrid">{BOOKS.filter(b => b.category === c).map(b => <div key={b.id} className="bookcard">
        <a href={href(bookPath(b.id))} aria-label={b.title}><BookCover book={b} /></a>
        <div className="bc-body">
          <h3><a href={href(bookPath(b.id))}>{b.title}</a></h3>
          {b.headline ? <p className="small">{b.headline}</p> : <p className="small muted">{plainText(b.blurb)}</p>}
          <BookNow book={b} className="btn btn-primary btn-sm" />
        </div>
      </div>)}</div>
    </section>)}
  </SiteLayout>;
}
