import { describe, expect, it } from "vitest";
import { ageTone, daysWaiting, fmtPct, marginPct, mergeBuyers, mergeMonths, monthLabel, memoAfterSale, refundDue, signedUsd, waitingLabel } from "@/lib/reports";

const today = new Date("2026-10-27T09:00:00Z");

describe("daysWaiting", () => {
  it("counts whole days up to today", () => {
    expect(daysWaiting("2026-10-26", today)).toBe(1);
    expect(daysWaiting("2026-10-17", today)).toBe(10);
    expect(daysWaiting("2026-08-26", today)).toBe(62);
  });
  it("is zero today and never negative for future dates", () => {
    expect(daysWaiting("2026-10-27", today)).toBe(0);
    expect(daysWaiting("2026-12-03", today)).toBe(0);
  });
  it("returns null when there is no usable date", () => {
    expect(daysWaiting(null, today)).toBeNull();
    expect(daysWaiting(undefined, today)).toBeNull();
    expect(daysWaiting("not a date", today)).toBeNull();
  });
  it("is not thrown off by the time of day", () => {
    expect(daysWaiting("2026-10-26", new Date("2026-10-27T00:00:01Z"))).toBe(1);
    expect(daysWaiting("2026-10-26", new Date("2026-10-27T23:59:59Z"))).toBe(1);
  });
});

describe("waiting labels and colours", () => {
  it("words the wait", () => {
    expect(waitingLabel(null)).toBe("—");
    expect(waitingLabel(0)).toBe("Today");
    expect(waitingLabel(1)).toBe("1 day");
    expect(waitingLabel(45)).toBe("45 days");
  });
  it("turns amber at 30 days and red at 60", () => {
    expect(ageTone(null)).toBe("ok");
    expect(ageTone(29)).toBe("ok");
    expect(ageTone(30)).toBe("amber");
    expect(ageTone(59)).toBe("amber");
    expect(ageTone(60)).toBe("red");
  });
});

describe("margin and month labels", () => {
  it("measures profit against sales, and refuses to divide by zero", () => {
    expect(marginPct(241.27, 1300)).toBeCloseTo(18.56, 2);
    expect(marginPct(-300, 2000)).toBe(-15);
    expect(marginPct(10, 0)).toBeNull();
    expect(fmtPct(18.5555)).toBe("18.6%");
    expect(fmtPct(null)).toBe("—");
  });
  it("labels months, including sales with no date", () => {
    expect(monthLabel("2026-08-01")).toBe("Aug 2026");
    expect(monthLabel(null)).toBe("No sale date");
  });
});

describe("signedUsd", () => {
  it("puts a plus on gains and keeps the minus on losses", () => {
    expect(signedUsd(32753.47)).toBe("+$32,753.47");
    expect(signedUsd(-300)).toBe("-$300.00");
    expect(signedUsd(0)).toBe("$0.00");
  });
});

describe("refundDue", () => {
  it("refunds only what the buyer has paid above the reduced bill", () => {
    expect(refundDue(1200, 1500, 500)).toBe(200);      // part-paid memo
    expect(refundDue(600, 600, 600)).toBe(600);        // fully paid, only piece returned
    expect(refundDue(0, 800, 800)).toBe(0);            // nothing paid yet
    expect(refundDue(300, 1500, 500)).toBe(0);         // paid less than the new bill
  });
});

describe("memoAfterSale", () => {
  it("adds a new piece to the memo bill", () => {
    expect(memoAfterSale(3000, 1000, 0, 500)).toEqual({ bill: 3500, balance: 2500 });
  });
  it("does not count a piece twice when its price is being changed", () => {
    expect(memoAfterSale(3500, 1000, 500, 700)).toEqual({ bill: 3700, balance: 2700 });
  });
  it("handles cents without drifting", () => {
    expect(memoAfterSale(0.1, 0, 0, 0.2)).toEqual({ bill: 0.3, balance: 0.3 });
  });
});

describe("mergeMonths / mergeBuyers (P-Vinere and ADORNET on the Profit tab)", () => {
  const months = [
    { month: "2026-09-01", pieces_sold: 2, sales: 1500, costed_sales: 1500, order_profit: 400, trade_profit: 200, expenses: 100, net_profit: 500, no_cost_pieces: 0, no_cost_sales: 0 },
    { month: null, pieces_sold: 1, sales: 50, costed_sales: 0, order_profit: 0, trade_profit: 0, expenses: 0, net_profit: 0, no_cost_pieces: 1, no_cost_sales: 50 },
  ];
  const companyMonths = [
    { company: "pvinere", month: "2026-09-01", pieces_sold: 1, sales: "500", costed_sales: "500", profit: "300", no_cost_pieces: 0, no_cost_sales: 0 },
    { company: "adornet", month: "2026-10-01", pieces_sold: 2, sales: 1000, costed_sales: 900, profit: 200, no_cost_pieces: 1, no_cost_sales: 100 },
  ];
  const companyBuyers = [
    { company: "pvinere", buyer_id: "b1", buyer: "ALPHA", pieces_sold: 1, sales: "500", costed_sales: "500", profit: "300", no_cost_pieces: 0 },
    { company: "adornet", buyer_id: "b2", buyer: "BETA", pieces_sold: 2, sales: 1000, costed_sales: 900, profit: 200, no_cost_pieces: 1 },
  ];
  it("adds each company's profit to the month it was sold in, newest first, no-date last", () => {
    const m = mergeMonths(months, companyMonths);
    expect(m.map((x) => x.month)).toEqual(["2026-10-01", "2026-09-01", null]);
    expect(m[1]).toMatchObject({ pieces_sold: 3, sales: 2000, costed_sales: 2000, order_profit: 400, pv_profit: 300, ad_profit: 0, net_profit: 800 });
    expect(m[0]).toMatchObject({ pieces_sold: 2, sales: 1000, costed_sales: 900, ad_profit: 200, net_profit: 200, no_cost_pieces: 1, no_cost_sales: 100, expenses: 0 });
  });
  it("adds both companies to the same month, and sales with no date to the no-date row", () => {
    const m = mergeMonths(months, [...companyMonths, { ...companyMonths[1], month: "2026-09-01" }, { ...companyMonths[0], month: null }]);
    expect(m[1]).toMatchObject({ pieces_sold: 5, pv_profit: 300, ad_profit: 200, net_profit: 1000 });
    expect(m[2]).toMatchObject({ month: null, pieces_sold: 2, sales: 550, pv_profit: 300 });
  });
  it("adds totals to existing buyers and creates buyers who only bought from the other companies", () => {
    const b = mergeBuyers([{ buyer_id: "b1", buyer: "ALPHA", pieces_sold: 2, sales: 1500, costed_sales: 1500, order_profit: 400, trade_profit: 200, profit: 600, no_cost_pieces: 0 }], companyBuyers);
    expect(b.map((x) => x.buyer)).toEqual(["ALPHA", "BETA"]);
    expect(b[0]).toMatchObject({ pieces_sold: 3, sales: 2000, pv_profit: 300, profit: 900 });
    expect(b[1]).toMatchObject({ pieces_sold: 2, sales: 1000, costed_sales: 900, ad_profit: 200, profit: 200, no_cost_pieces: 1 });
  });
});
