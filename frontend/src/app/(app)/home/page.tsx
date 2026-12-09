import Link from "next/link";
import { ArrowRight, Compass, ShieldCheck, Sparkles, Star } from "lucide-react";
import { createClient } from "@/utils/supabase/server";

import { getUniverse, getSnapshots, dataAsOf } from "@/lib/market";
import { getIndexHistory } from "@/lib/index-history";
import { dayChange } from "@/lib/metrics";
import { summarize, type HoldingRow } from "@/lib/portfolio";
import { upcoming, type StockEvent } from "@/lib/events";
import { STARTER_IDEAS } from "@/lib/starter-ideas";
import { niceDate, pct, rupees, shortTicker } from "@/lib/format";
import { Change, Panel, Sparkline } from "@/components/kit";
import { Button } from "@/components/ui/button";

const door = "flex flex-col rounded-3xl border border-slate-200/70 bg-white/80 p-4 sm:p-5 shadow-sm";
const STRIP = [
  { id: "nifty 50", label: "Nifty 50" },
  { id: "nifty midcap 150", label: "Midcap 150" },
  { id: "nifty smallcap 250", label: "Smallcap 250" },
] as const;

export default async function HomePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const today = new Date().toISOString().slice(0, 10);
  const [universe, indexHistories, { data: profile }, { data: holdings }, { data: ideas }, { data: watchRows }] = await Promise.all([
    getUniverse(),
    Promise.all(STRIP.map((i) => getIndexHistory(i.id, 11))),
    supabase.from("user_profiles").select("display_name").eq("user_id", user!.id).maybeSingle(),
    supabase.from("holdings").select("id, stock_id, quantity, avg_buy_price").eq("user_id", user!.id),
    supabase.from("strategies").select("id, name, description, rules_json").order("created_at", { ascending: false }).limit(10),
    supabase.from("watchlist").select("stock_id, added_at, added_price").order("added_at", { ascending: false }),
  ]);

  // holdings and watchlist can include ETFs, which aren't in the Nifty 500 universe
  const snaps = await getSnapshots(supabase, Array.from(new Set([...(holdings ?? []), ...(watchRows ?? [])].map((r) => r.stock_id))));
  const p = summarize((holdings ?? []) as HoldingRow[], snaps);
  const watching = (watchRows ?? []).flatMap((w) => {
    const s = snaps.get(w.stock_id);
    return s?.price ? [{ s, since: w.added_price ? s.price / Number(w.added_price) - 1 : null, addedAt: w.added_at as string }] : [];
  });
  const strip = STRIP.map((i, n) => {
    const h = indexHistories[n];
    const last = h[h.length - 1], prev = h[h.length - 2];
    return { ...i, last, day: last && prev ? last.close / prev.close - 1 : null, spark: h.slice(-65).map((d) => Number(d.close)) };
  });
  const owned = Array.from(new Set(p.positions.map((x) => x.stock.stock_id)));
  const { data: eventRows } = owned.length
    ? await supabase.from("stock_events").select("stock_id, kind, event_date, amount, source").in("stock_id", owned).gte("event_date", today)
    : { data: [] };
  const soon = upcoming((eventRows ?? []) as StockEvent[], today, 30).filter((e) => e.kind !== "split").slice(0, 5);
  const savedIdeas = (ideas ?? []).filter((i) => i.rules_json?.version === 2).slice(0, 3);
  const name = profile?.display_name?.split(" ")[0];
  const firstWarning = p.checks.find((c) => c.tone === "warn");
  const niftyDay = strip[0].day;
  const asOf = strip[0].last?.date ?? dataAsOf(universe);
  const hasForYou = p.positions.length > 0 || savedIdeas.length > 0 || watching.length > 0;

  const doors = (
      <div className="grid gap-4 sm:grid-cols-3">
        <Link href="/start" className={`${door} group hover:border-indigo-300`}>
          <Compass className="h-6 w-6 text-indigo-600" aria-hidden />
          <h2 className="mt-3 font-display text-lg font-bold text-slate-900">New to this?</h2>
          <p className="mt-1 flex-1 text-sm text-slate-600">Three quick questions, then a plain path for where to begin.</p>
          <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 group-hover:underline">Start here <ArrowRight className="h-4 w-4" aria-hidden /></span>
        </Link>
        <Link href="/check" className={`${door} group hover:border-indigo-300`}>
          <ShieldCheck className="h-6 w-6 text-indigo-600" aria-hidden />
          <h2 className="mt-3 font-display text-lg font-bold text-slate-900">Got a tip?</h2>
          <p className="mt-1 flex-1 text-sm text-slate-600">Paste the message. We check the company&apos;s real numbers and the warning signs.</p>
          <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 group-hover:underline">Check it <ArrowRight className="h-4 w-4" aria-hidden /></span>
        </Link>
        <div className={door}>
          <Sparkles className="h-6 w-6 text-indigo-600" aria-hidden />
          <h2 className="mt-3 font-display text-lg font-bold text-slate-900">Have an idea?</h2>
          <form action="/ideas" method="get" className="mt-1 flex flex-1 flex-col">
            <div className="flex-1">
              <label htmlFor="idea-q" className="text-sm text-slate-600">Describe it in your own words.</label>
              <input id="idea-q" name="q" required placeholder="e.g. Safe companies that pay dividends"
                className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
            </div>
            <Button type="submit" className="mt-4 w-full rounded-xl">Describe it <ArrowRight className="ml-1 h-4 w-4" /></Button>
          </form>
        </div>
      </div>
  );

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl md:text-3xl font-bold text-slate-900">{name ? `Hi ${name}` : "Welcome"}</h1>
        <p className="mt-2 font-display text-lg md:text-xl leading-snug text-slate-700">
          {niftyDay != null && <>The Nifty 50 {niftyDay >= 0 ? "rose" : "fell"} {pct(Math.abs(niftyDay))} on {niceDate(asOf)}. </>}
          {p.positions.length > 0 && <>Your holdings are worth <span className="font-bold tabular-nums text-slate-900">{rupees(p.value)}</span>.</>}
        </p>
      </div>

      <Link href="/market" aria-label="Open Market today" className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0">
        {strip.map((i) => (
          <div key={i.id} className="glass-card min-w-[11.5rem] flex-1 snap-start rounded-2xl px-4 py-3 transition-colors hover:border-indigo-200">
            <div className="flex items-start justify-between gap-2">
              <p className="whitespace-nowrap text-xs font-semibold uppercase tracking-wide text-slate-500">{i.label}</p>
              <span className="flex flex-col items-end"><Sparkline values={i.spark} className="h-6 w-16" /><span className="text-[10px] text-slate-400">3 mo</span></span>
            </div>
            <p className="mt-1 font-display text-xl font-bold tabular-nums text-slate-900">{i.last ? Number(i.last.close).toLocaleString("en-IN", { maximumFractionDigits: 0 }) : "—"}</p>
            <p className="text-xs"><Change value={i.day} suffix="last day" /></p>
          </div>
        ))}
      </Link>

      {hasForYou && (
        <Panel>
          <h2 className="font-display text-lg font-bold text-slate-900">For you</h2>
          <div className="mt-3 grid gap-6 md:grid-cols-2">
            {p.positions.length > 0 && (
              <div>
                <p className="text-sm text-slate-500">Your portfolio</p>
                <p className="mt-1 font-display text-3xl font-bold tabular-nums">{rupees(p.value)}</p>
                <p className="mt-1 text-sm text-slate-600">
                  <Change value={p.dayPct} suffix="on the last day" /> ·{" "}
                  <span className={p.pnl >= 0 ? "text-emerald-600" : "text-rose-600"}>{p.pnl >= 0 ? "▲" : "▼"} {rupees(Math.abs(p.pnl))} ({pct(Math.abs(p.pnlPct))})</span> overall
                </p>
                {firstWarning && <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">{firstWarning.title}. <Link href="/portfolio" className="underline">See why</Link></p>}
                {soon.length > 0 && (
                  <ul className="mt-3 divide-y divide-slate-100 text-sm">
                    {soon.map((e) => (
                      <li key={`${e.stock_id}-${e.kind}-${e.event_date}`} className="flex justify-between gap-3 py-2">
                        <span><span className="font-medium text-slate-900">{snaps.get(e.stock_id)?.name}</span> {e.kind === "results" ? "reports results" : `pays ₹${Number(e.amount).toFixed(2)} a share`}</span>
                        <span className="shrink-0 text-slate-500">{niceDate(e.event_date)}</span>
                      </li>
                    ))}
                  </ul>
                )}
                <Link href="/portfolio" className="mt-3 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-indigo-600">Open portfolio <ArrowRight className="h-4 w-4" /></Link>
              </div>
            )}
            <div>
              <p className="flex items-center gap-1.5 text-sm text-slate-500"><Star className="h-3.5 w-3.5" aria-hidden />Watching</p>
              {watching.length === 0 ? (
                <p className="mt-2 text-sm text-slate-600">Tap <span className="font-semibold">Watch</span> on any company&apos;s page to follow it here without buying.</p>
              ) : (
                <ul className="mt-1 divide-y divide-slate-100">
                  {watching.slice(0, 8).map(({ s, since, addedAt }) => (
                    <li key={s.stock_id}>
                      <Link href={`/stocks/${encodeURIComponent(s.ticker)}`} className="flex items-center justify-between gap-3 py-2.5 hover:text-indigo-600">
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{s.name}</span>
                          <span className="block text-xs text-slate-500">{shortTicker(s.ticker)}{since != null && <> · {pct(since, 1, true)} since {niceDate(addedAt.slice(0, 10))}</>}</span>
                        </span>
                        <span className="shrink-0 text-right text-sm">
                          <span className="block font-semibold tabular-nums text-slate-900">{rupees(s.price, true)}</span>
                          <Change value={dayChange(s)} className="text-xs" />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className={p.positions.length > 0 ? "md:col-span-2" : ""}>
              <p className="text-sm text-slate-500">Your saved ideas</p>
              {savedIdeas.length === 0 ? (
                <p className="mt-2 text-sm text-slate-600">Nothing saved yet. <Link href="/ideas" className="text-indigo-600 underline">Try an idea</Link>.</p>
              ) : (
                <ul className="mt-1 divide-y divide-slate-100">
                  {savedIdeas.map((i) => (
                    <li key={i.id}><Link href={`/ideas/${i.id}`} className="block py-2.5 hover:text-indigo-600"><span className="font-medium">{i.name}</span><span className="block truncate text-xs text-slate-500">{i.description}</span></Link></li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </Panel>
      )}

      {doors}

      {!hasForYou && (
        <p className="text-sm text-slate-500">
          Or start from a ready idea:{" "}
          {STARTER_IDEAS.slice(0, 3).map((s, i) => (
            <span key={s.slug}>{i > 0 && " · "}<Link href={`/ideas/s-${s.slug}`} className="text-indigo-600 underline underline-offset-2">{s.name}</Link></span>
          ))}
        </p>
      )}
    </div>
  );
}
