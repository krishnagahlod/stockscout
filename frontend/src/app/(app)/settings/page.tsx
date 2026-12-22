import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { PageTitle, Panel } from "@/components/kit";
import { SignOutButton } from "@/components/layout/sign-out-button";
import { Field, Submit } from "@/app/auth/auth-shell";
import { completeOnboarding } from "@/app/onboarding/actions";
import { ComfortChoice } from "@/app/onboarding/comfort";
import { DeleteAccount } from "./delete-account";

export const metadata = { title: "Settings | StockScout" };

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const { saved, error } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");
  const { data: profile } = await supabase.from("user_profiles").select("display_name, risk_appetite").eq("user_id", user.id).maybeSingle();

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <PageTitle title="Settings" />

      <Panel>
        <h2 className="font-display text-lg font-bold text-slate-900">About you</h2>
        {saved && <p role="status" className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800">Saved.</p>}
        {error && <p role="alert" className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
        <form action={completeOnboarding} className="mt-4 grid gap-5">
          <input type="hidden" name="next" value="/settings" />
          <Field id="display_name" name="display_name" type="text" label="What should we call you?" autoComplete="given-name" maxLength={40} defaultValue={profile?.display_name ?? ""} required />
          <ComfortChoice value={profile?.risk_appetite} />
          <Submit>Save</Submit>
        </form>
      </Panel>

      <Panel>
        <h2 className="font-display text-lg font-bold text-slate-900">Your account</h2>
        <p className="mt-2 text-sm text-slate-600">Signed in as <span className="break-all font-medium text-slate-900">{user.email}</span></p>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
          <Link href="/auth/reset" className="text-sm font-medium text-indigo-600 underline underline-offset-2">Change password</Link>
          <SignOutButton />
        </div>
      </Panel>

      <Panel>
        <h2 className="font-display text-lg font-bold text-slate-900">Delete your account</h2>
        <p className="mt-2 mb-4 text-sm text-slate-600">Removes your account and everything in it: holdings, saved ideas, practice trades and your watchlist. Nothing is kept.</p>
        <DeleteAccount />
      </Panel>
    </div>
  );
}
