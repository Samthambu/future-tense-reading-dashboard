import { bookNowUrl, priceOf } from "../../data/books";
import { Icon } from "../ui";

/* "Book now" opens WhatsApp with a message naming the book.
   The WhatsApp link and message are set in Admin → Settings. */
export function BookNow({ book, showPrice = true, className = "btn btn-primary" }) {
  const url = bookNowUrl(book);
  const price = priceOf(book);
  if (!url) return null;
  return <span className="booknow">
    {showPrice && price && <span className="price">{price}</span>}
    <a className={className} href={url} target="_blank" rel="noopener noreferrer"><Icon name="whatsapp" />Book now</a>
  </span>;
}
