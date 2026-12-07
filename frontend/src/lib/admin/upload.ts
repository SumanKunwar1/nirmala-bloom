import { api } from "@/lib/api";

/** Longest edge kept after resizing — plenty for full-width hero images. */
const MAX_EDGE = 2000;
/** Originals above this are refused outright (before resizing). */
export const MAX_ORIGINAL_MB = 25;
/** Sent to the API as base64; the server accepts up to ~15MB of JSON. */
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read that file."));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("That file doesn't look like a valid image."));
    img.src = src;
  });
}

/**
 * Shrink a photo so it uploads quickly: phone pictures are often 8–12MB and
 * 4000px wide, which is slow to upload and slow for visitors to download.
 * GIF and SVG are passed through untouched (resizing would break them).
 */
async function prepare(file: File): Promise<string> {
  const original = await readAsDataUrl(file);
  if (/image\/(gif|svg\+xml)/i.test(file.type)) return original;

  const img = await loadImage(original);
  const scale = Math.min(1, MAX_EDGE / Math.max(img.naturalWidth, img.naturalHeight));
  if (scale === 1 && file.size <= 1.5 * 1024 * 1024) return original;

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.naturalWidth * scale);
  canvas.height = Math.round(img.naturalHeight * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return original;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  // PNGs may need transparency (logos); photos compress far better as JPEG/WebP.
  const keepAlpha = /image\/png/i.test(file.type);
  const type = keepAlpha ? "image/webp" : "image/jpeg";
  const out = canvas.toDataURL(type, 0.86);
  // Some browsers ignore WebP and hand back PNG — use whichever is smaller.
  return out.length < original.length ? out : original;
}

/** Validate, shrink and upload an image; resolves to its public URL. */
export async function uploadImageFile(file: File): Promise<string> {
  if (!file.type.startsWith("image/"))
    throw new Error("Please choose an image file (JPG, PNG, WebP or GIF).");
  if (file.size > MAX_ORIGINAL_MB * 1024 * 1024) {
    throw new Error(`That image is larger than ${MAX_ORIGINAL_MB}MB — please pick a smaller one.`);
  }
  const dataUrl = await prepare(file);
  if (dataUrl.length * 0.75 > MAX_UPLOAD_BYTES) {
    throw new Error("That image is still too large after resizing — try a JPG instead.");
  }
  const { url } = await api<{ url: string }>("/uploads/image", {
    method: "POST",
    body: { image: dataUrl },
  });
  return url;
}
