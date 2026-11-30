import { POSTS, SETTINGS, postBySlug } from "../../data/books";
import { postMeta } from "../../lib/seo";
import { Meta } from "../../components/site/Meta";
import { BlogPost } from "../../components/site/Blog";

export const getStaticPaths = () => ({ paths: POSTS.map(p => ({ params: { slug: p.slug } })), fallback: false });
export const getStaticProps = ({ params }) => ({ props: { slug: params.slug } });

export default function Page({ slug }) {
  const post = postBySlug(slug);
  return <><Meta m={postMeta(SETTINGS, post)} /><BlogPost post={post} /></>;
}
