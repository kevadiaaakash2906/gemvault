import { z } from "zod";

export const COMPANIES = [
  { value: "vinere", label: "Vinere" },
  { value: "pvinere", label: "P-Vinere" },
  { value: "adornet", label: "ADORNET" },
  { value: "trading", label: "Trading" },
] as const;
export type CompanyFilter = (typeof COMPANIES)[number]["value"];

/** Which pieces the Private pieces page lists. */
export const SHOWS = [
  { value: "unsold", label: "Not sold" },
  { value: "private", label: "Private only" },
  { value: "all", label: "Everything" },
] as const;
export type Show = (typeof SHOWS)[number]["value"];

/** One row on the page. `kind` says which table it lives in. */
export type PrivateRow = {
  id: string; kind: "order" | "trade"; company: string; srNo: number | null; title: string; type: string | null;
  status: "in_stock" | "held" | "sold"; hidden: boolean;
};

export const setHiddenSchema = z.object({
  kind: z.enum(["order", "trade"]),
  ids: z.array(z.uuid()).min(1, "Choose at least one piece.").max(500, "Too many pieces at once (500 at most)."),
  hidden: z.boolean(),
});

/** Keeps a search usable in a database filter: letters, digits, spaces, dot, dash and slash only. */
export function cleanSearch(q: string | undefined): string {
  return (q ?? "").replace(/[^\p{L}\p{N} .\-/]/gu, "").trim().slice(0, 60);
}
