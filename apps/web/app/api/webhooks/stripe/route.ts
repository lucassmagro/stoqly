import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { stripe } from '@/lib/stripe/client'
import { getPlanByPriceId } from '@/lib/stripe/plans'
import { createAdminClient } from '@/lib/supabase/admin'
import type Stripe from 'stripe'

export async function POST(req: Request) {
  const body = await req.text()
  const headersList = await headers()
  const signature = headersList.get('stripe-signature')

  if (!signature) {
    return NextResponse.json({ error: 'Stripe signature ausente' }, { status: 400 })
  }

  if (!process.env.STRIPE_WEBHOOK_SECRET) {
    console.error('[Stripe webhook] STRIPE_WEBHOOK_SECRET não configurado')
    return NextResponse.json({ error: 'Webhook secret não configurado' }, { status: 500 })
  }

  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(body, signature, process.env.STRIPE_WEBHOOK_SECRET)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Assinatura inválida'
    return NextResponse.json({ error: message }, { status: 400 })
  }

  const supabase = createAdminClient()

  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object as Stripe.Checkout.Session
      const customerId = session.customer as string
      const subscriptionId = session.subscription as string

      // Buscar a subscription para pegar o priceId
      const subscription = await stripe.subscriptions.retrieve(subscriptionId)
      const priceId = subscription.items.data[0]?.price.id
      const plan = getPlanByPriceId(priceId)

      if (!plan) {
        console.error('[Stripe webhook] Plano não encontrado para priceId:', priceId)
        break
      }

      const { error } = await supabase
        .from('tenants')
        .update({
          plan: plan.id,
          stripe_customer_id: customerId,
          stripe_subscription_id: subscriptionId,
          subscription_status: 'active',
          ai_messages_limit: plan.aiMessages,
          ai_messages_used: 0,
        })
        .eq('stripe_customer_id', customerId)

      if (error) console.error('[Stripe webhook] Erro ao ativar plano:', error)
      else console.log(`[Stripe webhook] Plano ${plan.id} ativado para customer ${customerId}`)
      break
    }

    case 'customer.subscription.updated': {
      const subscription = event.data.object as Stripe.Subscription
      const priceId = subscription.items.data[0]?.price.id
      const plan = getPlanByPriceId(priceId)

      if (!plan) break

      await supabase
        .from('tenants')
        .update({
          plan: plan.id,
          subscription_status: subscription.status === 'active' ? 'active' : 'past_due',
          ai_messages_limit: plan.aiMessages,
        })
        .eq('stripe_subscription_id', subscription.id)

      console.log(`[Stripe webhook] Subscription atualizada: ${subscription.id} → ${plan.id}`)
      break
    }

    case 'customer.subscription.deleted': {
      const subscription = event.data.object as Stripe.Subscription

      await supabase
        .from('tenants')
        .update({
          plan: 'starter',
          subscription_status: 'inactive',
          ai_messages_limit: 0,
        })
        .eq('stripe_subscription_id', subscription.id)

      console.log(`[Stripe webhook] Subscription cancelada: ${subscription.id}`)
      break
    }

    default:
      console.log(`[Stripe webhook] Evento não tratado: ${event.type}`)
  }

  return NextResponse.json({ received: true })
}
