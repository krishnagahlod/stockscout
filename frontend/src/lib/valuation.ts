// A company's P/E against its own past: monthly price over the latest published yearly EPS.
import type { Point } from "./risk";

export type AnnualEps = { period_end: string; eps: number | null };

/**
 * EPS from filings is as reported at the time. After a split or bonus issue the share count multiplies, so earlier
 * EPS must be divided by every later split ratio to compare with today's (split-adjusted) prices. A split before the
 * filing date is already in the filed EPS (companies restate it), so only splits after filing count; without a
 * filing date, 45 days after the period end stands in (the usual deadline).
 */
export function adjustForSplits<T extends { period_end: string; eps: number | null; filed_on?: string | null }>(rows: T[], splits: { event_date: string; amount: number | null }[]): T[] {
  return rows.map((r) => {
    const filed = r.filed_on ?? addDays(r.period_end, 45);
    const factor = splits.filter((sp) => sp.event_date > filed && sp.amount && sp.amount > 0).reduce((m, sp) => m * Number(sp.amount), 1);
    return factor === 1 || r.eps == null ? r : { ...r, eps: Math.round((Number(r.eps) / factor) * 100) / 100 };
  });
}

const addDays = (iso: string, days: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + days * 86400000).toISOString().slice(0, 10);
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

/** P/E range over the price history (one point per month), using EPS once ~60 days after the year ends. */
export function peBand(prices: Point[], annual: AnnualEps[]) {
  const eps = annual.filter((a) => a.eps != null && a.eps > 0).map((a) => ({ known: addDays(a.period_end, 60), eps: a.eps as number })).sort((a, b) => a.known.localeCompare(b.known));
  if (!eps.length) return null;
  const monthEnds = prices.filter((p, i) => i === prices.length - 1 || prices[i + 1].date.slice(0, 7) !== p.date.slice(0, 7));
  const series: { date: string; pe: number }[] = [];
  for (const p of monthEnds) {
    const e = eps.filter((x) => x.known <= p.date).pop();
    if (e) series.push({ date: p.date, pe: p.close / e.eps });
  }
  if (series.length < 12) return null; // under a year of comparable months is too little to call a range
  const pes = series.map((x) => x.pe);
  return { low: Math.min(...pes), mid: median(pes), high: Math.max(...pes), months: pes.length, series };
}

/**
 * EPS with one-off items taken out, the way stock_snapshot does for P/E (after tax: one-off × profit ÷ profit before
 * tax). ITC's FY25 EPS of ₹27.79 included the ITC Hotels demerger gain; without it about ₹15.8.
 */
export function epsBeforeOneOffs(f: { eps: number | null; net_income: number | null; exceptional: number | null; pbt: number | null }): number | null {
  if (f.eps == null || f.net_income == null || !f.exceptional || Number(f.net_income) <= 0) return f.eps == null ? null : Number(f.eps);
  const ni = Number(f.net_income);
  const taxShare = f.pbt && Number(f.pbt) !== 0 ? Math.min(Math.max(ni / Number(f.pbt), 0), 1) : 1;
  return (Number(f.eps) * (ni - Number(f.exceptional) * taxShare)) / ni;
}
