import type { Metadata } from "next";
import { Banner } from "@astryxdesign/core/Banner";
import { Code } from "@astryxdesign/core/Code";
import { VStack } from "@astryxdesign/core/Stack";
import { BackLink } from "@/components/back-link";
import { PageHeader } from "@/components/page-header";
import { requirePermission } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fetchAllRows } from "@/lib/fetch-all";
import { BulkUpload, type BulkStyle } from "./bulk-upload";

export const metadata: Metadata = { title: "Bulk upload" };

/** Many photos and videos at once, each matched to its style by the model number in its file name. */
export default async function BulkUploadPage() {
  await requirePermission("styles.edit");
  const supabase = await createClient();
  const [list, mediaRes] = await Promise.all([
    fetchAllRows(supabase, "style_overview", "style_key", true),
    supabase.from("style_media").select("style_id").limit(20000),
  ]);
  const extra = new Map<string, number>();
  for (const m of mediaRes.data ?? []) extra.set(String(m.style_id), (extra.get(String(m.style_id)) ?? 0) + 1);
  const styles: BulkStyle[] = list.rows.map((r) => ({
    id: String(r.id), key: String(r.style_key), styleNo: String(r.style_no),
    hasPhoto: !!r.photo_path, media: extra.get(String(r.id)) ?? 0,
  }));

  return (
    <VStack gap={5} className="max-w-5xl">
      <BackLink href="/dashboard/styles" label="All styles" />
      <PageHeader
        title="Bulk upload photos and videos"
        description={<>Name each file by its model number, for example <Code>CLBR-0423A.mp4</Code>. For a second photo of the same piece add a number: <Code>CLBR-0423A (2).jpg</Code>. A style without a photo gets its first photo as the main one; everything else goes into its gallery (up to 12).</>}
      />
      {list.failed || mediaRes.error ? (
        <Banner status="error" collapsible={false} title={mediaRes.error ? "Galleries need their database update first (supabase/migrations/20261218000029_buyer_portal.sql)." : "Could not load styles. Please refresh the page."} />
      ) : <BulkUpload styles={styles} />}
    </VStack>
  );
}
