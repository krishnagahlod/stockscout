import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

const PUBLIC_PATHS = ['/auth', '/disclaimer']

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // Exchange ?code= from email verification links for a session
  const code = request.nextUrl.searchParams.get('code')
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    const url = request.nextUrl.clone()
    url.searchParams.delete('code')
    if (error) {
      // A code only arrives after Supabase accepted the email link. The exchange then fails when the link is
      // opened in another browser than the one that asked for it (sign up in WhatsApp's browser, open in Gmail's).
      const from = url.pathname
      url.pathname = from.startsWith('/auth/reset') ? '/auth/forgot' : '/auth/login'
      url.search = from.startsWith('/auth/confirm')
        ? '?message=' + encodeURIComponent('Your email is confirmed. Log in to get started.')
        : '?error=' + encodeURIComponent(from.startsWith('/auth/reset')
          ? 'Open the reset link in the same browser you asked for it in. Or ask for a new link here and open it on this device.'
          : 'That link has expired or was already used. Request a new one.')
    }
    const redirect = NextResponse.redirect(url)
    // carry the new session cookies onto the redirect, or the user arrives signed out
    supabaseResponse.cookies.getAll().forEach((c) => redirect.cookies.set(c))
    return redirect
  }

  let user = null
  try {
    const { data } = await supabase.auth.getUser()
    user = data.user
  } catch {
    user = null
  }

  const path = request.nextUrl.pathname
  const isAuthRoute = path.startsWith('/auth')
  const isPublic = path === '/' || PUBLIC_PATHS.some((p) => path === p || path.startsWith(p + '/'))
  // reachable while signed in: the email link signs you in, then you set the new password
  const signedInAuthPages = ['/auth/confirm', '/auth/reset']

  if (user && (path === '/' || (isAuthRoute && !signedInAuthPages.some((p) => path.startsWith(p))))) {
    const url = request.nextUrl.clone()
    url.pathname = '/home'
    url.search = ''
    return NextResponse.redirect(url)
  }

  if (!user && !isPublic) {
    const url = request.nextUrl.clone()
    url.pathname = '/auth/login'
    url.search = ''
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}
