"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import clsx from "clsx";
import { createClient } from "@supabase/supabase-js";
import { CheckCircle2, Film, ImageIcon, Loader2, Trash2, UploadCloud, XCircle } from "lucide-react";
import { addStylePhoto, finishStyleVideo, startStyleVideo, uploadStylePhoto } from "@/app/actions/styles";
import { Button, Notice } from "@/components/ui";
import { matchStyle, mediaKind, videoType } from "@/lib/bulk-media";
import { supabaseEnv } from "@/lib/env";
import { MAX_VIDEO_BYTES } from "@/lib/files";
import { shrinkImage } from "@/lib/shrink";
import { videoPoster } from "@/lib/video-poster";

export type BulkStyle = { id: string; key: string; styleNo: string; hasPhoto: boolean; media: number };
const MAX_MEDIA = 12;
const MAX_FILES = 200;

type State = "ready" | "uploading" | "done" | "failed";
type Row = { n: number; file: File; kind: "photo" | "video" | null; matched: string | null; typed: string; state: State; note?: string };
/** What will happen to a file, worked out before anything is sent. */
type Plan = { styleKey: string | null; action: "main" | "gallery" | null; reason?: string };

const mb = (b: number) => (b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

export function BulkUpload({ styles }: { styles: BulkStyle[] }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const byKey = useMemo(() => new Map(styles.map((s) => [s.key, s])), [styles]);
  const keys = useMemo(() => new Set(byKey.keys()), [byKey]);
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string }>();
  const counter = useRef(0);

  const add = (files: File[]) => {
    setMsg(undefined);
    const room = MAX_FILES - rows.length;
    if (files.length > room) setMsg({ tone: "error", text: `Up to ${MAX_FILES} files at a time. The first ${room} were added.` });
    // Files named exactly as their style come first, so "CLBR-0423A.jpg" becomes the main photo before "CLBR-0423A (2).jpg".
    const exact = (f: File, key: string | null) => key !== null && f.name.replace(/\.[a-z0-9]{2,5}$/i, "").trim().replace(/\s+/g, " ").toUpperCase() === key;
    const fresh = files.slice(0, Math.max(0, room))
      .map((file) => ({ file, matched: matchStyle(file.name, keys) }))
      .sort((a, b) => (a.matched ?? "\uffff").localeCompare(b.matched ?? "\uffff") || Number(exact(b.file, b.matched)) - Number(exact(a.file, a.matched)) || a.file.name.localeCompare(b.file.name, undefined, { numeric: true }))
      .map(({ file, matched }): Row => ({ n: ++counter.current, file, kind: mediaKind(file.name, file.type), matched, typed: "", state: "ready" }));
    setRows((r) => [...r, ...fresh]);
    if (input.current) input.current.value = "";
  };

  // Plan every file in order, counting what earlier files in the batch will add to each style.
  const plans = useMemo(() => {
    const hasPhoto = new Map(styles.map((s) => [s.key, s.hasPhoto]));
    const media = new Map(styles.map((s) => [s.key, s.media]));
    return new Map(rows.map((r): [number, Plan] => {
      const typedKey = r.typed.trim().replace(/\s+/g, " ").toUpperCase();
      const key = r.matched ?? (keys.has(typedKey) ? typedKey : null);
      if (!r.kind) return [r.n, { styleKey: key, action: null, reason: "Not a photo or video" }];
      if (r.kind === "video" && (!videoType(r.file.name, r.file.type) || r.file.size > MAX_VIDEO_BYTES))
        return [r.n, { styleKey: key, action: null, reason: r.file.size > MAX_VIDEO_BYTES ? "Video over 50 MB" : "Use MP4, WebM or MOV" }];
      if (!key) return [r.n, { styleKey: null, action: null, reason: r.typed ? "No style with that number" : "No matching style: type its number" }];
      if (r.state === "done") return [r.n, { styleKey: key, action: null, reason: "Uploaded" }];
      if (r.kind === "photo" && !hasPhoto.get(key)) { hasPhoto.set(key, true); return [r.n, { styleKey: key, action: "main" }]; }
      const used = media.get(key) ?? 0;
      if (used >= MAX_MEDIA) return [r.n, { styleKey: key, action: null, reason: "Gallery full (12)" }];
      media.set(key, used + 1);
      return [r.n, { styleKey: key, action: "gallery" }];
    }));
  }, [rows, styles, keys]);

  const todo = rows.filter((r) => r.state !== "done" && plans.get(r.n)?.action);
  const done = rows.filter((r) => r.state === "done").length;
  const patch = (n: number, p: Partial<Row>) => setRows((rs) => rs.map((r) => (r.n === n ? { ...r, ...p } : r)));

  async function sendPhoto(style: BulkStyle, file: File, main: boolean): Promise<string | null> {
    const [photo, thumb] = await Promise.all([shrinkImage(file, 1600, 0.85), shrinkImage(file, 360, 0.75)]);
    const fd = new FormData();
    fd.set("styleId", style.id);
    fd.set("photo", new File([photo], "photo.jpg", { type: "image/jpeg" }));
    fd.set("thumb", new File([thumb], "thumb.jpg", { type: "image/jpeg" }));
    const r = main ? await uploadStylePhoto(fd) : await addStylePhoto(fd);
    return r.error ?? null;
  }

  async function sendVideo(style: BulkStyle, file: File): Promise<string | null> {
    const type = videoType(file.name, file.type)!;
    const ticket = await startStyleVideo(style.id, type, file.size);
    if (ticket.error || !ticket.path || !ticket.token) return ticket.error ?? "The video could not be uploaded.";
    const { url, key } = supabaseEnv();
    const up = await createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
      .storage.from("style-videos").uploadToSignedUrl(ticket.path, ticket.token, file, { contentType: type });
    if (up.error) return "The video could not be uploaded. Please try again.";
    const fd = new FormData();
    fd.set("styleId", style.id);
    fd.set("path", ticket.path);
    const poster = await videoPoster(file);
    if (poster) fd.set("thumb", new File([poster], "poster.jpg", { type: "image/jpeg" }));
    const r = await finishStyleVideo(fd);
    return r.error ?? null;
  }

  const uploadAll = async () => {
    setBusy(true);
    setMsg(undefined);
    let ok = 0, bad = 0;
    for (const r of todo) {
      const plan = plans.get(r.n)!;
      const style = byKey.get(plan.styleKey!)!;
      patch(r.n, { state: "uploading", note: undefined });
      let err: string | null;
      try {
        err = r.kind === "video" ? await sendVideo(style, r.file) : await sendPhoto(style, r.file, plan.action === "main");
      } catch {
        err = r.kind === "photo" ? "This photo could not be read (try JPG or PNG)." : "The video could not be uploaded.";
      }
      if (err) { bad += 1; patch(r.n, { state: "failed", note: err }); } else { ok += 1; patch(r.n, { state: "done" }); }
    }
    setBusy(false);
    setMsg(bad ? { tone: "error", text: `${ok} uploaded, ${bad} failed. Fix them and press Upload again.` } : { tone: "success", text: `${ok} ${ok === 1 ? "file" : "files"} uploaded.` });
    if (ok) router.refresh();
  };

  const unmatched = rows.filter((r) => r.kind && !plans.get(r.n)?.styleKey && r.state !== "done").length;

  return (
    <div className="space-y-4">
      <label
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); if (!busy) add([...e.dataTransfer.files]); }}
        className={clsx("flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed p-8 text-center transition",
          over ? "border-forest bg-forest/5" : "border-gold-soft bg-white hover:bg-parchment/50", busy && "pointer-events-none opacity-60")}>
        <UploadCloud className="size-9 text-gold-deep" aria-hidden />
        <span className="font-medium text-forest">Drop photos and videos here, or tap to choose</span>
        <span className="text-sm text-ink-soft">JPG, PNG or WebP photos; MP4, WebM or MOV videos up to 50 MB. Up to {MAX_FILES} at a time.</span>
        <input ref={input} type="file" multiple accept="image/*,video/mp4,video/webm,video/quicktime" disabled={busy} onChange={(e) => add([...(e.target.files ?? [])])} className="sr-only" />
      </label>

      {rows.length > 0 && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink-soft">
              {rows.length} {rows.length === 1 ? "file" : "files"} · <strong className="font-medium text-forest">{todo.length} ready</strong>
              {done > 0 && <> · {done} uploaded</>}{unmatched > 0 && <> · <span className="text-amber-800">{unmatched} need a style</span></>}
            </p>
            <div className="flex gap-2">
              <Button type="button" variant="ghost" disabled={busy} onClick={() => { setRows([]); setMsg(undefined); }}>Clear</Button>
              <Button type="button" loading={busy} disabled={!todo.length} onClick={uploadAll}>Upload {todo.length || ""} {todo.length === 1 ? "file" : "files"}</Button>
            </div>
          </div>
          {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}

          <datalist id="style-numbers">{styles.map((s) => <option key={s.id} value={s.styleNo} />)}</datalist>
          <ul className="divide-y divide-gold-soft overflow-hidden rounded-md border border-gold-soft bg-white">
            {rows.map((r) => {
              const plan = plans.get(r.n)!;
              const style = plan.styleKey ? byKey.get(plan.styleKey) : undefined;
              const Icon = r.kind === "video" ? Film : ImageIcon;
              return (
                <li key={r.n} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-3">
                  <Icon className="size-5 shrink-0 text-gold-deep" aria-hidden />
                  <div className="min-w-0 flex-1 basis-48">
                    <p className="truncate text-sm font-medium" title={r.file.name}>{r.file.name}</p>
                    <p className="text-xs text-ink-soft">{mb(r.file.size)}</p>
                  </div>
                  <div className="min-w-0 basis-52 text-sm">
                    {r.matched ? (
                      <Link href={`/dashboard/styles?edit=${style?.id}`} className="font-medium text-forest underline-offset-4 hover:underline">{style?.styleNo}</Link>
                    ) : r.kind && r.state !== "done" ? (
                      <input aria-label={`Model number for ${r.file.name}`} list="style-numbers" value={r.typed} disabled={busy} placeholder="Type model no."
                        onChange={(e) => patch(r.n, { typed: e.target.value })} className="block min-h-10 w-full rounded-md border border-gold-soft bg-white px-2" />
                    ) : <span className="text-ink-soft">—</span>}
                  </div>
                  <div className="flex min-w-40 items-center gap-2 text-sm">
                    {r.state === "uploading" ? <><Loader2 className="size-4 animate-spin text-forest" aria-hidden /> Uploading…</>
                      : r.state === "done" ? <><CheckCircle2 className="size-4 text-forest" aria-hidden /> Uploaded</>
                      : r.state === "failed" ? <><XCircle className="size-4 shrink-0 text-danger" aria-hidden /><span className="text-danger">{r.note}</span></>
                      : plan.action === "main" ? <span className="rounded-full bg-forest/10 px-2.5 py-0.5 font-medium text-forest">Main photo</span>
                      : plan.action === "gallery" ? <span className="rounded-full bg-parchment px-2.5 py-0.5 font-medium">Gallery</span>
                      : <span className="text-amber-800">{plan.reason}</span>}
                  </div>
                  <button type="button" disabled={busy} onClick={() => setRows((rs) => rs.filter((x) => x.n !== r.n))} aria-label={`Remove ${r.file.name} from the list`}
                    className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-parchment hover:text-danger disabled:opacity-40"><Trash2 className="size-4" aria-hidden /></button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
