/* Preview-only backend: saves admin changes in this browser so the dashboard
   can be tried before it is connected to GitHub. */
import { FILES, DEMO_KEY } from "../../data/books";

const read = () => { try { return JSON.parse(localStorage.getItem(DEMO_KEY)) || { files: {} }; } catch (e) { return { files: {} }; } };

export function demoBackend(role) {
  return {
    kind: "demo",
    label: "Preview (saved in this browser)",
    async connect() { return { login: "demo-" + role, name: "Demo " + role, demoRole: role }; },
    async load() {
      const files = {};
      for (const [p, v] of Object.entries(FILES)) if (p.startsWith("content/")) files[p] = JSON.parse(JSON.stringify(v));
      return files;
    },
    async commit(changes) {
      const st = read();
      for (const c of changes) {
        if (c.delete) st.files[c.path] = null;
        else if (c.base64) st.files[c.path] = c.dataUrl;
        else st.files[c.path] = c.json;
      }
      try { localStorage.setItem(DEMO_KEY, JSON.stringify(st)); }
      catch (e) { throw new Error("This browser’s storage is full. Use smaller images, or reset the preview from the Dashboard."); }
      try { sessionStorage.setItem("ft-demo-changed", "1"); } catch (e) {}
      return "demo";
    },
    async invite() {}, async uninvite() {},
    async deployStatus() { return { status: "completed", conclusion: "success", demo: true }; },
    changes() { return read().files || {}; },
    reset() { try { localStorage.removeItem(DEMO_KEY); sessionStorage.setItem("ft-demo-changed", "1"); } catch (e) {} }
  };
}
