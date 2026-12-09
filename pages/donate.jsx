import { SETTINGS, PAGES } from "../data/books";
import { siteMeta } from "../lib/seo";
import { Meta } from "../components/site/Meta";
import { DonatePage } from "../components/site/Pages";

export default function Page() {
  return <><Meta m={siteMeta(SETTINGS, "/donate/", { title: "Donate | " + SETTINGS.siteName, description: (PAGES.donate && PAGES.donate.lead) || "" })} /><DonatePage /></>;
}
