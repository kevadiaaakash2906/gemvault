import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

/** Reads a whole table or view, 1000 rows at a time (the database returns at most 1000 per request). */
export async function fetchAllRows(supabase: SupabaseClient, table: string, order: string, ascending = false): Promise<{ rows: Record<string, unknown>[]; failed: boolean }> {
  const rows: Record<string, unknown>[] = [];
  for (let from = 0; from < 20000; from += 1000) {
    const { data, error } = await supabase.from(table).select("*").order(order, { ascending }).range(from, from + 999);
    if (error) return { rows, failed: true };
    rows.push(...(data ?? []));
    if ((data ?? []).length < 1000) break;
  }
  return { rows, failed: false };
}
