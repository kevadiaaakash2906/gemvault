import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Plus, Upload } from "lucide-react";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { fetchAllRows } from "@/lib/fetch-all";
import { parsePage } from "@/lib/ledger";
import { StyleEditor } from "./style-editor";
import type { StyleMediaView } from "./media-panel";
import { bucketFor } from "@/lib/files";
import { StylesBrowser, type StyleRow } from "@/components/styles-browser";
import { StylePricePanel } from "@/components/style-price-panel";

export const metadata: Metadata = { title: "Styles" };
const s = (v: unknown) => (v === null || v === undefined ? "" : String(v));

export default async function StylesPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string; edit?: string; new?: string }> }) {
  const session = await requirePermission("styles.view");
  const sp = await searchParams;
  const supabase = await createClient();
  const canEdit = can(session.role, "styles.edit");

  if (sp.new && canEdit) {
    return (
      <div className="space-y-6">
        <h1 className="font-display text-3xl text-forest">Add style</h1>
        <StyleEditor initial={{ style_no: "", jewelry_type: "", diamond_shape: "" }} isNew photoUrl={null} orderCount={0} canDelete={false} />
      </div>
    );
  }

  if (sp.edit) {
    if (!/^[0-9a-f-]{36}$/i.test(sp.edit)) notFound();
    const { data: st } = await supabase.from("style_overview").select("*").eq("id", sp.edit).maybeSingle();
    if (!st) notFound();
    let photoUrl: string | null = null;
    if (st.photo_path) {
      const { data: signed } = await supabase.storage.from("style-photos").createSignedUrl(st.photo_path, 3600);
      photoUrl = signed?.signedUrl ?? null;
    }
    const { data: pr } = await supabase.from("style_prices").select("list_price").eq("style_id", st.id).maybeSingle();
    // Extra photos and videos (left out before the buyer-portal database update, and for people who cannot edit).
    let media: StyleMediaView[] | undefined;
    if (canEdit) {
      const { data: rows, error: mErr } = await supabase.from("style_media").select("id,kind,path,thumb_path").eq("style_id", st.id).order("position").order("created_at");
      if (!mErr) {
        const all = (rows ?? []).flatMap((r) => [r.path, r.thumb_path]).filter((p): p is string => !!p);
        const urls: Record<string, string> = {};
        for (const bucket of ["style-photos", "style-videos"] as const) {
          const mine = all.filter((p) => bucketFor(p) === bucket);
          if (!mine.length) continue;
          const { data: signed } = await supabase.storage.from(bucket).createSignedUrls(mine, 3600);
          (signed ?? []).forEach((x) => { if (x.path && x.signedUrl) urls[x.path] = x.signedUrl; });
        }
        media = (rows ?? []).map((r) => ({ id: r.id, kind: r.kind, url: urls[r.path] ?? null, thumb: r.thumb_path ? urls[r.thumb_path] ?? null : null }));
      }
    }
    return (
      <div className="space-y-6">
        <h1 className="font-display text-3xl text-forest">Style {st.style_no}</h1>
        <StyleEditor initial={{ id: st.id, style_no: st.style_no, jewelry_type: s(st.jewelry_type), diamond_shape: s(st.diamond_shape) }}
          isNew={false} photoUrl={photoUrl} orderCount={st.orders_count} canDelete={can(session.role, "styles.delete")} media={media} />
        {canEdit && <StylePricePanel styleId={st.id} initial={pr?.list_price != null ? String(pr.list_price) : ""} />}
      </div>
    );
  }

  const list = await fetchAllRows(supabase, "style_overview", "style_key", true);
  const rows = list.rows as unknown as StyleRow[];
  const paths = [...new Set(rows.map((r) => r.thumb_path).filter((p): p is string => !!p))];
  const urls: Record<string, string> = {};
  for (let i = 0; i < paths.length; i += 200) {
    const { data: signed } = await supabase.storage.from("style-photos").createSignedUrls(paths.slice(i, i + 200), 3600);
    (signed ?? []).forEach((x) => { if (x.path && x.signedUrl) urls[x.path] = x.signedUrl; });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl text-forest">Styles</h1>
          <p className="text-ink-soft">Each has one photo, used by every order with that style number.</p>
        </div>
        {canEdit && (
          <div className="flex flex-wrap gap-2">
            <Link href="/dashboard/styles/bulk" className="inline-flex min-h-11 items-center gap-2 rounded-md border border-gold-soft bg-white px-4 text-sm font-semibold hover:bg-parchment"><Upload className="size-4" aria-hidden /> Bulk upload</Link>
            <Link href="/dashboard/styles/prices" className="inline-flex min-h-11 items-center rounded-md border border-gold-soft bg-white px-4 text-sm font-semibold hover:bg-parchment">Set prices</Link>
            <Link href="/dashboard/styles?new=1" className="inline-flex min-h-11 items-center gap-2 rounded-md bg-forest px-4 text-sm font-semibold text-ivory hover:bg-forest-deep"><Plus className="size-4" aria-hidden /> Add style</Link>
          </div>
        )}
      </div>
      {list.failed && <p role="alert" className="rounded-md border border-danger/40 bg-red-50 p-3 text-danger">Could not load styles. Please refresh the page.</p>}
      <StylesBrowser rows={rows} urls={urls} initial={{ q: (sp.q ?? "").slice(0, 80), page: parsePage(sp.page) }} />
    </div>
  );
}
