/** A style number on a page staff also print for buyers: with our own number, the supplier's one shows on screen only. */
export function PieceNumber({ styleNo, buyerNo }: { styleNo: string; buyerNo: string | null }) {
  return buyerNo ? <>{buyerNo}<span className="print:hidden"> ({styleNo})</span></> : <>{styleNo}</>;
}
