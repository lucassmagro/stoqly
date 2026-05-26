import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { LocalDB } from '@/lib/local-db'

export async function GET(req: NextRequest) {
  const { orgId } = await auth()
  if (!orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const status = LocalDB.getIntegrationStatus(orgId, 'whatsapp')
  return NextResponse.json(status)
}

export async function POST(req: NextRequest) {
  const { orgId } = await auth()
  if (!orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { action, settings } = await req.json()

  if (action === 'connect') {
    LocalDB.updateIntegrationStatus(orgId, 'whatsapp', { 
      connected: true, 
      settings: { ...settings, connectedAt: new Date().toISOString() } 
    })
    
    LocalDB.addIntegrationLog({
      integration: 'whatsapp',
      productId: 'SYSTEM',
      type: 'SUCCESS',
      message: 'WhatsApp Business conectado com sucesso.',
      timestamp: new Date().toISOString()
    })
    
    return NextResponse.json({ success: true })
  }

  if (action === 'disconnect') {
    LocalDB.updateIntegrationStatus(orgId, 'whatsapp', { 
      connected: false, 
      settings: {} 
    })
    
    LocalDB.addIntegrationLog({
      integration: 'whatsapp',
      productId: 'SYSTEM',
      type: 'INFO',
      message: 'WhatsApp Business desconectado manualmente.',
      timestamp: new Date().toISOString()
    })
    
    return NextResponse.json({ success: true })
  }

  return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
}
