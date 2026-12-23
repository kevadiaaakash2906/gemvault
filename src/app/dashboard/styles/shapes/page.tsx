import type { Metadata } from "next";
import { Banner } from "@astryxdesign/core/Banner";
import { VStack } from "@astryxdesign/core/Stack";
import { BackLink } from "@/components/back-link";
import { PageHeader } from "@/components/page-header";
import { ShapeEditor, type ShapeRow } from "@/components/shape-editor";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fetchAllRows } from "@/lib/fetch-all";

export const metadata: Metadata = { title: "Set shapes" };

export default async function StyleShapesPage({ searchParams }: { searchParams: Promise<{ q?: string; show?: string }> }) {
  await requirePermission("styles.edit");
  const sp = await searchParams;
  const supabase = await createClient();
  const [styles, mto] = await Promise.all([fetchAllRows(supabase, "styles", "style_key", true), fetchAllRows(supabase, "made_to_order", "style_id", true)]);
  const made = new Set(mto.rows.map((m) => String(m.style_id)));
  const mine = styles.rows.filter((r) => made.has(String(r.id)));

  const paths = [...new Set(mine.map((r) => (r.photo_path ?? r.thumb_path) as string | null).filter((p): p is string => !!p))];
  const urls: Record<string, string> = {};
  for (let i = 0; i < paths.length; i += 200) {
    const { data: signed } = await supabase.storage.from("style-photos").createSignedUrls(paths.slice(i, i + 200), 3600);
    (signed ?? []).forEach((x) => { if (x.path && x.signedUrl) urls[x.path] = x.signedUrl; });
  }
  const rows: ShapeRow[] = mine.map((r) => {
    const no = String(r.style_no).trim(), ours = r.buyer_no ? String(r.buyer_no) : "";
    return {
      id: String(r.id), name: ours || no, styleNo: ours ? no : "", type: String(r.jewelry_type ?? ""), shape: String(r.diamond_shape ?? "").trim(),
      photo: urls[String(r.photo_path ?? r.thumb_path)] ?? null,
    };
  }).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

  return (
    <VStack gap={5}>
      <BackLink href="/dashboard/styles" label="All styles" />
      <PageHeader title="Set shapes" description="For made-to-order designs. Tap every photo with the same diamond shape, choose the shape, then save. Pieces in stock take their shape from the order instead." />
      {(styles.failed || mto.failed) && <Banner status="error" collapsible={false} title="Could not load everything. Please refresh the page." />}
      <ShapeEditor rows={rows} initial={{ q: (sp.q ?? "").slice(0, 80), show: sp.show === "all" ? "all" : "none" }} />
    </VStack>
  );
}
