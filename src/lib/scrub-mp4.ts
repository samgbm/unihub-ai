const CONTAINERS = new Set(["moov", "trak"]);
// Where phones and editors keep GPS position, device model and XMP.
const METADATA = new Set(["udta", "meta", "uuid"]);

/**
 * Blanks an MP4's metadata in place. Each box keeps its size and becomes "free" space, which
 * players skip, so the offsets that point at the video itself stay correct.
 */
export function scrubMp4<T extends Uint8Array>(bytes: T, start = 0, end = bytes.length): T {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let at = start;
  while (at + 8 <= end) {
    let size = view.getUint32(at);
    let header = 8;
    if (size === 1 && at + 16 <= end) {
      size = Number(view.getBigUint64(at + 8));
      header = 16;
    } else if (size === 0) {
      size = end - at;
    }
    if (size < header || at + size > end) break;

    const type = String.fromCharCode(...bytes.subarray(at + 4, at + 8));
    if (CONTAINERS.has(type)) {
      scrubMp4(bytes, at + header, at + size);
    } else if (METADATA.has(type)) {
      bytes.set([0x66, 0x72, 0x65, 0x65], at + 4); // "free"
      bytes.fill(0, at + header, at + size);
    }
    at += size;
  }
  return bytes;
}
