export const MAX_MAIN_BYTES = 1_500_000;   // the website shrinks photos before sending, so real ones are far smaller
export const MAX_THUMB_BYTES = 150_000;

export function detectImageType(bytes: Uint8Array): "jpeg" | "png" | "webp" | null {
  const at = (i: number) => bytes[i];
  if (at(0) === 0xff && at(1) === 0xd8 && at(2) === 0xff) return "jpeg";
  if (at(0) === 0x89 && at(1) === 0x50 && at(2) === 0x4e && at(3) === 0x47) return "png";
  if (at(0) === 0x52 && at(1) === 0x49 && at(2) === 0x46 && at(3) === 0x46 && at(8) === 0x57 && at(9) === 0x45 && at(10) === 0x42 && at(11) === 0x50) return "webp";
  return null;
}

export const IMAGE_MIME: Record<string, string> = { jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };
export const IMAGE_EXT: Record<string, string> = { jpeg: "jpg", png: "png", webp: "webp" };

/** Videos for a style go straight from the browser to storage (they are too big for a server action). */
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
export const VIDEO_EXT: Record<string, string> = { "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov" };
/** Which storage bucket a style file lives in: videos in style-videos, photos and their small pictures in style-photos. */
export const bucketFor = (path: string) => (/\.(mp4|webm|mov)$/i.test(path) ? "style-videos" : "style-photos");
