import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'

const isPublicRoute = createRouteMatcher([
  '/',
  '/pricing',
  '/sign-in(.*)',
  '/sign-up(.*)',
  '/api/webhooks/(.*)',
  '/api/cron/(.*)',
  '/api/dev/login',
  '/api/agent',
])

export const proxy = clerkMiddleware(async (auth, req) => {
  // 1. Obter estado de autenticação
  let { userId, orgId } = await auth()

  // 2. E2E Mocking: flags na URL para simular cenários (somente com ENABLE_DEV_ROUTES)
  if (process.env.ENABLE_DEV_ROUTES === 'true') {
    if (req.nextUrl.searchParams.get('mock_no_org') === '1') {
      orgId = null as any
    } else if (req.nextUrl.searchParams.get('mock_has_org') === '1') {
      orgId = 'fake_org_id' as any
    }
  }

  // 3. Se o usuário está logado mas NÃO tem organização (Tenant), redirecionar para onboarding
  if (userId && !orgId && !req.nextUrl.pathname.startsWith('/onboarding') && !req.nextUrl.pathname.startsWith('/api/')) {
    const url = new URL('/onboarding', req.url)
    return NextResponse.redirect(url)
  }

  // 4. Se o usuário JÁ TEM organização, não deve acessar o onboarding novamente
  if (userId && orgId && req.nextUrl.pathname.startsWith('/onboarding')) {
    const url = new URL('/dashboard', req.url)
    return NextResponse.redirect(url)
  }

  // 5. Proteger rotas que exigem autenticação (depois dos checks de onboarding)
  if (!isPublicRoute(req)) {
    await auth.protect()
  }

  return NextResponse.next()
})

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
}
