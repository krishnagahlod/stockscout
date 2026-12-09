import { dayChange, type StockSnapshot } from "./metrics";

export type HoldingRow = { id: number; stock_id: number; quantity: number; avg_buy_price: number };

export type Position = {
  stock: StockSnapshot;
  lotIds: number[];
  quantity: number;
  invested: number;
  value: number;
  pnl: number;
  pnlPct: number;
  dayPnl: number;
  weight: number;
};

export type Check = { tone: "good" | "warn"; title: string; detail: string };

export function summarize(holdings: HoldingRow[], snaps: Map<number, StockSnapshot>) {
  const byStock = new Map<number, Position>();
  for (const h of holdings) {
    const stock = snaps.get(h.stock_id);
    if (!stock || !stock.price) continue;
    const p = byStock.get(h.stock_id) ?? { stock, lotIds: [], quantity: 0, invested: 0, value: 0, pnl: 0, pnlPct: 0, dayPnl: 0, weight: 0 };
    p.lotIds.push(h.id);
    p.quantity += Number(h.quantity);
    p.invested += Number(h.quantity) * Number(h.avg_buy_price);
    byStock.set(h.stock_id, p);
  }
  const positions = Array.from(byStock.values());
  for (const p of positions) {
    p.value = p.quantity * (p.stock.price as number);
    p.pnl = p.value - p.invested;
    p.pnlPct = p.invested ? p.pnl / p.invested : 0;
    const dc = dayChange(p.stock);
    p.dayPnl = dc == null ? 0 : p.value - p.value / (1 + dc);
  }
  const value = positions.reduce((a, p) => a + p.value, 0);
  const invested = positions.reduce((a, p) => a + p.invested, 0);
  const dayPnl = positions.reduce((a, p) => a + p.dayPnl, 0);
  positions.forEach((p) => (p.weight = value ? p.value / value : 0));
  positions.sort((a, b) => b.value - a.value);

  const sectorMap = new Map<string, number>();
  positions.forEach((p) => sectorMap.set(p.stock.sector, (sectorMap.get(p.stock.sector) ?? 0) + p.value));
  const sectors = Array.from(sectorMap, ([name, v]) => ({ name, value: v, weight: value ? v / value : 0 })).sort((a, b) => b.value - a.value);

  return {
    positions,
    sectors,
    value,
    invested,
    pnl: value - invested,
    pnlPct: invested ? (value - invested) / invested : 0,
    dayPnl,
    dayPct: value - dayPnl ? dayPnl / (value - dayPnl) : 0,
    unpriced: holdings.filter((h) => !snaps.get(h.stock_id)?.price).length,
    checks: healthChecks(positions, sectors),
  };
}

/** Simple, explainable checks a first-time investor can act on. */
export function healthChecks(positions: Position[], sectors: { name: string; weight: number }[]): Check[] {
  if (!positions.length) return [];
  const checks: Check[] = [];
  // an ETF already holds many companies, so concentration checks look at single companies only
  const isFund = (p: Position) => p.stock.sector === "ETF" || p.stock.sector === "Index";
  const fundWeight = positions.filter(isFund).reduce((a, p) => a + p.weight, 0);
  const top = positions.find((p) => !isFund(p));
  if (top && top.weight > 0.25) {
    checks.push({ tone: "warn", title: `${Math.round(top.weight * 100)}% is in one company`, detail: `${top.stock.name} is a big part of your money. If it has a bad year, your whole portfolio feels it. Many people keep any one company under 20–25%.` });
  }
  const topSector = sectors.find((s) => s.name !== "ETF" && s.name !== "Index");
  if (topSector && topSector.weight > 0.4) {
    checks.push({ tone: "warn", title: `${Math.round(topSector.weight * 100)}% is in ${topSector.name}`, detail: "Companies in the same industry often rise and fall together. Spreading across industries smooths the ride." });
  }
  if (fundWeight > 0) {
    checks.push({ tone: "good", title: `${Math.round(fundWeight * 100)}% is in ETFs`, detail: "Each one already spreads your money across many companies, so one company's bad year matters less." });
  } else if (positions.length < 5) {
    checks.push({ tone: "warn", title: `Only ${positions.length} ${positions.length === 1 ? "company" : "companies"}`, detail: "With few companies, one surprise matters a lot. 8–15 companies across different industries is a common starting point, or an index fund." });
  }
  const bigLosers = positions.filter((p) => p.pnlPct < -0.3);
  if (bigLosers.length) {
    checks.push({ tone: "warn", title: `${bigLosers.length} holding${bigLosers.length > 1 ? "s are" : " is"} down more than 30%`, detail: `${bigLosers.slice(0, 3).map((p) => p.stock.name).join(", ")}. Worth checking whether the reason you bought still holds, rather than deciding on the price alone.` });
  }
  const heavyDebt = positions.filter((p) => p.stock.sector !== "Financial Services" && (p.stock.debt_to_equity ?? 0) > 1.5);
  if (heavyDebt.length) {
    checks.push({ tone: "warn", title: `${heavyDebt.length} ${heavyDebt.length > 1 ? "companies borrow" : "company borrows"} heavily`, detail: `${heavyDebt.slice(0, 3).map((p) => p.stock.name).join(", ")} owe more than 1.5× their own money. That can hurt when interest rates rise or business slows.` });
  }
  if (!checks.some((c) => c.tone === "warn") && !fundWeight) {
    checks.push({ tone: "good", title: "Nicely spread out", detail: "No single company or industry dominates, and nothing is badly down. Keep adding regularly and review every few months." });
  }
  return checks;
}

