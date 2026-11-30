/* Saves a generated file for the user. On the real site this is a normal
   browser download. In the Claude preview, downloads go through the viewer,
   which asks the user to confirm. */
export async function saveFile(filename, data, mime = "application/json") {
  if (process.env.FT_PREVIEW && window.claude && typeof window.claude.use === "function") {
    const d = await window.claude.use("downloads");
    if (d) {
      try { await d.save({ filename, data }); return "saved"; }
      catch (e) { if (e && e.code === "declined") return "declined"; throw new Error(e && e.message || "The file couldn’t be saved here."); }
    }
  }
  const blob = data instanceof Blob ? data : new Blob([data], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return "saved";
}
