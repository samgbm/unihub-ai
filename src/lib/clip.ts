import { CLIP_TYPES, MAX_CLIP_BYTES, MAX_CLIP_SECONDS } from "./account";
import { RequestError, sendJson } from "./api-client";
import { toTitle, uploadImage } from "./image";
import { scrubMp4 } from "./scrub-mp4";

/** Resolves only when this browser can really play the file, and it is short enough. */
async function checkPlayable(file: File) {
  const url = URL.createObjectURL(file);
  try {
    const seconds = await new Promise<number>((resolve, reject) => {
      const video = document.createElement("video");
      const fail = () => reject(new RequestError("INVALID_MEDIA"));
      const timer = setTimeout(fail, 15_000);
      video.preload = "metadata";
      video.onloadedmetadata = () => {
        clearTimeout(timer);
        // No picture means a codec this browser cannot decode, or a sound-only file.
        if (video.videoWidth === 0) fail();
        else resolve(video.duration);
      };
      video.onerror = fail;
      video.src = url;
    });
    // Recorded WebM files report an endless duration. The size limit still applies to them.
    if (Number.isFinite(seconds) && seconds > MAX_CLIP_SECONDS + 1) throw new RequestError("INVALID_MEDIA");
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function uploadClip(file: File) {
  const type = CLIP_TYPES.find((allowed) => allowed === file.type);
  if (!type || file.size > MAX_CLIP_BYTES) throw new RequestError("INVALID_MEDIA");
  await checkPlayable(file);

  const bytes = new Uint8Array(await file.arrayBuffer());
  const body = new Blob([type === "video/mp4" ? scrubMp4(bytes) : bytes], { type });
  const { media_id, upload_url } = await sendJson<{ media_id: string; upload_url: string }>(
    "/api/me/media/clip",
    "POST",
    { type, size: body.size },
  );
  const sent = await fetch(upload_url, {
    method: "PUT",
    headers: { "Content-Type": type },
    body,
    signal: AbortSignal.timeout(180_000),
  });
  if (!sent.ok) throw new RequestError("UNAVAILABLE");
  await sendJson("/api/me/media/clip", "PUT", { id: media_id, title: toTitle(file.name) });
}

/** Adds a photo or a clip to the caller's portfolio. */
export const uploadPost = (file: File) =>
  file.type.startsWith("video/") ? uploadClip(file) : uploadImage(file, "PORTFOLIO");
