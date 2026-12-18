import { VIDEO_EXT } from "@/lib/files";

/** What kind of file it is, judged by its type (or its extension when the browser gives no type). */
export function mediaKind(name: string, type: string): "photo" | "video" | null {
  if (VIDEO_EXT[type] || /\.(mp4|webm|mov)$/i.test(name)) return "video";
  if (type.startsWith("image/") || /\.(jpe?g|png|webp|heic|heif)$/i.test(name)) return "photo";
  return null;
}

/** Video type for the upload, from the browser or the extension (some phones send an empty type). */
export function videoType(name: string, type: string): string | null {
  if (VIDEO_EXT[type]) return type;
  const ext = name.toLowerCase().match(/\.(mp4|webm|mov)$/)?.[1];
  return ext === "mp4" ? "video/mp4" : ext === "webm" ? "video/webm" : ext === "mov" ? "video/quicktime" : null;
}

const norm = (s: string) => s.trim().replace(/\s+/g, " ").toUpperCase();

/**
 * The style a file belongs to, from its name. "CLBR-0423A.mp4" matches style CLBR-0423A. A number added for a
 * second photo is ignored: "CLBR-0423A (2).jpg", "CLBR-0423A_2.jpg", "CLBR-0423A 2.jpg", "CLBR-0423A copy.jpg",
 * and, only when the full name is not itself a style, "CLBR-0423A-2.jpg". Null when no style matches.
 */
export function matchStyle(fileName: string, keys: ReadonlySet<string>): string | null {
  const base = norm(fileName.replace(/\.[a-z0-9]{2,5}$/i, ""));
  if (!base) return null;
  const tries = [
    base,
    base.replace(/\s*\(\d{1,3}\)$/, ""),
    base.replace(/\s+COPY(\s*\d{0,3})?$/, ""),
    base.replace(/[ _]+\d{1,3}$/, ""),
    base.replace(/-\d{1,2}$/, ""),
  ].map(norm);
  return tries.find((t) => t && keys.has(t)) ?? null;
}
