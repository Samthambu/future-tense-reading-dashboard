import "@fontsource-variable/literata";
import "@fontsource/manrope/400.css";
import "@fontsource/manrope/500.css";
import "@fontsource/manrope/600.css";
import "@fontsource/manrope/700.css";
import "../styles/globals.css";
import { Tracking } from "../components/Tracking";
import { PwaUpdates } from "../components/Pwa";

export default function MyApp({ Component, pageProps }) {
  return <><Component {...pageProps} /><PwaUpdates /><Tracking /></>;
}
