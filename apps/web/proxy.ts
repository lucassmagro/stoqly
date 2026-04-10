import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'

const isPublicRoute = createRouteMatcher([
  '/',
  '/pricing',
  '/sign-in(.*)',
  '/sign-up(.*)',
  '/api/webhooks/(.*)',
  '/api/cron/(.*)',
])

export const proxy = clerkMiddleware(async (auth, req) => {
  if (!isPublicRoute(req)) {
    await auth.protect()
  }

  const { userId, orgId } = await auth()

  // Redirecionar para onboarding se tenant não configurou o negócio ainda
  if (
    userId &&
    orgId &&
    !req.nextUrl.pathname.startsWith('/onboarding') &&
    !req.nextUrl.pathname.startsWith('/api/')
  ) {
    // A verificação de onboarding é feita no layout do dashboard para evitar
    // chamadas ao banco em cada request do proxy
    if (req.nextUrl.pathname === '/dashboard' || req.nextUrl.pathname === '/') {
      return NextResponse.next()
    }
  }

  return NextResponse.next()
})

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
}
