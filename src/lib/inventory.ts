/** Groups unsold pieces into one catalogue card per style (or per trading item), with a count in stock. */
export type StockOrder = { id: string; style_no: string; jewelry_type: string | null; diamond_shape: string | null; in_ct: number | string | null };
export type StockTrade = { id: string; item: string };
export type InventoryItem = {
  key: string; kind: "Order" | "Trading"; title: string; type: string | null; shapes: string[];
  ctMin: number | null; ctMax: number | null; count: number; styleKey: string | null;
};

export function buildInventory(orders: StockOrder[], trades: StockTrade[], held: Set<string>): InventoryItem[] {
  const map = new Map<string, InventoryItem>();
  for (const o of orders) {
    if (held.has(o.id)) continue;                       // out with a customer: not available
    const style = (o.style_no ?? "").trim();
    if (!style) continue;
    const key = `o:${style.toUpperCase()}`;
    let it = map.get(key);
    if (!it) {
      it = { key, kind: "Order", title: style, type: null, shapes: [], ctMin: null, ctMax: null, count: 0, styleKey: style.toUpperCase() };
      map.set(key, it);
    }
    it.count += 1;
    it.type = it.type ?? (o.jewelry_type?.trim() || null);
    const shape = o.diamond_shape?.trim();
    if (shape && !it.shapes.includes(shape)) it.shapes.push(shape);
    const ct = o.in_ct === null || o.in_ct === "" ? NaN : Number(o.in_ct);
    if (Number.isFinite(ct) && ct > 0) {
      it.ctMin = it.ctMin === null ? ct : Math.min(it.ctMin, ct);
      it.ctMax = it.ctMax === null ? ct : Math.max(it.ctMax, ct);
    }
  }
  for (const t of trades) {
    if (held.has(t.id)) continue;
    const name = (t.item ?? "").trim();
    if (!name) continue;
    const key = `t:${name.toUpperCase()}`;
    const it = map.get(key) ?? { key, kind: "Trading" as const, title: name, type: null, shapes: [], ctMin: null, ctMax: null, count: 0, styleKey: null };
    it.count += 1;
    map.set(key, it);
  }
  return [...map.values()].sort((a, b) => a.title.localeCompare(b.title, undefined, { numeric: true, sensitivity: "base" }));
}

export const totalPieces = (items: InventoryItem[]) => items.reduce((n, i) => n + i.count, 0);

/** "1.25 ct" or "1.00–2.10 ct"; empty when no carat weight is on file. */
export function caratLabel(i: Pick<InventoryItem, "ctMin" | "ctMax">): string {
  if (i.ctMin === null || i.ctMax === null) return "";
  const f = (n: number) => String(Math.round(n * 100) / 100);
  return i.ctMin === i.ctMax ? `${f(i.ctMin)} ct` : `${f(i.ctMin)}–${f(i.ctMax)} ct`;
}
