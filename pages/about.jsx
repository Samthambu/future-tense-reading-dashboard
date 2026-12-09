import { SETTINGS, PAGES } from "../data/books";
import { siteMeta } from "../lib/seo";
import { Meta } from "../components/site/Meta";
import { AboutPage } from "../components/site/Pages";

export default function Page() {
  const a = PAGES.about || {};
  return <><Meta m={siteMeta(SETTINGS, "/about/", { title: "About " + (a.name || "Me") + " | " + SETTINGS.siteName, description: a.lead || "", image: a.photo || undefined })} /><AboutPage /></>;
}
