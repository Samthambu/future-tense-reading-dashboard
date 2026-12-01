import dynamic from "next/dynamic";
import { SETTINGS } from "../data/books";
import { siteMeta } from "../lib/seo";
import { Meta } from "../components/site/Meta";

/* The app reads the reader's private data from their browser, so it renders
   only in the browser (no server-side rendering). */
const App = dynamic(() => import("../components/App"), {
  ssr: false,
  loading: () => <p style={{ padding: 40, textAlign: "center", color: "#7D4B3F" }}>Opening your library…</p>
});

export default function Page() {
  return (
    <>
      <Meta m={siteMeta(SETTINGS, "/")} />
      <noscript><p style={{ padding: 40 }}>Please turn on JavaScript to use the reading app. You can still browse our <a href="/books/">books</a> and <a href="https://mytheologyscrapbook.wordpress.com/">blog</a>.</p></noscript>
      <App />
    </>
  );
}
