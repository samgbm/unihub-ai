import { fetchJson, RequestError } from "./api-client";

/**
 * Redraws a photo at a sensible size before upload. Redrawing also drops its metadata, which
 * on a phone photo includes where it was taken.
 */
export async function prepareImage(file: File, { square }: { square: boolean }): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => {
    throw new RequestError("INVALID_MEDIA");
  });
  const { width, height } = bitmap;
  const cropped = square ? Math.min(width, height) : null;
  const sourceWidth = cropped ?? width;
  const sourceHeight = cropped ?? height;
  const scale = Math.min(1, (square ? 640 : 2000) / Math.max(sourceWidth, sourceHeight));

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(sourceWidth * scale);
  canvas.height = Math.round(sourceHeight * scale);
  canvas
    .getContext("2d")!
    .drawImage(
      bitmap,
      (width - sourceWidth) / 2,
      (height - sourceHeight) / 2,
      sourceWidth,
      sourceHeight,
      0,
      0,
      canvas.width,
      canvas.height,
    );
  bitmap.close();

  const encode = (type: string) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.86));
  // Browsers that cannot write WebP hand back a PNG, which is far bigger than a JPEG.
  const webp = await encode("image/webp");
  const blob = webp?.type === "image/webp" ? webp : await encode("image/jpeg");
  if (!blob) throw new RequestError("INVALID_MEDIA");
  return blob;
}

export async function uploadImage(file: File, type: "PHOTO" | "PORTFOLIO") {
  const form = new FormData();
  form.set("file", await prepareImage(file, { square: type === "PHOTO" }));
  form.set("type", type);
  // The file name makes a fair first caption: "stairwell-study.jpg" becomes "stairwell study".
  form.set("title", type === "PHOTO" ? "" : toTitle(file.name));
  await fetchJson("/api/me/media", { method: "POST", body: form }, 60_000);
}

/** Camera names such as IMG_2041 say nothing, so they become no caption at all. */
export function toTitle(fileName: string) {
  const words = fileName.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").replace(/\p{Cc}/gu, "").trim();
  return /^(img|dsc|pxl|image|photo|screenshot|whatsapp)?[\d\s().:]*$/i.test(words)
    ? ""
    : words.slice(0, 80);
}
