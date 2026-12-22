import type { SupabaseClient } from "@supabase/supabase-js";

/** A link to a style's small photo that works for an hour, or null when it has none. */
export async function stylePhotoUrl(supabase: SupabaseClient, path: string | null | undefined): Promise<string | null> {
  if (!path) return null;
  const { data } = await supabase.storage.from("style-photos").createSignedUrl(path, 3600);
  return data?.signedUrl ?? null;
}
