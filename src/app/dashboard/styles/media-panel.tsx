"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { Play, Trash2 } from "lucide-react";
import { addStylePhoto, deleteStyleMedia, finishStyleVideo, startStyleVideo } from "@/app/actions/styles";
import type { ActionResult } from "@/app/actions/auth";
import { Card } from "@astryxdesign/core/Card";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Heading, Text } from "@astryxdesign/core/Text";
import { Notice } from "@/components/ui";
import { supabaseEnv } from "@/lib/env";
import { MAX_VIDEO_BYTES, VIDEO_EXT } from "@/lib/files";
import { shrinkImage } from "@/lib/shrink";
import { videoPoster } from "@/lib/video-poster";

export type StyleMediaView = { id: string; kind: "photo" | "video"; url: string | null; thumb: string | null };
const MAX_MEDIA = 12;

/** Extra photos and videos for a style, shown as a gallery in the catalogue. */
export function MediaPanel({ styleId, media }: { styleId: string; media: StyleMediaView[] }) {
  const router = useRouter();
  const photos = useRef<HTMLInputElement>(null);
  const video = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<ActionResult>();
  const [status, setStatus] = useState("");
  const [pending, start] = useTransition();
  const room = MAX_MEDIA - media.length;

  const addPhotos = (files: File[]) => start(async () => {
    setMsg(undefined);
    if (files.length > room) { setMsg({ error: `There is room for ${room} more. Choose fewer files.` }); return; }
    let added = 0;
    for (const [n, file] of files.entries()) {
      setStatus(`Uploading photo ${n + 1} of ${files.length}…`);
      try {
        const [photo, thumb] = await Promise.all([shrinkImage(file, 1600, 0.85), shrinkImage(file, 360, 0.75)]);
        const fd = new FormData();
        fd.set("styleId", styleId);
        fd.set("photo", new File([photo], "photo.jpg", { type: "image/jpeg" }));
        fd.set("thumb", new File([thumb], "thumb.jpg", { type: "image/jpeg" }));
        const r = await addStylePhoto(fd);
        if (r.error) { setMsg({ error: added ? `${added} added, then: ${r.error}` : r.error }); break; }
        added += 1;
      } catch {
        setMsg({ error: `"${file.name}" could not be read. Try another photo.` });
        break;
      }
    }
    setStatus("");
    if (photos.current) photos.current.value = "";
    if (added) { if (added === files.length) setMsg({ success: added === 1 ? "Photo added." : `${added} photos added.` }); router.refresh(); }
  });

  const addVideo = (file: File | undefined) => start(async () => {
    setMsg(undefined);
    if (!file) return;
    if (!VIDEO_EXT[file.type]) { setMsg({ error: "Use an MP4, WebM or MOV video." }); return; }
    if (file.size > MAX_VIDEO_BYTES) { setMsg({ error: "The video is too large (50 MB at most). Try a shorter clip." }); return; }
    setStatus("Preparing the video…");
    const ticket = await startStyleVideo(styleId, file.type, file.size);
    if (ticket.error || !ticket.path || !ticket.token) { setStatus(""); setMsg({ error: ticket.error ?? "The video could not be uploaded." }); return; }
    setStatus(`Uploading the video (${Math.round(file.size / 1024 / 1024)} MB)…`);
    const { url, key } = supabaseEnv();
    const up = await createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
      .storage.from("style-videos").uploadToSignedUrl(ticket.path, ticket.token, file, { contentType: file.type });
    if (up.error) { setStatus(""); setMsg({ error: "The video could not be uploaded. Please try again." }); return; }
    setStatus("Saving…");
    const fd = new FormData();
    fd.set("styleId", styleId);
    fd.set("path", ticket.path);
    const poster = await videoPoster(file);
    if (poster) fd.set("thumb", new File([poster], "poster.jpg", { type: "image/jpeg" }));
    const r = await finishStyleVideo(fd);
    setStatus("");
    setMsg(r);
    if (video.current) video.current.value = "";
    if (r.success) router.refresh();
  });

  const remove = (id: string) => {
    if (!window.confirm("Remove this from the gallery?")) return;
    start(async () => {
      setMsg(undefined);
      const r = await deleteStyleMedia(id);
      setMsg(r);
      if (r.success) router.refresh();
    });
  };

  return (
    <Card padding={6}>
    <VStack gap={4} as="section" aria-labelledby="gallery">
      <VStack gap={1}>
        <Heading level={2} id="gallery">More photos and videos</Heading>
        <Text type="supporting" color="secondary">Shown after the main photo in the catalogue, where buyers can zoom in and play videos. Up to {MAX_MEDIA} per style.</Text>
      </VStack>
      {media.length > 0 ? (
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {media.map((m) => (
            <li key={m.id} className="relative aspect-square overflow-hidden rounded-ax-element border border-ax-border bg-ax-muted">
              {m.kind === "video" && !m.thumb && m.url
                ? <video src={m.url} muted playsInline preload="metadata" className="size-full object-cover" />
                // eslint-disable-next-line @next/next/no-img-element
                : (m.thumb ?? m.url) && <img src={(m.thumb ?? m.url)!} alt="" className="size-full object-cover" />}
              {m.kind === "video" && <span className="absolute bottom-1 left-1 inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white"><Play className="size-3 fill-white" aria-hidden /> Video</span>}
              <button type="button" onClick={() => remove(m.id)} disabled={pending} aria-label={m.kind === "video" ? "Remove this video" : "Remove this photo"}
                className="absolute right-1 top-1 grid size-9 place-items-center rounded-full bg-ax-surface/90 text-ax-error shadow hover:bg-ax-surface disabled:opacity-50"><Trash2 className="size-4" aria-hidden /></button>
            </li>
          ))}
        </ul>
      ) : <Text color="secondary">None yet.</Text>}
      {room > 0 ? (
        <HStack gap={6} wrap="wrap">
          <VStack gap={1}>
            <label htmlFor="more-photos" className="text-sm font-medium text-ax-text">Add photos (you can pick several)</label>
            <input id="more-photos" ref={photos} type="file" accept="image/*" multiple disabled={pending} onChange={(e) => addPhotos([...(e.target.files ?? [])])} className="block min-h-11 text-sm text-ax-text" />
          </VStack>
          <VStack gap={1}>
            <label htmlFor="more-video" className="text-sm font-medium text-ax-text">Add a video (MP4, WebM or MOV, up to 50 MB)</label>
            <input id="more-video" ref={video} type="file" accept="video/mp4,video/webm,video/quicktime" disabled={pending} onChange={(e) => addVideo(e.target.files?.[0])} className="block min-h-11 text-sm text-ax-text" />
          </VStack>
        </HStack>
      ) : <Text type="supporting" color="secondary">The gallery is full. Remove one to add another.</Text>}
      {status && <Text type="supporting" color="secondary" role="status">{status}</Text>}
      {msg?.error && <Notice tone="error">{msg.error}</Notice>}
      {msg?.success && <Notice tone="success">{msg.success}</Notice>}
      {pending && !status && <Text className="sr-only" role="status">Working…</Text>}
    </VStack>
    </Card>
  );
}
