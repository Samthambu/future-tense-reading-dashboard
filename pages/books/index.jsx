import { SETTINGS } from "../../data/books";
import { siteMeta } from "../../lib/seo";
import { Meta } from "../../components/site/Meta";
import { BooksIndex } from "../../components/site/BookPage";

export default function Page() {
  return <><Meta m={siteMeta(SETTINGS, "/books/", { title: "Books | " + SETTINGS.siteName, description: "Short Christian books from " + SETTINGS.publisher + ". " + SETTINGS.tagline })} /><BooksIndex /></>;
}
