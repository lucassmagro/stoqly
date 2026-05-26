/**
 * @dev-only: Retorna informações da sessão atual para debug.
 * Disponível apenas quando ENABLE_DEV_ROUTES=true
 */
import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'

export async function GET() {
  if (process.env.ENABLE_DEV_ROUTES !== 'true') {
    return NextResponse.json({ error: 'Dev routes disabled' }, { status: 403 })
  }
  const { orgId, userId } = await auth()
  return NextResponse.json({ orgId, userId })
}
