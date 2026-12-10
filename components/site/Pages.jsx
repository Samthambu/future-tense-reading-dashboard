import { PAGES, SETTINGS, BUY, assetUrl } from "../../data/books";
import { SiteLayout } from "./SiteLayout";
import { Icon } from "../ui";
import { track } from "../../lib/track";

/* Donate and About Me pages. Their text lives in content/pages.json and is
   edited in Admin → Pages. */

const paras = t => String(t || "").split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
const ext = u => /^https?:\/\//i.test(u || "") ? { target: "_blank", rel: "noopener noreferrer" } : {};

/* Words written in capitals (e.g. "WORD") are picked out in gold. */
function Accent({ text }) {
  return String(text || "").split(/(\b[A-Z]{3,}\b)/).map((w, i) => /^[A-Z]{3,}$/.test(w) ? <span key={i} className="accentword">{w}</span> : w);
}

const GIFT_ICONS = ["book", "globe", "people", "phone", "heart", "idea"];
const BELIEF_ICONS = ["cap", "feet", "book", "people", "heart", "idea", "star"];

export function DonatePage() {
  const d = PAGES.donate || {};
  const url = (d.url || "").trim();
  const btn = cls => url ? <a className={"btn " + cls} href={url} {...ext(url)} onClick={() => track("donate_click", { page_path: location.pathname })}><Icon name="heart" />{d.button || "Donate Now"}</a> : null;
  return <SiteLayout active="donate">
    <section className="phero center">
      <p className="eyebrow">Donate</p>
      <h1><Accent text={d.title} /></h1>
      {d.lead && <p className="phero-lead">{d.lead}</p>}
      {btn("btn-light")}
    </section>
    {d.text && <section className="pintro">{paras(d.text).map((p, i) => <p key={i}>{p}</p>)}</section>}
    {(d.gifts || []).length > 0 && <section className="hsec">
      <h2>{d.giftTitle}</h2>{d.giftLead && <p className="muted">{d.giftLead}</p>}
      <div className="howgrid gifts">{d.gifts.map((g, i) => <div key={i} className="how"><span className="how-i"><Icon name={GIFT_ICONS[i % GIFT_ICONS.length]} /></span><span className="gift-t">{g}</span></div>)}</div>
    </section>}
    <section className="pclose">
      {d.closingTag && <p className="eyebrow accent">{d.closingTag}</p>}
      {d.closingText && <p className="muted">{d.closingText}</p>}
      {d.closingQuestion && <h2><Accent text={d.closingQuestion} /></h2>}
      {btn("btn-primary")}
      <div className="psign"><b>{SETTINGS.siteName}</b><span className="muted small">{SETTINGS.tagline}</span></div>
    </section>
  </SiteLayout>;
}

export function AboutPage() {
  const a = PAGES.about || {};
  const initials = String(a.name || "").split(/\s+/).map(w => w[0]).join("").slice(0, 2).toUpperCase();
  return <SiteLayout active="about">
    <section className="phero about">
      <div className="aphoto">{a.photo ? <img src={assetUrl(a.photo)} alt={a.name} /> : <span>{initials}</span>}</div>
      <div>
        <p className="eyebrow">About Me</p>
        <h1>{a.name}</h1>
        {a.lead && <p className="phero-lead">{a.lead}</p>}
        {paras(a.text).map((p, i) => <p key={i} className="phero-text">{p}</p>)}
        {(a.interests || []).length > 0 && <div className="chips">{a.interests.map(t => <span key={t}>{t}</span>)}</div>}
      </div>
    </section>
    {a.conviction && <section className="pquote">
      <p className="eyebrow accent">{a.convictionLabel || "My Conviction"}</p>
      <blockquote>{a.conviction}</blockquote>
    </section>}
    {(a.beliefs || []).length > 0 && <section className="hsec">
      <h2>{a.beliefsTitle}</h2>{a.beliefsLead && <p className="muted">{a.beliefsLead}</p>}
      <div className="beliefs">{a.beliefs.map((b, i) => <div key={i} className="how"><span className="how-i"><Icon name={BELIEF_ICONS[i % BELIEF_ICONS.length]} /></span><b>{b}</b></div>)}</div>
    </section>}
    {a.moreUrl && <section className="pmore">
      <div><b>{a.moreTitle}</b>{a.moreText && <span className="muted">{a.moreText}</span>}</div>
      <a className="btn btn-primary" href={a.moreUrl} {...ext(a.moreUrl)}>{a.moreButton || "Read more"}<Icon name="ext" /></a>
    </section>}
  </SiteLayout>;
}

/* Buy page: hero with three covers, the book covers in order, and how to order.
   Everything comes from content/buy.json (Admin → Buy page). */
export function BuyPage() {
  const b = BUY || {};
  const books = b.books || [];
  const byId = id => books.find(x => x.id === id);
  const hero = (b.hero || []).map(byId).filter(Boolean).slice(0, 3);
  const url = (b.url || "").trim();
  const btn = cls => url ? <a className={"btn " + cls} href={url} {...ext(url)} onClick={() => track("buy_click", { page_path: location.pathname })}><Icon name="whatsapp" />{b.button || "Place Your Order"}</a> : null;
  return <SiteLayout active="buy">
    <section className="phero buyhero">
      <div>
        <p className="eyebrow">{b.eyebrow || "Buy"}</p>
        <h1>{b.title}</h1>
        {b.text && <p className="phero-lead">{b.text}</p>}
        {btn("btn-light")}
      </div>
      {hero.length > 0 && <div className={"bstack n" + hero.length} aria-hidden="true">
        {hero.map((x, i) => <img key={x.id} className={"s" + i} src={assetUrl(x.cover)} alt="" />)}
      </div>}
    </section>
    {books.length > 0 && <section className="hsec">
      <h2>{b.collectionTitle || "All books"}</h2>{b.collectionLead && <p className="muted">{b.collectionLead}</p>}
      <div className="bgrid">{books.map(x => <figure key={x.id} className="bcover"><img src={assetUrl(x.cover)} alt={x.title} loading="lazy" /></figure>)}</div>
    </section>}
    <section className="bhow">
      <h2>{b.stepsTitle || "How to order"}</h2>
      <div className="steps">{(b.steps || []).filter(s => s.title || s.text).map((s, i) => <div key={i}><i>{i + 1}</i><b>{s.title}</b><span className="muted small">{s.text}</span></div>)}</div>
      {btn("btn-primary")}
    </section>
  </SiteLayout>;
}
