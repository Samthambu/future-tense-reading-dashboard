/* Builds the search and social-share tags for each page, plus the structured
   data (JSON-LD) Google uses for rich results. */
import { plainText } from "../components/site/Markdown";

const abs = (settings, p) => !p ? "" : /^https?:/i.test(p) ? p : settings.siteUrl.replace(/\/+$/, "") + (p.startsWith("/") ? p : "/" + p);
const clip = (s, n) => { s = plainText(s); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s; };

export function siteMeta(settings, path, { title, description, image } = {}) {
  return {
    title: title || settings.seo.title || settings.siteName,
    description: description || settings.seo.description,
    url: abs(settings, path), image: abs(settings, image || settings.seo.image), type: "website"
  };
}

export function bookMeta(settings, book) {
  const s = book.seo || {};
  const url = abs(settings, "/books/" + book.id + "/");
  const image = abs(settings, s.image || book.cover || settings.seo.image);
  const description = s.description || clip(book.headline ? book.headline + " " + book.blurb : book.blurb, 158);
  const ld = {
    "@context": "https://schema.org", "@type": "Book", name: book.title, url, description,
    bookFormat: "https://schema.org/Paperback", inLanguage: "en",
    publisher: { "@type": "Organization", name: settings.publisher }
  };
  if (book.author) ld.author = { "@type": "Person", name: book.author };
  if (image) ld.image = image;
  if (book.category) ld.genre = book.category;
  if (book.price !== null && book.price !== "" && book.price !== undefined) ld.offers = {
    "@type": "Offer", price: String(book.price), priceCurrency: settings.currency || "INR", url,
    availability: book.status === "soon" ? "https://schema.org/PreOrder" : "https://schema.org/InStock"
  };
  return { title: s.title || book.title + " | " + settings.siteName, description, url, image, type: "book", jsonLd: ld };
}

export function postMeta(settings, post) {
  const s = post.seo || {};
  const url = abs(settings, "/blog/" + post.slug + "/");
  const image = abs(settings, s.image || post.cover || settings.seo.image);
  const description = s.description || post.excerpt || clip(post.body, 158);
  const ld = {
    "@context": "https://schema.org", "@type": "BlogPosting", headline: post.title, description, url,
    mainEntityOfPage: url, datePublished: post.date, dateModified: post.updated || post.date,
    author: { "@type": post.author && post.author !== settings.publisher ? "Person" : "Organization", name: post.author || settings.publisher },
    publisher: { "@type": "Organization", name: settings.publisher, ...(settings.logo ? { logo: { "@type": "ImageObject", url: abs(settings, settings.logo) } } : {}) }
  };
  if (image) ld.image = image;
  if (post.tags && post.tags.length) ld.keywords = post.tags.join(", ");
  return { title: s.title || post.title + " | " + settings.siteName, description, url, image, type: "article", jsonLd: ld };
}
