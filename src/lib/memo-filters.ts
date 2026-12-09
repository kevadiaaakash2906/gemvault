/** The memo list's tabs and sort choices. A plain module, so server pages can use it (a "use client" file cannot export lists to the server). */
export const MEMO_TABS = ["all", "unpaid", "partial", "paid", "out"] as const;
export const MEMO_SORTS = ["newest", "oldest", "balance"] as const;
