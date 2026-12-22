import { completeOnboarding } from './actions'
import { AuthShell, Field, Submit } from '../auth/auth-shell'

export const metadata = { title: 'Welcome | StockScout' }

// The stored values stay as they were: ideas written in your own words read them.
const COMFORT = [
  { value: 'conservative', label: "I'd rather keep it steady", hint: 'Smaller ups, smaller downs' },
  { value: 'moderate', label: 'Some ups and downs are fine', hint: 'A mix of steady and growing companies' },
  { value: 'aggressive', label: 'I can sit through big swings', hint: 'More growth, and deeper falls on the way' },
]

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams
  return (
    <AuthShell title="Welcome to StockScout" intro="Two quick things and you're in." error={error}>
      <form action={completeOnboarding} className="grid gap-5">
        <Field id="display_name" name="display_name" type="text" label="What should we call you?" autoComplete="given-name" maxLength={40} required />
        <fieldset className="grid gap-2">
          <legend className="mb-1.5 text-sm font-medium text-slate-700">When prices fall, which sounds like you?</legend>
          {COMFORT.map((c) => (
            <label key={c.value} className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 px-3 py-2.5 has-[:checked]:border-indigo-400 has-[:checked]:bg-indigo-50/60">
              <input type="radio" name="risk_appetite" value={c.value} defaultChecked={c.value === 'moderate'} required className="mt-1 accent-indigo-600" />
              <span>
                <span className="block text-sm font-medium text-slate-900">{c.label}</span>
                <span className="block text-xs text-slate-500">{c.hint}</span>
              </span>
            </label>
          ))}
          <p className="text-xs text-slate-400">Used only to shape the ideas you describe in your own words.</p>
        </fieldset>
        <Submit>Take me in</Submit>
      </form>
    </AuthShell>
  )
}
