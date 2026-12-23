/** Groups unsold pieces into one catalogue card per style (or per trading item), with a count in stock. */
type Num = number | string | null | undefined;
export type StockOrder = {
  id: string; style_no: string; jewelry_type: string | null; diamond_shape: string | null; in_ct: number | string | null;
  gross_wt?: Num; net_wt?: Num; dia_qty?: Num; colour_stone?: Num; created_at?: string | null;
};
export type StockTrade = { id: string; item: string; created_at?: string | null };
export type Range = [number | null, number | null];
export type Specs = { gross: Range; net: Range; dia: Range; colour: Range };
export type InventoryItem = {
  key: string; kind: "Order" | "Trading"; title: string; type: string | null; shapes: string[];
  ctMin: number | null; ctMax: number | null; count: number; styleKey: string | null;
  specs: Specs; added: string | null;
  /** Buyers can ask for it although none is in stock. */
  madeToOrder?: boolean;
  metal?: string | null;
  /** Staff only, when `title` is our own number: the style number behind it. Never set for buyers. */
  styleNo?: string;
};

const pos = (v: Num): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
};
const widen = (r: Range, v: number | null): Range => (v === null ? r : [r[0] === null ? v : Math.min(r[0], v), r[1] === null ? v : Math.max(r[1], v)]);
const later = (a: string | null, b?: string | null) => (b && (!a || b.slice(0, 10) > a) ? b.slice(0, 10) : a);
const emptySpecs = (): Specs => ({ gross: [null, null], net: [null, null], dia: [null, null], colour: [null, null] });

export function buildInventory(orders: StockOrder[], trades: StockTrade[], held: Set<string>): InventoryItem[] {
  const map = new Map<string, InventoryItem>();
  for (const o of orders) {
    if (held.has(o.id)) continue;                       // out with a customer: not available
    const style = (o.style_no ?? "").trim();
    if (!style) continue;
    const key = `o:${style.toUpperCase()}`;
    let it = map.get(key);
    if (!it) {
      it = { key, kind: "Order", title: style, type: null, shapes: [], ctMin: null, ctMax: null, count: 0, styleKey: style.toUpperCase(), specs: emptySpecs(), added: null };
      map.set(key, it);
    }
    it.count += 1;
    it.type = it.type ?? (o.jewelry_type?.trim() || null);
    const shape = o.diamond_shape?.trim();
    if (shape && !it.shapes.includes(shape)) it.shapes.push(shape);
    const ct = pos(o.in_ct);
    if (ct !== null) {
      it.ctMin = it.ctMin === null ? ct : Math.min(it.ctMin, ct);
      it.ctMax = it.ctMax === null ? ct : Math.max(it.ctMax, ct);
    }
    it.specs.gross = widen(it.specs.gross, pos(o.gross_wt));
    it.specs.net = widen(it.specs.net, pos(o.net_wt));
    it.specs.dia = widen(it.specs.dia, pos(o.dia_qty));
    it.specs.colour = widen(it.specs.colour, pos(o.colour_stone));
    it.added = later(it.added, o.created_at);
  }
  for (const t of trades) {
    if (held.has(t.id)) continue;
    const name = (t.item ?? "").trim();
    if (!name) continue;
    const key = `t:${name.toUpperCase()}`;
    const it = map.get(key) ?? { key, kind: "Trading" as const, title: name, type: null, shapes: [], ctMin: null, ctMax: null, count: 0, styleKey: null, specs: emptySpecs(), added: null };
    it.count += 1;
    it.added = later(it.added, t.created_at);
    map.set(key, it);
  }
  return [...map.values()].sort((a, b) => a.title.localeCompare(b.title, undefined, { numeric: true, sensitivity: "base" }));
}

export type MadeToOrder = { ct_min: Num; ct_max: Num; metal: string | null; styles: { style_no: string; style_key: string; jewelry_type: string | null; diamond_shape: string | null; photo_path: string | null } | null };

/** Adds the made-to-order designs to the stock list, as buyers see them: only with a photo, and marked on designs in stock too. */
export function withMadeToOrder(items: InventoryItem[], mto: MadeToOrder[]): InventoryItem[] {
  const byKey = new Map(mto.flatMap((m) => (m.styles ? [[m.styles.style_key, m] as const] : [])));
  const inStock = new Set(items.map((i) => i.styleKey));
  const marked = items.map((i) => { const m = i.styleKey ? byKey.get(i.styleKey) : undefined; return m ? { ...i, madeToOrder: true, metal: m.metal } : i; });
  const extra = [...byKey].flatMap(([key, m]): InventoryItem[] => (inStock.has(key) || !m.styles?.photo_path ? [] : [{
    key: `o:${key}`, kind: "Order", title: m.styles.style_no.trim(), type: m.styles.jewelry_type, shapes: m.styles.diamond_shape ? [m.styles.diamond_shape] : [],
    ctMin: pos(m.ct_min), ctMax: pos(m.ct_max), count: 0, styleKey: key, specs: emptySpecs(), added: null, madeToOrder: true, metal: m.metal,
  }]));
  return [...marked, ...extra].sort((a, b) => a.title.localeCompare(b.title, undefined, { numeric: true, sensitivity: "base" }));
}

export const totalPieces = (items: InventoryItem[]) => items.reduce((n, i) => n + i.count, 0);

/** "1.25 ct", "7.026–8 g" or "40–60 pcs"; empty when nothing is on file. */
export function rangeLabel(r: Range, unit = "", digits = 2): string {
  if (r[0] === null || r[1] === null) return "";
  const f = (n: number) => String(Math.round(n * 10 ** digits) / 10 ** digits);
  const u = unit ? ` ${unit}` : "";
  return r[0] === r[1] ? `${f(r[0])}${u}` : `${f(r[0])}–${f(r[1])}${u}`;
}

export const caratLabel = (i: Pick<InventoryItem, "ctMin" | "ctMax">) => rangeLabel([i.ctMin, i.ctMax], "ct");
