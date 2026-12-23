"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button as AxButton } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Text } from "@astryxdesign/core/Text";
import clsx from "clsx";
import { createClient } from "@supabase/supabase-js";
import { Film, ImageIcon, Loader2, Trash2, UploadCloud } from "lucide-react";
import { addStylePhoto, finishStyleVideo, startStyleVideo, uploadStylePhoto } from "@/app/actions/styles";
import { Button, Notice } from "@/components/ui";
import { matchStyle, mediaKind, videoType } from "@/lib/bulk-media";
import { supabaseEnv } from "@/lib/env";
import { MAX_VIDEO_BYTES } from "@/lib/files";
import { shrinkImage } from "@/lib/shrink";
import { videoPoster } from "@/lib/video-poster";

export type BulkStyle = { id: string; key: string; styleNo: string; hasPhoto: boolean; media: number };
const MAX_MEDIA = 12;
const MAX_FILES = 1000;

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

  // Leaving stops the upload part way, so the browser asks first.
  useEffect(() => {
    if (!busy) return;
    const ask = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [busy]);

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

  const status = (r: (typeof rows)[number], plan: NonNullable<ReturnType<typeof plans.get>>) => {
    const line = (dot: "success" | "error" | "warning" | "accent" | "neutral", text: string) => (
      <HStack gap={1.5} vAlign="center" as="span"><StatusDot variant={dot} label={text} /><Text type="supporting">{text}</Text></HStack>
    );
    if (r.state === "uploading") return <HStack gap={1.5} vAlign="center" as="span"><Loader2 className="size-4 animate-spin text-ax-text-secondary" aria-hidden /><Text type="supporting">Uploading…</Text></HStack>;
    if (r.state === "done") return line("success", "Uploaded");
    if (r.state === "failed") return line("error", r.note ?? "Failed");
    if (plan.action === "main") return line("accent", "Main photo");
    if (plan.action === "gallery") return line("neutral", "Gallery");
    return line("warning", plan.reason ?? "Needs a style");
  };

  return (
    <VStack gap={4}>
      <label
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); if (!busy) add([...e.dataTransfer.files]); }}
        className={clsx("flex cursor-pointer flex-col items-center gap-2 rounded-ax-container border-2 border-dashed p-8 text-center transition-colors",
          over ? "border-ax-accent bg-ax-muted" : "border-ax-border bg-ax-card hover:bg-ax-muted", busy && "pointer-events-none opacity-60")}>
        <UploadCloud className="size-9 text-ax-accent" aria-hidden />
        <Text type="label">Drop photos and videos here, or tap to choose</Text>
        <Text type="supporting" color="secondary">JPG, PNG or WebP photos; MP4, WebM or MOV videos up to 50 MB. Up to {MAX_FILES} at a time.</Text>
        <input ref={input} type="file" multiple accept="image/*,video/mp4,video/webm,video/quicktime" disabled={busy} onChange={(e) => add([...(e.target.files ?? [])])} className="sr-only" />
      </label>

      {rows.length > 0 && (
        <>
          <HStack gap={3} justify="between" vAlign="center" wrap="wrap">
            <Text type="supporting" color="secondary">
              {rows.length} {rows.length === 1 ? "file" : "files"} · <Text type="supporting" weight="medium">{todo.length} ready</Text>
              {done > 0 && <> · {done} uploaded</>}{busy && <> · keep this page open</>}{unmatched > 0 && <> · {unmatched} need a style</>}
            </Text>
            <HStack gap={2}>
              <Button type="button" variant="ghost" disabled={busy} onClick={() => { setRows([]); setMsg(undefined); }}>Clear</Button>
              <Button type="button" loading={busy} disabled={!todo.length} onClick={uploadAll}>Upload {todo.length || ""} {todo.length === 1 ? "file" : "files"}</Button>
            </HStack>
          </HStack>
          {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}

          <datalist id="style-numbers">{styles.map((s) => <option key={s.id} value={s.styleNo} />)}</datalist>
          <Card padding={0}>
            <List hasDividers edge="padded" aria-label="Files to upload">
              {rows.map((r) => {
                const plan = plans.get(r.n)!;
                const style = plan.styleKey ? byKey.get(plan.styleKey) : undefined;
                const Icon = r.kind === "video" ? Film : ImageIcon;
                return (
                  <ListItem
                    key={r.n}
                    startContent={<Icon className="size-5 shrink-0 text-ax-text-secondary" aria-hidden />}
                    label={r.file.name}
                    description={mb(r.file.size)}
                    endContent={
                      <HStack gap={4} vAlign="center" wrap="wrap" justify="end">
                        {r.matched ? (
                          <Link href={`/dashboard/styles?edit=${style?.id}`} type="label">{style?.styleNo}</Link>
                        ) : r.kind && r.state !== "done" ? (
                          // A native input because it needs list= for the model-number suggestions, which Astryx TextInput does not forward.
                          <input aria-label={`Model number for ${r.file.name}`} list="style-numbers" value={r.typed} disabled={busy} placeholder="Type model no."
                            onChange={(e) => patch(r.n, { typed: e.target.value })}
                            className="block min-h-10 w-44 rounded-ax-element border border-ax-border-control bg-ax-surface px-2 text-sm text-ax-text focus-visible:outline-2 focus-visible:outline-ax-accent" />
                        ) : <Text color="secondary">—</Text>}
                        {status(r, plan)}
                        <AxButton label={`Remove ${r.file.name} from the list`} isIconOnly variant="ghost" size="sm" isDisabled={busy}
                          icon={<Trash2 className="size-4" aria-hidden />} onClick={() => setRows((rs) => rs.filter((x) => x.n !== r.n))} />
                      </HStack>
                    }
                  />
                );
              })}
            </List>
          </Card>
        </>
      )}
    </VStack>
  );
}
