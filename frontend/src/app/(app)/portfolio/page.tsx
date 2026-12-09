import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertTriangle, Briefcase, CheckCircle2, Sparkles } from "lucide-react";
import { createClient } from "@/utils/supabase/server";
import { getSnapshots, dataAsOf } from "@/lib/market";
import { resultsSince, sameMoneyIn, summarize, xirr, type HoldingRow, type Quarter } from "@/lib/portfolio";
import { getIndexHistory } from "@/lib/index-history";
import { upcoming, type StockEvent } from "@/lib/events";
import { TAX, taxIfSoldToday } from "@/lib/tax";
import { niceDate, pct, rupees } from "@/lib/format";
import { Change, Empty, PageTitle, Panel, Sources } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { AddHoldingForm } from "./add-holding-form";
import { ImportCSVModal } from "./import-csv-modal";
import { SectorAllocationChart } from "./sector-allocation-chart";
import { HoldingsTable } from "./holdings-table";

export const metadata = { title: "Portfolio | StockScout" };

export default async function PortfolioPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: holdings, error } = await supabase
    .from("holdings")
    .select("id, stock_id, quantity, avg_buy_price, acquired_date")
    .eq("user_id", user.id);
  if (error) throw new Error(`Could not load holdings: ${error.message}`);

  const rows = (holdings ?? []) as HoldingRow[];
  const snaps = await getSnapshots(supabase, Array.from(new Set(rows.map((h) => h.stock_id))));
  const s = summarize(rows, snaps);
  const asOf = dataAsOf(Array.from(snaps.values()));
  const today = new Date().toISOString().slice(0, 10);
  const { data: eventRows } = snaps.size
    ? await supabase.from("stock_events").select("stock_id, kind, event_date, amount, source").in("stock_id", Array.from(snaps.keys())).gte("event_date", today)
    : { data: [] };
  const soon = upcoming((eventRows ?? []) as StockEvent[], today, 60).filter((e) => e.kind !== "split");

  // Layer 3: yearly return, the same money in the Nifty 50, the past year's worst case, and results since buying
  const lots = rows as (HoldingRow & { acquired_date: string | null })[];
  const companies = s.positions.filter((p) => p.stock.sector !== "ETF").map((p) => p.stock.stock_id);
  const [nifty, { data: finRows }] = await Promise.all([
    getIndexHistory("nifty 50", 11),
    companies.length
      ? supabase.from("stock_financials").select("stock_id, period_end, filed_on, revenue, net_income, excise, source").eq("freq", "quarterly").in("stock_id", companies).gte("period_end", `${Number(today.slice(0, 4)) - 3}-01-01`)
      : Promise.resolve({ data: [] }),
  ]);
  const pricedLots = lots.filter((h) => snaps.get(h.stock_id)?.price);
  const firstBuy = pricedLots.map((h) => h.acquired_date).filter((d): d is string => !!d).sort()[0];
  const heldYears = firstBuy ? (Date.parse(today) - Date.parse(firstBuy)) / (365 * 864e5) : 0;
  const yearly = heldYears >= 1 && pricedLots.every((h) => h.acquired_date)
    ? xirr([...pricedLots.map((h) => ({ date: h.acquired_date!, amount: -h.quantity * Number(h.avg_buy_price) })), { date: today, amount: s.value }])
    : null;
  const vsNifty = sameMoneyIn(pricedLots.map((h) => ({ boughtOn: h.acquired_date, invested: h.quantity * Number(h.avg_buy_price), now: h.quantity * snaps.get(h.stock_id)!.price! })), nifty);
  const withFall = s.positions.filter((p) => p.stock.max_drawdown_1y != null);
  const worst = withFall.length ? { before: withFall.reduce((a, p) => a + p.value, 0), after: withFall.reduce((a, p) => a + p.value * (1 + Number(p.stock.max_drawdown_1y)), 0), missing: s.positions.length - withFall.length } : null;
  const fins = (finRows ?? []) as (Quarter & { stock_id: number; source: string })[];
  const checkIns = s.positions.flatMap((p) => {
    const mine = fins.filter((f) => f.stock_id === p.stock.stock_id);
    const own = mine.some((f) => f.source === "nse") ? mine.filter((f) => f.source === "nse") : mine;
    const since = lots.filter((h) => h.stock_id === p.stock.stock_id).map((h) => h.acquired_date).filter((d): d is string => !!d).sort()[0];
    const r = since ? resultsSince(own, since) : null;
    return r ? [{ p, since: since!, r }] : [];
  });
  const tax = taxIfSoldToday(
    (rows as (HoldingRow & { acquired_date: string | null })[]).flatMap((h) => {
      const st = snaps.get(h.stock_id);
      return st?.price ? [{ name: st.name, quantity: h.quantity, buyPrice: Number(h.avg_buy_price), boughtOn: h.acquired_date, price: st.price }] : [];
    }),
    today,
  );

  const actions = (
    <div className="flex gap-2">
      <ImportCSVModal />
      <AddHoldingForm />
    </div>
  );

  if (!s.positions.length) {
    return (
      <div className="max-w-6xl mx-auto">
        <PageTitle title="Portfolio" subtitle="Everything you own in one place, explained simply." action={actions} />
        <Empty title="Nothing here yet" icon={Briefcase}>
          <p>Add the shares you already own, or import the holdings file from your broker. We&apos;ll show what it&apos;s worth, how it compares with the Nifty 50, and what the companies report.</p>
          <p className="mt-2">Not invested yet? <Link href="/practice" className="text-indigo-600 underline">Try it with practice money</Link> or <Link href="/start" className="text-indigo-600 underline">start here</Link>.</p>
        </Empty>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <PageTitle title="Portfolio" subtitle={<>Prices as of {niceDate(asOf)}. You place trades in your broker app; record them here to track them.</>} action={actions} />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <Panel className="col-span-2 sm:col-span-1">
          <p className="text-sm text-slate-500">Worth today</p>
          <p className="mt-1 font-display text-3xl font-bold tabular-nums">{rupees(s.value)}</p>
          <p className="mt-1 text-sm">{s.dayPnl >= 0 ? "+" : "−"}{rupees(Math.abs(s.dayPnl))} <Change value={s.dayPct} className="text-sm" suffix="on the last day" /></p>
        </Panel>
        <Panel>
          <p className="text-sm text-slate-500">You put in</p>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums sm:text-3xl">{rupees(s.invested)}</p>
          <p className="mt-1 text-sm text-slate-500">{s.positions.length} companies</p>
        </Panel>
        <Panel>
          <p className="text-sm text-slate-500">Total gain / loss</p>
          <p className={`mt-1 font-display text-2xl font-bold tabular-nums sm:text-3xl ${s.pnl >= 0 ? "text-emerald-600" : "text-rose-600"}`}>{s.pnl >= 0 ? "+" : "−"}{rupees(Math.abs(s.pnl))}</p>
          <p className="mt-1 text-sm text-slate-500">{pct(s.pnlPct, 1, true)} since you bought</p>
        </Panel>
      </div>

      <Panel>
        <h2 className="font-display text-lg font-bold text-slate-900">How it&apos;s going</h2>
        <div className="mt-4 grid gap-5 md:grid-cols-3 md:divide-x md:divide-slate-100">
          <div>
            <p className="text-sm font-semibold text-slate-500">A year, on average</p>
            {yearly != null ? (
              <>
                <p className={`mt-1 font-display text-2xl font-bold tabular-nums ${yearly >= 0 ? "text-emerald-600" : "text-rose-600"}`}>{pct(yearly, 1, true)}</p>
                <p className="mt-1 text-sm text-slate-600">Your yearly return since {niceDate(firstBuy)}, counting when each purchase was made (XIRR).</p>
              </>
            ) : (
              <p className="mt-1 text-sm text-slate-600">{heldYears < 1 ? `Too soon to say: your first purchase was ${firstBuy ? niceDate(firstBuy) : "recent"}. Yearly figures over less than a year swing wildly, so we wait a year.` : "Some holdings have no purchase date, so a yearly figure would be wrong."}</p>
            )}
          </div>
          <div className="md:pl-5">
            <p className="text-sm font-semibold text-slate-500">The same money in the Nifty 50</p>
            {vsNifty ? (
              <>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-900">{rupees(vsNifty.value)}</p>
                <p className="mt-1 text-sm text-slate-600">
                  What your {rupees(vsNifty.invested)} would be worth had each purchase gone into the Nifty 50 on the same day. Yours are worth {rupees(vsNifty.mine)}{vsNifty.skipped ? ` (leaving out ${vsNifty.skipped} purchase${vsNifty.skipped > 1 ? "s" : ""} with no date)` : ""}.
                </p>
              </>
            ) : <p className="mt-1 text-sm text-slate-600">Add the date you bought to compare with the Nifty 50.</p>}
          </div>
          <div className="md:pl-5">
            <p className="text-sm font-semibold text-slate-500">Worst case, from the past year</p>
            {worst ? (
              <>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums text-rose-600">{rupees(worst.after)}</p>
                <p className="mt-1 text-sm text-slate-600">
                  If every holding fell as far as its worst fall of the past year, all at once, {rupees(worst.before)} would become this. It rarely happens all at once, but it shows the size of a bad stretch.{worst.missing ? ` ${worst.missing} holding${worst.missing > 1 ? "s" : ""} left out (not enough history).` : ""}
                </p>
              </>
            ) : <p className="mt-1 text-sm text-slate-600">Not enough price history yet.</p>}
          </div>
        </div>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel className="lg:col-span-2">
          <h2 className="font-display text-lg font-bold text-slate-900 mb-3">Health check</h2>
          <div className="space-y-3">
            {s.checks.map((c) => (
              <div key={c.title} className="flex gap-3">
                {c.tone === "good" ? <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" /> : <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />}
                <div>
                  <p className="font-semibold text-slate-900">{c.title}</p>
                  <p className="text-sm text-slate-600">{c.detail}</p>
                </div>
              </div>
            ))}
          </div>
          <Link href="/ideas"><Button variant="secondary" className="mt-5 rounded-xl"><Sparkles className="h-4 w-4 mr-2" />Find companies to balance this out</Button></Link>
        </Panel>
        <Panel>
          <h2 className="font-display text-lg font-bold text-slate-900 mb-1">Spread by industry</h2>
          <SectorAllocationChart data={s.sectors.map(({ name, value }) => ({ name, value }))} currentValue={s.value} />
        </Panel>
      </div>

      <Panel>
        <h2 className="font-display text-lg font-bold text-slate-900 mb-3">What you own</h2>
        <HoldingsTable positions={s.positions} />
        {s.unpriced > 0 && <p className="mt-3 text-xs text-slate-500">{s.unpriced} holding(s) aren&apos;t shown because we have no price for them.</p>}
      </Panel>

      {checkIns.length > 0 && (
        <Panel>
          <h2 className="font-display text-lg font-bold text-slate-900">Since you bought: what the companies reported</h2>
          <p className="text-sm text-slate-500">Results filed after your first purchase, against the same quarter a year before. When a price falls, this is worth reading before deciding anything.</p>
          <ul className="mt-3 divide-y divide-slate-100 text-sm">
            {checkIns.map(({ p, since, r }) => (
              <li key={p.stock.stock_id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                <Link href={`/stocks/${encodeURIComponent(p.stock.ticker)}`} className="font-medium text-slate-900 hover:text-indigo-600">{p.stock.name}</Link>
                <span className="text-slate-600 sm:text-right">
                  Quarter to {niceDate(r.period_end)}: sales <Change value={r.sales} />, {r.loss ? <span className="font-semibold text-rose-600">a loss</span> : <>profit <Change value={r.profit} /></>}
                  <span className="block text-xs text-slate-500">{r.count} result{r.count > 1 ? "s" : ""} since you bought on {niceDate(since)} · price <Change value={p.pnlPct} className="text-xs" /></span>
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {tax.rows.length > 0 && (
        <details className="glass-card rounded-3xl p-5 md:p-6 group">
          <summary className="cursor-pointer list-none font-display font-bold text-slate-900">If you sold everything today: tax <span className="text-sm font-normal text-slate-500 group-open:hidden">(an estimate, tap to see)</span></summary>
          <div className="mt-4 space-y-3 text-sm text-slate-700">
            <p className="text-base">Estimated tax: <strong className="font-semibold">{rupees(tax.tax)}</strong></p>
            <ul className="space-y-1">
              <li>Short-term gain (held 12 months or less): {rupees(tax.shortGain)}, taxed at {TAX.stcg * 100}%.</li>
              <li>Long-term gain (held more than 12 months): {rupees(tax.longGain)}. The first {rupees(TAX.exemption)} a year is tax-free{tax.exemptionUsed > 0 ? ` (${rupees(tax.exemptionUsed)} used here)` : ""}; the rest is taxed at {TAX.ltcg * 100}%.</li>
              <li>A {TAX.cess * 100}% cess is added on top. Short-term losses can reduce long-term gains.</li>
            </ul>
            {tax.unknownDates > 0 && <p className="text-amber-800">{tax.unknownDates} holding{tax.unknownDates > 1 ? "s have" : " has"} no purchase date, so we treated {tax.unknownDates > 1 ? "them" : "it"} as short-term.</p>}
            <p className="text-xs text-slate-500">Purchase dates are the ones you entered (for older or imported holdings, the day they were added). Rates from the July 2024 budget, for listed shares and equity ETFs; surcharge, older grandfathering rules and gains you already took this year aren&apos;t included. Check the current rules or a tax professional before filing.</p>
          </div>
        </details>
      )}

      {soon.length > 0 && (
        <Panel>
          <h2 className="font-display text-lg font-bold text-slate-900">Coming up for what you own</h2>
          <p className="text-sm text-slate-500">The next 60 days. Results dates marked “estimate” haven&apos;t been announced by the company yet and can move.</p>
          <ul className="mt-3 divide-y divide-slate-100 text-sm">
            {soon.map((e) => (
              <li key={`${e.stock_id}-${e.kind}-${e.event_date}`} className="flex justify-between gap-3 py-2">
                <span><span className="font-medium text-slate-900">{snaps.get(e.stock_id)?.name}</span> {e.kind === "results" ? "reports results" : `goes ex-dividend (₹${Number(e.amount).toFixed(2)} a share)`}</span>
                <span className="shrink-0 text-slate-500">{niceDate(e.event_date)}{e.kind === "results" && e.source !== "nse" && " (estimate)"}</span>
              </li>
            ))}
          </ul>
        </Panel>
      )}
      <Sources ids={["nse", "yahooCompany", "own"]} />
    </div>
  );
}
