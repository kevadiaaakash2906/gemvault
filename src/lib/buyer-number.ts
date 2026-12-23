import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

const key = (s: unknown) => String(s ?? "").trim().toUpperCase();

/** Our own numbers (VJ-1001) for styles that come from a supplier: papers given to a buyer show these, never the supplier's. */
export async function buyerNumbers(sb: SupabaseClient, styleNos: unknown[]): Promise<(styleNo: unknown) => string | null> {
  const keys = [...new Set(styleNos.map(key).filter(Boolean))];
  const map = new Map<string, string>();
  for (let i = 0; i < keys.length; i += 100) {
    const { data, error } = await sb.from("styles").select("style_key,buyer_no").in("style_key", keys.slice(i, i + 100)).not("buyer_no", "is", null);
    // 42703: the database update (20261223000036) is not in yet. Any other failure must not print a supplier's number.
    if (error && error.code !== "42703") throw new Error("Could not read the style numbers.");
    (data ?? []).forEach((r) => map.set(String(r.style_key), String(r.buyer_no)));
  }
  return (s) => map.get(key(s)) ?? null;
}
