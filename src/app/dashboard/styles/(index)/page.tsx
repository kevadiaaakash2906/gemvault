import type { Metadata } from "next";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { VStack } from "@astryxdesign/core/Stack";
import { BackLink } from "@/components/back-link";
import { PageHeader } from "@/components/page-header";
import { notFound } from "next/navigation";
import { Plus, Upload } from "lucide-react";
import { requirePermission } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { fetchAllRows } from "@/lib/fetch-all";
import { parsePage } from "@/lib/ledger";
import { StyleEditor } from "../style-editor";
import type { StyleMediaView } from "../media-panel";
import { bucketFor } from "@/lib/files";
import { StylesBrowser, type StyleRow } from "@/components/styles-browser";
import { MadeToOrderPanel } from "@/components/made-to-order-panel";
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
      <VStack gap={5}>
        <BackLink href="/dashboard/styles" label="All styles" />
        <PageHeader title="Add style" />
        <StyleEditor initial={{ style_no: "", jewelry_type: "", diamond_shape: "" }} isNew photoUrl={null} orderCount={0} canDelete={false} />
      </VStack>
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
    const { data: mto, error: mtoErr } = await supabase.from("made_to_order").select("ct_min,ct_max,metal").eq("style_id", st.id).maybeSingle();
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
      <VStack gap={5}>
        <BackLink href="/dashboard/styles" label="All styles" />
        <PageHeader title={`Style ${st.style_no}`} description={st.buyer_no ? `Buyers see ${st.buyer_no} instead, so they cannot look up the supplier.` : undefined} />
        <StyleEditor initial={{ id: st.id, style_no: st.style_no, jewelry_type: s(st.jewelry_type), diamond_shape: s(st.diamond_shape) }}
          isNew={false} photoUrl={photoUrl} orderCount={st.orders_count} canDelete={can(session.role, "styles.delete")} media={media} />
        {canEdit && !mtoErr && <MadeToOrderPanel hasPhoto={!!st.photo_path} initial={{ style_id: st.id, on: !!mto, ct_min: s(mto?.ct_min), ct_max: s(mto?.ct_max), metal: s(mto?.metal) }} />}
        {canEdit && <StylePricePanel styleId={st.id} initial={pr?.list_price != null ? String(pr.list_price) : ""} />}
      </VStack>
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
    <VStack gap={5}>
      <PageHeader
        title="Styles"
        description="Each has one photo, used by every order with that style number."
        actions={canEdit && <>
          <Button href="/dashboard/styles/bulk" label="Bulk upload" variant="secondary" icon={<Upload className="size-4" aria-hidden />} />
          <Button href="/dashboard/styles/prices" label="Set prices" variant="secondary" />
          <Button href="/dashboard/styles/shapes" label="Set shapes" variant="secondary" />
          <Button href="/dashboard/styles?new=1" label="Add style" variant="primary" icon={<Plus className="size-4" aria-hidden />} />
        </>}
      />
      {list.failed && <Banner status="error" collapsible={false} title="Could not load styles. Please refresh the page." />}
      <StylesBrowser rows={rows} urls={urls} initial={{ q: (sp.q ?? "").slice(0, 80), page: parsePage(sp.page) }} />
    </VStack>
  );
}
