import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'

export async function GET() {
  if (process.env.ENABLE_DEV_ROUTES !== 'true') {
    return NextResponse.json({ error: 'Rotas dev desabilitadas' }, { status: 403 })
  }

  const session = await auth()
  const { userId, orgId, orgRole, sessionId } = session
  const { getToken } = session

  let supabaseToken: string | null = null
  let tokenError: string | null = null
  try {
    supabaseToken = await getToken({ template: 'supabase' })
  } catch (err) {
    tokenError = err instanceof Error ? err.message : String(err)
  }

  // Decode JWT payload if token exists
  let tokenPayload = null
  if (supabaseToken) {
    try {
      const parts = supabaseToken.split('.')
      tokenPayload = JSON.parse(Buffer.from(parts[1], 'base64').toString())
    } catch { /* ignore */ }
  }

  return NextResponse.json({
    userId,
    orgId,
    orgRole,
    sessionId,
    hasSupabaseToken: !!supabaseToken,
    tokenError,
    tokenPayload,
  })
}
