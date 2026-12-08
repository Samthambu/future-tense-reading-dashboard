import { bookNowUrl, priceOf, SETTINGS } from "../../data/books";
import { Icon } from "../ui";
import { track } from "../../lib/track";

/* Buy buttons on/off: Admin → Settings → "Show Book now / Buy Now buttons"
   (settings.showBuyButtons, default on). Turned off on 8 Dec 2026.
   Every place a buy button appears, all switched by this one setting:
     1. Book page (/books/<id>): "Book now" next to "Read free ideas"   components/site/BookPage.jsx
     2. Book page: the "Order <title>" card at the bottom                 components/site/BookPage.jsx
     3. Books page (/books): "Book now" on each book card                 components/site/BookPage.jsx (BooksIndex)
     4. Reading app → Library → a book's sheet: "Book now"                components/Library.jsx
     5. Reading app → last idea of a book: "Want to go deeper?" card
        with "Buy Now" (WhatsApp catalogue item, lib/links.js)            components/Explorer.jsx
   The floating WhatsApp button is separate and stays on. */
export const BUY_BUTTONS_ON = !SETTINGS || SETTINGS.showBuyButtons !== false;

/* "Book now" opens WhatsApp with a message naming the book.
   The WhatsApp link and message are set in Admin → Settings. */
export function BookNow({ book, showPrice = true, className = "btn btn-primary" }) {
  const url = bookNowUrl(book);
  const price = priceOf(book);
  if (!url || !BUY_BUTTONS_ON) return null;
  return <span className="booknow">
    {showPrice && price && <span className="price">{price}</span>}
    <a className={className} href={url} target="_blank" rel="noopener noreferrer" onClick={() => track("book_now_click", { book_title: book.title, book_id: book.id, page_path: location.pathname + location.hash })}><Icon name="whatsapp" />Book now</a>
  </span>;
}