export type Flow = { date: string; amount: number }; // money in is negative, money out (or today's value) positive

/** Yearly rate that makes the flows net to zero (XIRR). Bisection: slow but can't diverge. */
export function xirr(flows: Flow[]): number | null {
  if (!flows.some((f) => f.amount < 0) || !flows.some((f) => f.amount > 0)) return null;
  const t0 = Math.min(...flows.map((f) => Date.parse(f.date)));
  const npv = (r: number) => flows.reduce((a, f) => a + f.amount / Math.pow(1 + r, (Date.parse(f.date) - t0) / (365 * 864e5)), 0);
  let lo = -0.99, hi = 10;
  if (npv(lo) * npv(hi) > 0) return null;
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2;
    if (npv(lo) * npv(mid) <= 0) hi = mid; else lo = mid;
  }
  return (lo + hi) / 2;
}

/** The same purchases, each put into an index on its purchase day instead. Lots with no date or before the history are skipped. */
export function sameMoneyIn(lots: { boughtOn: string | null; invested: number; now: number }[], index: { date: string; close: number }[]) {
  if (!index.length) return null;
  const closeOn = (d: string) => {
    let lo = 0, hi = index.length - 1, hit = -1;
    while (lo <= hi) { const m = (lo + hi) >> 1; if (index[m].date <= d) { hit = m; lo = m + 1; } else hi = m - 1; }
    return hit < 0 ? null : Number(index[hit].close);
  };
  const last = Number(index[index.length - 1].close);
  let invested = 0, value = 0, mine = 0, skipped = 0;
  for (const l of lots) {
    const c = l.boughtOn ? closeOn(l.boughtOn) : null;
    if (!c) { skipped++; continue; }
    invested += l.invested;
    mine += l.now;
    value += (l.invested / c) * last;
  }
  return invested ? { invested, value, mine, skipped } : null;
}

export type Quarter = { period_end: string; filed_on: string | null; revenue: number | null; net_income: number | null; excise?: number | null };

/** Sales after excise duty, a tax the company collects for the government (ITC's tripled in 2026). */
export const netSales = (f: { revenue: number | null; excise?: number | null }) => (f.revenue == null ? null : Number(f.revenue) - Number(f.excise ?? 0));

/** Results a company reported after `since`: the latest one against the same quarter a year before. */
export function resultsSince(quarters: Quarter[], since: string) {
  const after = quarters.filter((q) => (q.filed_on ?? q.period_end) > since).sort((a, b) => b.period_end.localeCompare(a.period_end));
  if (!after.length) return null;
  const q = after[0];
  const yearBefore = `${Number(q.period_end.slice(0, 4)) - 1}${q.period_end.slice(4, 7)}`;
  const prior = quarters.find((p) => p.period_end.slice(0, 7) === yearBefore);
  const growth = (now: number | null, then: number | null) => (now != null && then != null && Number(then) > 0 ? Number(now) / Number(then) - 1 : null);
  return { count: after.length, period_end: q.period_end, sales: growth(netSales(q), prior ? netSales(prior) : null), profit: growth(q.net_income, prior?.net_income ?? null), loss: q.net_income != null && Number(q.net_income) < 0 };
}
