import Head from "next/head";
import dynamic from "next/dynamic";

/* Admin dashboard: runs only in the browser and saves to GitHub. */
const AdminApp = dynamic(() => import("../components/admin/AdminApp"), {
  ssr: false, loading: () => <p style={{ padding: 40, textAlign: "center" }}>Loading the dashboard…</p>
});

export default function Admin() {
  return <>
    <Head>
      <title>Admin · Future Tense</title>
      <meta name="robots" content="noindex, nofollow" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
    </Head>
    <AdminApp />
  </>;
}
