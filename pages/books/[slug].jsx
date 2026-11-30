import { BOOKS, SETTINGS, bookById } from "../../data/books";
import { bookMeta } from "../../lib/seo";
import { Meta } from "../../components/site/Meta";
import { BookPage } from "../../components/site/BookPage";

export const getStaticPaths = () => ({ paths: BOOKS.map(b => ({ params: { slug: b.id } })), fallback: false });
export const getStaticProps = ({ params }) => ({ props: { slug: params.slug } });

export default function Page({ slug }) {
  const book = bookById(slug);
  return <><Meta m={bookMeta(SETTINGS, book)} /><BookPage book={book} /></>;
}
