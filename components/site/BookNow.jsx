import { bookNowUrl, priceOf } from "../../data/books";
import { Icon } from "../ui";
import { track } from "../../lib/track";

/* "Book now" opens WhatsApp with a message naming the book.
   The WhatsApp link and message are set in Admin → Settings. */
export function BookNow({ book, showPrice = true, className = "btn btn-primary" }) {
  const url = bookNowUrl(book);
  const price = priceOf(book);
  if (!url) return null;
  return <span className="booknow">
    {showPrice && price && <span className="price">{price}</span>}
    <a className={className} href={url} target="_blank" rel="noopener noreferrer" onClick={() => track("book_now_click", { book_title: book.title, book_id: book.id, page_path: location.pathname + location.hash })}><Icon name="whatsapp" />Book now</a>
  </span>;
}
