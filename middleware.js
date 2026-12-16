import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { PROTECTED_ROUTES } from '@/lib/constants'

// Runs on the server before a page renders. It refreshes the Supabase
// session cookie and redirects signed-out visitors away from private pages,
// so they never see a flash of the page before the client-side redirect.
export async function middleware(request) {
  let response = NextResponse.next({ request })

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return response // not configured: fall back to client-side checks

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet) => {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
      },
    },
  })

  const { data: { user } } = await supabase.auth.getUser()
  const { pathname } = request.nextUrl

  const isProtected = PROTECTED_ROUTES.some((p) => pathname === p || pathname.startsWith(`${p}/`))
  if (!user && isProtected) {
    const login = request.nextUrl.clone()
    login.pathname = '/login'
    login.search = ''
    return NextResponse.redirect(login)
  }

  if (user && pathname === '/login') {
    const home = request.nextUrl.clone()
    home.pathname = '/dashboard'
    home.search = ''
    return NextResponse.redirect(home)
  }

  return response
}

export const config = {
  // Skip static files, images and the auth callback (it sets the session itself).
  matcher: ['/((?!_next/static|_next/image|favicon.ico|auth/callback|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)'],
}
