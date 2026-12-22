import { type EmailOtpType } from '@supabase/supabase-js'
import { type NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'

/** Where email links and Google sign-in come back to. */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const token_hash = searchParams.get('token_hash')
  const type = searchParams.get('type') as EmailOtpType | null
  const wanted = searchParams.get('next') ?? ''
  // only a path on this site: "//host" and "/\host" would send the person elsewhere
  const next = /^\/[^/\\]/.test(wanted) ? wanted : '/home'
  const supabase = await createClient()

  if (token_hash && type) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash })
    if (!error) return NextResponse.redirect(new URL(next, request.url))
  }

  // A ?code= was already exchanged by the proxy before this route ran, so the person may be signed in by now.
  const { data: { user } } = await supabase.auth.getUser()
  if (user) return NextResponse.redirect(new URL(next, request.url))

  const expired = token_hash || searchParams.get('error_code') === 'otp_expired'
  const message = expired
    ? 'That link has expired or was already used. Log in, or ask for a new one.'
    : "That didn't finish. Try again."
  return NextResponse.redirect(new URL('/auth/login?error=' + encodeURIComponent(message), request.url))
}
