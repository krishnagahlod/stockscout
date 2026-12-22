import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { PageTransition } from "@/components/page-transition";
import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import { ComplianceBanner } from "@/components/compliance-banner";
import { BottomNav, SectionTabs } from "@/components/layout/bottom-nav";
import Link from "next/link";
import { Feedback } from "@/components/feedback";

export default async function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let needsOnboarding = false;
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (user) {
      const { data: profile } = await supabase
        .from("user_profiles")
        .select("onboarding_completed")
        .eq("user_id", user.id)
        .maybeSingle();
      needsOnboarding = !profile || profile.onboarding_completed === false;
    }
  } catch {
    // Supabase auth offline or unpausing - allow browsing
  }
  // outside the try: redirect() works by throwing, which the catch above would swallow
  if (needsOnboarding) redirect("/onboarding");

  return (
    <div className="flex h-dvh w-full bg-mesh-light selection:bg-indigo-100 selection:text-indigo-900 font-sans text-slate-900">
      <div className="hidden md:flex flex-col w-64 shrink-0 p-4 pb-4">
        <div className="flex-1 glass-card rounded-3xl shadow-premium overflow-hidden border-white/60">
          <Sidebar />
        </div>
      </div>
      <div className="flex flex-1 flex-col overflow-hidden relative">
        <ComplianceBanner />
        <Header />
        <main className="flex-1 overflow-y-auto p-4 md:p-6 md:pl-0">
          <SectionTabs />
          <PageTransition>{children}</PageTransition>
          <p className="mt-10 pb-2 text-center text-[11px] leading-relaxed text-slate-400">
            Information, not advice. You decide, and you trade in your own broker app.{" "}
            <Link href="/disclaimer" className="underline underline-offset-2 hover:text-indigo-600">Disclaimer</Link>
            {" · "}
            <Link href="/sources" className="underline underline-offset-2 hover:text-indigo-600">Where our numbers come from</Link>
            {" · "}
            <Feedback />
          </p>
        </main>
        <BottomNav />
      </div>
    </div>
  );
}
