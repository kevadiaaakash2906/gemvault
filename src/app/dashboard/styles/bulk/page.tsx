import type { Metadata } from "next";
import Link from "next/link";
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
    <div className="max-w-5xl space-y-6">
      <div>
        <p className="text-sm"><Link href="/dashboard/styles" className="text-forest underline-offset-4 hover:underline">Styles</Link> <span className="text-ink-soft">/ Bulk upload</span></p>
        <h1 className="mt-1 font-display text-3xl text-forest">Bulk upload photos and videos</h1>
        <p className="mt-1 max-w-prose text-ink-soft">
          Name each file by its model number, for example <code className="rounded bg-parchment px-1">CLBR-0423A.mp4</code>. For a second photo of the same piece add a number:
          <code className="rounded bg-parchment px-1">CLBR-0423A (2).jpg</code>. A style without a photo gets its first photo as the main one; everything else goes into its gallery (up to 12).
        </p>
      </div>
      {list.failed || mediaRes.error ? (
        <p role="alert" className="rounded-md border border-danger/40 bg-red-50 p-3 text-danger">
          {mediaRes.error ? "Galleries need their database update first (supabase/migrations/20261218000029_buyer_portal.sql)." : "Could not load styles. Please refresh the page."}
        </p>
      ) : <BulkUpload styles={styles} />}
    </div>
  );
}
