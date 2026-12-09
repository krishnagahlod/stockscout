import Link from "next/link";
import { Bookmark, Building2, ChevronRight, Coins, Scale, ShieldCheck, TrendingUp, type LucideIcon } from "lucide-react";
import { createClient } from "@/utils/supabase/server";
import { aiAvailable } from "@/lib/llm";
import { STARTER_IDEAS } from "@/lib/starter-ideas";
import { niceDate } from "@/lib/format";
import { Empty, PageTitle, Panel } from "@/components/kit";
import { IdeaForm } from "./idea-form";

export const metadata = { title: "Ideas | StockScout" };

const ICONS: Record<string, LucideIcon> = { "steady-giants": Building2, "pays-you-back": Coins, "quality-fair-price": Scale, "low-drama": ShieldCheck, "riding-the-trend": TrendingUp };

export default async function IdeasPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const supabase = await createClient();
  const { data: saved } = await supabase
    .from("strategies")
    .select("id, name, description, created_at, rules_json")
    .order("created_at", { ascending: false })
    .limit(30);
  const ideas = (saved ?? []).filter((s) => s.rules_json?.version === 2); // older strategy formats aren't shown

  return (
    <div className="max-w-6xl mx-auto">
      <PageTitle title="Ideas" subtitle="Say what you want in your own words. We find Nifty 500 companies that fit, explain why, and show how to split your money." />

      <Panel className="mb-8">
        <IdeaForm defaultPrompt={q ?? ""} aiReady={aiAvailable()} />
      </Panel>

      <h2 className="font-display text-lg font-bold text-slate-900 mb-3">Or start with a ready-made idea</h2>
      <div className="grid gap-3 sm:gap-4 sm:grid-cols-2 lg:grid-cols-3 mb-10">
        {STARTER_IDEAS.map((s) => {
          const Icon = ICONS[s.slug] ?? TrendingUp;
          return (
          <Link key={s.slug} href={`/ideas/s-${s.slug}`} className="glass-card flex items-start gap-3 rounded-3xl p-4 transition hover:shadow-premium-hover sm:block sm:p-5">
            <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-indigo-50 text-indigo-600" aria-hidden><Icon className="size-5" /></span>
            <div>
              <p className="font-semibold text-slate-900 sm:mt-2">{s.name}</p>
              <p className="mt-1 text-sm text-slate-500">{s.tagline}</p>
            </div>
          </Link>
          );
        })}
      </div>

      <h2 className="font-display text-lg font-bold text-slate-900 mb-3">Your saved ideas</h2>
      {ideas.length === 0 ? (
        <Empty title="No saved ideas yet" icon={Bookmark}>Describe one above, or open a ready-made idea and save it.</Empty>
      ) : (
        <div className="space-y-3">
          {ideas.map((i) => (
            <Link key={i.id} href={`/ideas/${i.id}`} className="glass-card rounded-2xl p-4 flex items-center gap-4 hover:shadow-premium-hover">
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-slate-900">{i.name}</p>
                <p className="text-sm text-slate-500 truncate">{i.description}</p>
              </div>
              <span className="text-xs text-slate-400 hidden sm:block">{niceDate(i.created_at)}</span>
              <ChevronRight className="h-4 w-4 text-slate-400" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
