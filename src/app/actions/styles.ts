"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { IMAGE_EXT, IMAGE_MIME, MAX_MAIN_BYTES, MAX_THUMB_BYTES, MAX_VIDEO_BYTES, VIDEO_EXT, bucketFor, detectImageType } from "@/lib/files";
import { styleSchema } from "@/lib/validation";
import { PLAIN_SHAPES } from "@/lib/diamond-shapes";
import type { ActionResult } from "@/app/actions/auth";

export type StyleSaveResult = ActionResult & { id?: string };
export type StyleLookup = { found: boolean; id?: string; jewelry_type?: string; diamond_shape?: string; thumbUrl?: string | null };

function friendly(error: { code?: string; message: string }): string {
  if (error.code === "23505") return "That style number already exists.";
  if (error.code === "42883" || error.code === "PGRST202" || error.code === "42P01") return "More photos and videos need their database update first (supabase/migrations/20261218000029_buyer_portal.sql).";
  if (error.code === "42501" || error.code === "P0001" || error.code === "P0002") return error.message;
  return error.message.length < 200 ? error.message : "That did not save. Check your internet connection and try again; if it keeps happening, refresh the page.";
}

export async function saveStyle(values: unknown): Promise<StyleSaveResult> {
  await requirePermission("styles.edit");
  const parsed = styleSchema.safeParse(values);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("save_style", { p: parsed.data });
  if (error) return { error: friendly(error) };
  revalidatePath("/dashboard/styles");
  return { id: data as string, success: "Saved." };
}

async function readImage(file: FormDataEntryValue | null, maxBytes: number, label: string) {
  if (!(file instanceof File) || file.size === 0) return { error: `Choose a ${label} first.` } as const;
  if (file.size > maxBytes) return { error: `The ${label} is too large. Try again.` } as const;
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = detectImageType(bytes);
  if (!kind) return { error: "That file is not a photo (JPG, PNG or WebP)." } as const;
  return { bytes, kind } as const;
}

export async function uploadStylePhoto(formData: FormData): Promise<ActionResult> {
  await requirePermission("styles.edit");
  const styleId = String(formData.get("styleId") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(styleId)) return { error: "This style could not be found. Refresh the page and try again." };
  const main = await readImage(formData.get("photo"), MAX_MAIN_BYTES, "photo");
  if ("error" in main) return { error: main.error };
  const thumb = await readImage(formData.get("thumb"), MAX_THUMB_BYTES, "small picture");
  if ("error" in thumb) return { error: thumb.error };

  const supabase = await createClient();
  const base = `${styleId}/${randomUUID()}`;
  const photoPath = `${base}.${IMAGE_EXT[main.kind]}`;
  const thumbPath = `${base}-t.${IMAGE_EXT[thumb.kind]}`;
  const up1 = await supabase.storage.from("style-photos").upload(photoPath, main.bytes, { contentType: IMAGE_MIME[main.kind] });
  if (up1.error) return { error: "The photo could not be uploaded. Please try again." };
  const up2 = await supabase.storage.from("style-photos").upload(thumbPath, thumb.bytes, { contentType: IMAGE_MIME[thumb.kind] });
  if (up2.error) {
    await supabase.storage.from("style-photos").remove([photoPath]);
    return { error: "The photo could not be uploaded. Please try again." };
  }
  const { data: old, error } = await supabase.rpc("set_style_photo", { p_style: styleId, p_photo: photoPath, p_thumb: thumbPath });
  if (error) {
    await supabase.storage.from("style-photos").remove([photoPath, thumbPath]);
    return { error: friendly(error) };
  }
  const stale = ((old as (string | null)[] | null) ?? []).filter((p): p is string => !!p);
  if (stale.length) await supabase.storage.from("style-photos").remove(stale);
  revalidatePath("/dashboard", "layout");
  return { success: "Photo saved." };
}

