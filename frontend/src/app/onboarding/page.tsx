import { completeOnboarding } from './actions'
import { ComfortChoice } from './comfort'
import { AuthShell, Field, Submit } from '../auth/auth-shell'
import { createClient } from '@/utils/supabase/server'

export const metadata = { title: 'Welcome | StockScout' }

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams
  // someone who came in with Google already told Google their name
  const { data: { user } } = await (await createClient()).auth.getUser()
  const known = String(user?.user_metadata?.full_name ?? user?.user_metadata?.name ?? '').slice(0, 40)
  return (
    <AuthShell title="Welcome to StockScout" intro="Two quick things and you're in. You can change both later in Settings." error={error}>
      <form action={completeOnboarding} className="grid gap-5">
        <Field id="display_name" name="display_name" type="text" label="What should we call you?" autoComplete="given-name" maxLength={40} defaultValue={known} required />
        <ComfortChoice />
        <Submit>Take me in</Submit>
      </form>
    </AuthShell>
  )
}
