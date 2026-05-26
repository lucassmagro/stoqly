import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { notificationService } from '@/lib/notifications'

export async function POST(req: Request) {
  const { orgId } = await auth()
  if (!orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Simulação de sincronização
  const qtd = Math.floor(Math.random() * 10) + 1

  await notificationService.createNotification({
    tenantId: orgId,
    type: 'ifood_sync',
    title: 'iFood sincronizado',
    message: `${qtd} produto(s) atualizados no iFood`,
    link: '/integracoes'
  })

  return NextResponse.json({ success: true, updated: qtd })
}