export async function deleteStyle(styleId: string): Promise<ActionResult> {
  await requirePermission("styles.delete");
  if (!/^[0-9a-f-]{36}$/i.test(styleId)) return { error: "This style could not be found. Refresh the page and try again." };
  const supabase = await createClient();
  const { data: old, error } = await supabase.rpc("delete_style", { p_style: styleId });
  if (error) return { error: friendly(error) };
  await removeFiles(supabase, (old as (string | null)[] | null) ?? []);
  revalidatePath("/dashboard", "layout");
  return { success: "Style deleted." };
}

/** Used by the order form: finds a style by its number so type, shape and photo can be filled in. */
export async function lookupStyle(styleNo: string): Promise<StyleLookup> {
  await requirePermission("styles.view");
  const key = String(styleNo ?? "").trim().toUpperCase();
  if (!key || key.length > 120) return { found: false };
  const supabase = await createClient();
  const { data } = await supabase.from("styles").select("id,jewelry_type,diamond_shape,thumb_path").eq("style_key", key).maybeSingle();
  if (!data) return { found: false };
  let thumbUrl: string | null = null;
  if (data.thumb_path) {
    const { data: signed } = await supabase.storage.from("style-photos").createSignedUrl(data.thumb_path, 3600);
    thumbUrl = signed?.signedUrl ?? null;
  }
  return { found: true, id: data.id, jewelry_type: data.jewelry_type ?? "", diamond_shape: data.diamond_shape ?? "", thumbUrl };
}

type Sb = Awaited<ReturnType<typeof createClient>>;
async function removeFiles(supabase: Sb, paths: (string | null)[]) {
  const list = paths.filter((p): p is string => !!p);
  for (const bucket of ["style-photos", "style-videos"] as const) {
    const mine = list.filter((p) => bucketFor(p) === bucket);
    if (mine.length) await supabase.storage.from(bucket).remove(mine);
  }
}
const isId = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v);

