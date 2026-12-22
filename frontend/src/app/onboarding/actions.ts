'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { COMFORT } from './comfort'

/** Saves the name and comfort answer: from the first-run screen, and from Settings (hidden field next=/settings). */
export async function completeOnboarding(formData: FormData) {
  const supabase = await createClient()
  const back = formData.get('next') === '/settings' ? '/settings' : '/onboarding'

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect('/auth/login')
  }

  const displayName = String(formData.get('display_name') ?? '').trim().slice(0, 40)
  const answer = String(formData.get('risk_appetite') ?? '')
  const riskAppetite = COMFORT.some((c) => c.value === answer) ? answer : 'moderate'
  if (!displayName) redirect(back + '?error=' + encodeURIComponent('Tell us what to call you.'))

  const { error } = await supabase
    .from('user_profiles')
    .upsert({
      user_id: user.id,
      display_name: displayName,
      risk_appetite: riskAppetite,
      onboarding_completed: true,
      updated_at: new Date().toISOString()
    }, { onConflict: 'user_id' })

  if (error) {
    console.error('Failed to save profile:', error)
    redirect(back + '?error=' + encodeURIComponent("We couldn't save that just now. Try again in a minute."))
  }

  redirect(back === '/settings' ? '/settings?saved=1' : '/home')
}
