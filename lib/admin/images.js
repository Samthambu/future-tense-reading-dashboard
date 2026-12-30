/* Resizes an uploaded image in the browser before it is saved, so the site stays fast.
   Returns base64 data for GitHub plus a data: URL for previews. */
const MAX = { cover: 900, logo: 320, social: 1200, blog: 1400, share: 1600 };
/* "share" images (idea images, Today's idea images, ads) become the picture in
   WhatsApp/Facebook link previews, so they are saved as JPEG, which every app shows. */

export async function prepareImage(file, kind) {
  if (!/^image\/(png|jpe?g|webp|gif)$/i.test(file.type)) throw new Error("Please choose a PNG, JPG, WebP or GIF image.");
  if (file.size > 15 * 1024 * 1024) throw new Error("That image is over 15 MB. Please choose a smaller one.");
  const bmp = await createImageBitmap(file);
  const max = MAX[kind] || 1200;
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  canvas.getContext("2d").drawImage(bmp, 0, 0, w, h);
  let blob = kind === "share" ? null : await new Promise(r => canvas.toBlob(r, "image/webp", 0.86));
  if (!blob || blob.type !== "image/webp") blob = await new Promise(r => canvas.toBlob(r, kind === "logo" ? "image/png" : "image/jpeg", 0.86));
  const ext = blob.type === "image/webp" ? "webp" : blob.type === "image/png" ? "png" : "jpg";
  const dataUrl = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(blob); });
  return { ext, dataUrl, base64: dataUrl.split(",")[1], width: w, height: h, bytes: blob.size };
}

/* Lets newly uploaded images show in the admin (and the preview) before the site rebuilds. */
export function registerAsset(repoPath, dataUrl) {
  window.__ftAssets = window.__ftAssets || {};
  window.__ftAssets[repoPath] = dataUrl;
}