/** Gives several designs the same diamond shape at once (an empty shape clears it). `done` lists the ones that saved. */
export async function setStyleShapes(ids: string[], shape: string): Promise<ActionResult & { done?: string[] }> {
  await requirePermission("styles.edit");
  if (!Array.isArray(ids) || !ids.length || ids.length > 200 || !ids.every(isId)) return { error: "Choose between 1 and 200 designs." };
  if (shape !== "" && !PLAIN_SHAPES.includes(shape)) return { error: "Choose a shape from the list." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("styles").select("id,style_no,jewelry_type").in("id", ids);
  if (error) return { error: friendly(error) };
  const done: string[] = [];
  let failed: string | undefined = (data ?? []).length < new Set(ids).size ? "Some designs no longer exist. Refresh the page." : undefined;
  for (let i = 0; i < data.length; i += 10) {
    await Promise.all(data.slice(i, i + 10).map(async (s) => {
      // save_style writes the type too, so it is sent back unchanged.
      const r = await supabase.rpc("save_style", { p: { id: s.id, style_no: s.style_no, jewelry_type: s.jewelry_type ?? "", diamond_shape: shape } });
      if (r.error) failed = friendly(r.error); else done.push(s.id);
    }));
  }
  revalidatePath("/dashboard", "layout");
  return failed ? { error: `${done.length} of ${ids.length} saved. ${failed}`, done } : { success: `${done.length} ${done.length === 1 ? "design" : "designs"} ${shape ? `set to ${shape}` : "cleared"}.`, done };
}

/** Adds one more photo to a style's gallery (the main photo stays as it is). */
export async function addStylePhoto(formData: FormData): Promise<ActionResult> {
  await requirePermission("styles.edit");
  const styleId = formData.get("styleId");
  if (!isId(styleId)) return { error: "This style could not be found. Refresh the page and try again." };
  const main = await readImage(formData.get("photo"), MAX_MAIN_BYTES, "photo");
  if ("error" in main) return { error: main.error };
  const thumb = await readImage(formData.get("thumb"), MAX_THUMB_BYTES, "small picture");
  if ("error" in thumb) return { error: thumb.error };

  const supabase = await createClient();
  const base = `${styleId}/${randomUUID()}`;
  const photoPath = `${base}.${IMAGE_EXT[main.kind]}`;
  const thumbPath = `${base}-t.${IMAGE_EXT[thumb.kind]}`;
  const up1 = await supabase.storage.from("style-photos").upload(photoPath, main.bytes, { contentType: IMAGE_MIME[main.kind] });
  if (up1.error) return { error: "The photo could not be uploaded. Please try again." };
  const up2 = await supabase.storage.from("style-photos").upload(thumbPath, thumb.bytes, { contentType: IMAGE_MIME[thumb.kind] });
  if (up2.error) {
    await supabase.storage.from("style-photos").remove([photoPath]);
    return { error: "The photo could not be uploaded. Please try again." };
  }
  const { error } = await supabase.rpc("add_style_media", { p_style: styleId, p_kind: "photo", p_path: photoPath, p_thumb: thumbPath });
  if (error) {
    await supabase.storage.from("style-photos").remove([photoPath, thumbPath]);
    return { error: friendly(error) };
  }
  revalidatePath("/dashboard", "layout");
  return { success: "Photo added." };
}

export type VideoTicket = { error?: string; path?: string; token?: string };

/** Step 1 of adding a video: a one-time upload link, so the browser can send the file straight to storage. */
export async function startStyleVideo(styleId: string, type: string, size: number): Promise<VideoTicket> {
  await requirePermission("styles.edit");
  if (!isId(styleId)) return { error: "This style could not be found. Refresh the page and try again." };
  const ext = VIDEO_EXT[type];
  if (!ext) return { error: "Use an MP4, WebM or MOV video." };
  if (!Number.isFinite(size) || size <= 0 || size > MAX_VIDEO_BYTES) return { error: "The video is too large (50 MB at most). Try a shorter clip." };
  const supabase = await createClient();
  const path = `${styleId}/${randomUUID()}.${ext}`;
  const { data, error } = await supabase.storage.from("style-videos").createSignedUploadUrl(path);
  if (error || !data) return { error: "Videos are not ready yet: the style-videos storage needs its database update first (supabase/migrations/20261218000029_buyer_portal.sql)." };
  return { path: data.path, token: data.token };
}

/** Step 2: once the video is uploaded, record it (with an optional still picture for the catalogue). */
export async function finishStyleVideo(formData: FormData): Promise<ActionResult> {
  await requirePermission("styles.edit");
  const styleId = formData.get("styleId");
  const path = formData.get("path");
  if (!isId(styleId) || typeof path !== "string" || !path.startsWith(`${styleId}/`) || bucketFor(path) !== "style-videos" || path.length > 200) return { error: "The video upload did not finish. Choose the video again." };
  const supabase = await createClient();
  let thumbPath: string | null = null;
  const poster = formData.get("thumb");
  if (poster instanceof File && poster.size > 0) {
    const t = await readImage(poster, MAX_THUMB_BYTES, "small picture");
    if (!("error" in t)) {
      const p = `${path.replace(/\.[a-z0-9]+$/i, "")}-t.${IMAGE_EXT[t.kind]}`;
      const up = await supabase.storage.from("style-photos").upload(p, t.bytes, { contentType: IMAGE_MIME[t.kind] });
      if (!up.error) thumbPath = p;
    }
  }
  const { error } = await supabase.rpc("add_style_media", { p_style: styleId, p_kind: "video", p_path: path, p_thumb: thumbPath });
  if (error) {
    await removeFiles(supabase, [path, thumbPath]);
    return { error: friendly(error) };
  }
  revalidatePath("/dashboard", "layout");
  return { success: "Video added." };
}

export async function deleteStyleMedia(id: string): Promise<ActionResult> {
  await requirePermission("styles.edit");
  if (!isId(id)) return { error: "This file could not be found. Refresh the page and try again." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("delete_style_media", { p_id: id });
  if (error) return { error: friendly(error) };
  await removeFiles(supabase, (data as string[] | null) ?? []);
  revalidatePath("/dashboard", "layout");
  return { success: "Removed." };
}
