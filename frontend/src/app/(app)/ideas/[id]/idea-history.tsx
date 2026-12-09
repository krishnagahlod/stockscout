import { getPriceHistory } from "@/lib/market";
import { getIndexHistory } from "@/lib/index-history";
import { basket, monthsBetween, rolling, worstFall } from "@/lib/risk";
import { niceDate, pct } from "@/lib/format";

/**
 * Risk only, on purpose: SEBI-style wording rules mean no return claims about our lists, and today's matches looked at
 * backwards flatter any idea (survivorship), so gains would mislead. Falls and losing years are still honest warnings.
 */
export async function IdeaHistory({ stocks }: { stocks: { id: number; name: string }[] }) {
  const [histories, nifty] = await Promise.all([
    Promise.all(stocks.map((st) => getPriceHistory(st.id, 5))),
    getIndexHistory("nifty 50", 11),
  ]);
  // one short history (usually a recent listing) would cut the look-back short for all, so under 3 years of prices is left out
  const latest = nifty[nifty.length - 1]?.date ?? "";
  const cutoff = `${Number(latest.slice(0, 4)) - 3}${latest.slice(4)}`; // from the data date, not the clock
  const kept = stocks.flatMap((st, k) => (histories[k].length && histories[k][0].date <= cutoff ? [k] : []));
  const recent = stocks.filter((_, k) => !kept.includes(k)).map((st) => st.name);
  const group = kept.length >= 2 ? basket(kept.map((k) => histories[k].map(({ date, close }) => ({ date, close: Number(close) })))) : null;
  if (!group || monthsBetween(group[0].date, group[group.length - 1].date) < 24) {
    return <p className="text-sm text-slate-600">Too many of these companies have under three years of prices with us (mostly recent listings), so there&apos;s too little to look back on.</p>;
  }
  const start = group[0].date;
  const index = nifty.filter((d) => d.date >= start).map((d) => ({ date: d.date, close: Number(d.close) }));
  const rows = [
    { label: "Worst fall from a high", group: worstFall(group)?.fall, index: worstFall(index)?.fall },
    { label: "Worst 12 months", group: rolling(group, 1)?.worst, index: rolling(index, 1)?.worst },
  ];
  const lost = rolling(group, 1)?.lossShare, lostIndex = rolling(index, 1)?.lossShare;
  const fall = worstFall(group);

  return (
    <div className="space-y-4 text-sm text-slate-700">
      <p>Equal amounts in {kept.length} of today&apos;s matches from {niceDate(start)}, held, against the Nifty 50 over the same days.{recent.length > 0 && <> Left out, as we have under three years of their prices (mostly recent listings): {recent.join(", ").replace(/\.$/, "")}.</>}</p>
      <table className="w-full max-w-lg">
        <thead><tr className="border-b border-slate-100 text-slate-500"><th scope="col" className="py-2 text-left font-medium"></th><th scope="col" className="py-2 text-right font-medium">These companies</th><th scope="col" className="py-2 text-right font-medium">Nifty 50</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label} className="border-b border-slate-50">
              <th scope="row" className="py-2 text-left font-normal">{r.label}</th>
              <td className="py-2 text-right font-semibold tabular-nums text-rose-600">{pct(r.group, 0)}</td>
              <td className="py-2 text-right tabular-nums text-slate-600">{pct(r.index, 0)}</td>
            </tr>
          ))}
          <tr>
            <th scope="row" className="py-2 text-left font-normal">Held any 12 months, lost money</th>
            <td className="py-2 text-right font-semibold tabular-nums">{lost == null ? "—" : `${Math.round(lost * 100)}% of the time`}</td>
            <td className="py-2 text-right tabular-nums text-slate-600">{lostIndex == null ? "—" : `${Math.round(lostIndex * 100)}%`}</td>
          </tr>
        </tbody>
      </table>
      {fall && <p>The worst fall ran from {niceDate(fall.peakDate)} to {niceDate(fall.troughDate)}. {fall.recoveredDate ? `The group was back at its high ${monthsBetween(fall.troughDate, fall.recoveredDate)} months after the low.` : "It hasn't yet climbed back to that high."}</p>}
      <div className="rounded-2xl bg-amber-50 px-4 py-3 text-amber-900">
        <p className="font-semibold">Read this with care</p>
        <ul className="mt-1 space-y-1">
          <li>• These are <strong>today&apos;s</strong> matches looked at backwards. Back then the rules would have picked other companies, and ones that did badly may have dropped out since. That makes any idea look better than it was.</li>
          <li>• We show how bumpy the ride was, not what it gained: past gains of a list chosen today say nothing about the future.</li>
          <li>• Prices only: no dividends, fees or tax.</li>
        </ul>
      </div>
    </div>
  );
}
