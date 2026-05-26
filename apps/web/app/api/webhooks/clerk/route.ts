import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { Webhook } from 'svix'
import { createAdminClient } from '@/lib/supabase/admin'
import { slugify } from '@/lib/utils'
import { sendWelcomeEmail } from '@/lib/resend/emails'

interface OrganizationCreatedEvent {
  type: 'organization.created'
  data: {
    id: string
    name: string
    slug: string | null
  }
}

interface OrganizationDeletedEvent {
  type: 'organization.deleted'
  data: {
    id: string
  }
}

interface OrganizationMembershipCreatedEvent {
  type: 'organizationMembership.created'
  data: {
    organization: { id: string; name: string }
    role: string
    public_user_data: {
      identifier: string
      first_name: string | null
      last_name: string | null
    }
  }
}

type ClerkWebhookEvent = OrganizationCreatedEvent | OrganizationDeletedEvent | OrganizationMembershipCreatedEvent

export async function POST(req: Request) {
  const webhookSecret = process.env.CLERK_WEBHOOK_SECRET
  if (!webhookSecret) {
    return NextResponse.json({ error: 'Webhook secret não configurado' }, { status: 500 })
  }

  // Verificar assinatura do webhook (svix)
  const headersList = await headers()
  const svix_id = headersList.get('svix-id')
  const svix_timestamp = headersList.get('svix-timestamp')
  const svix_signature = headersList.get('svix-signature')

  if (!svix_id || !svix_timestamp || !svix_signature) {
    return NextResponse.json({ error: 'Headers de webhook ausentes' }, { status: 400 })
  }

  const body = await req.text()
  const wh = new Webhook(webhookSecret)

  let event: ClerkWebhookEvent
  try {
    event = wh.verify(body, {
      'svix-id': svix_id,
      'svix-timestamp': svix_timestamp,
      'svix-signature': svix_signature,
    }) as ClerkWebhookEvent
  } catch {
    return NextResponse.json({ error: 'Assinatura inválida' }, { status: 400 })
  }

  const supabase = createAdminClient()

  // Quando uma nova Organization é criada no Clerk → criar tenant no banco
  if (event.type === 'organization.created') {
    const { id, name, slug } = event.data
    const tenantSlug = slug ?? slugify(name)

    const { error } = await supabase.from('tenants').insert({
      id,
      slug: tenantSlug,
      name,
      business_type: 'other',
      onboarding_completed: false,
      plan: 'starter',
      subscription_status: 'inactive',
    })

    if (error && error.code !== '23505') {
      console.error('[Clerk webhook] Erro ao criar tenant:', error)
      return NextResponse.json({ error: 'Erro ao criar tenant' }, { status: 500 })
    }

    console.log(`[Clerk webhook] Tenant criado: ${id} (${name})`)
  }

  // Quando um membro e adicionado a org -> enviar welcome email se for admin/criador
  if (event.type === 'organizationMembership.created') {
    const { organization, role, public_user_data } = event.data
    if (role === 'org:admin' && public_user_data.identifier) {
      const name = [public_user_data.first_name, public_user_data.last_name].filter(Boolean).join(' ') || organization.name
      try {
        await sendWelcomeEmail(public_user_data.identifier, name)
        console.log(`[Clerk webhook] Welcome email enviado para ${public_user_data.identifier}`)
      } catch (err) {
        console.warn('[Clerk webhook] Falha ao enviar welcome email:', err)
      }
    }
  }

  if (event.type === 'organization.deleted') {
    console.log(`[Clerk webhook] Organization deletada: ${event.data.id}`)
  }

  return NextResponse.json({ received: true })
}
