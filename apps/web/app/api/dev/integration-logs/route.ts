import { NextResponse } from 'next/server'
import { LocalDB } from '@/lib/local-db'

export async function GET() {
  if (process.env.NODE_ENV !== 'development' && process.env.ENABLE_DEV_ROUTES !== 'true') {
    return NextResponse.json({ error: 'Not available in production' }, { status: 403 })
  }

  const logs = LocalDB.getIntegrationLogs('ifood')
  return NextResponse.json(logs)
}
