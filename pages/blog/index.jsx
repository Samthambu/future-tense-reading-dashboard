import { SETTINGS } from "../../data/books";
import { siteMeta } from "../../lib/seo";
import { Meta } from "../../components/site/Meta";
import { BlogIndex } from "../../components/site/Blog";

export default function Page() {
  return <><Meta m={siteMeta(SETTINGS, "/blog/", { title: "Blog | " + SETTINGS.siteName, description: "Reflections, reading plans and news from " + SETTINGS.publisher + "." })} /><BlogIndex /></>;
}
