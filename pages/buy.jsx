import { SETTINGS, BUY } from "../data/books";
import { siteMeta } from "../lib/seo";
import { Meta } from "../components/site/Meta";
import { BuyPage } from "../components/site/Pages";

export default function Page() {
  const first = (BUY.books || [])[0];
  return <><Meta m={siteMeta(SETTINGS, "/buy/", { title: "Buy | " + SETTINGS.siteName, description: BUY.text || "", image: first ? first.cover : undefined })} /><BuyPage /></>;
}
