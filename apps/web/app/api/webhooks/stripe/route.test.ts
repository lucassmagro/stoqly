import { describe, it, expect, vi, beforeEach } from 'vitest'
import { POST } from './route'
import { stripe } from '@/lib/stripe/client'
import * as adminSupabase from '@/lib/supabase/admin'

vi.mock('next/headers', () => ({
  headers: vi.fn(() => Promise.resolve(new Map([
    ['stripe-signature', 'test-signature']
  ])))
}))

vi.mock('@/lib/stripe/client', () => ({
  stripe: {
    webhooks: {
      constructEvent: vi.fn()
    },
    subscriptions: {
      retrieve: vi.fn()
    }
  }
}))

vi.mock('@/lib/supabase/admin', () => ({
  createAdminClient: vi.fn()
}))

vi.mock('@/lib/stripe/plans', () => ({
  getPlanByPriceId: vi.fn().mockReturnValue({ id: 'pro', aiMessages: 100 })
}))

describe('Stripe Webhook', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    process.env.STRIPE_WEBHOOK_SECRET = 'test_secret'
  })

  it('deve processar o checkout de assinatura corretamente', async () => {
    const mockUpdate = vi.fn().mockReturnValue({ eq: vi.fn().mockResolvedValue({ error: null }) })
    const mockFrom = vi.fn().mockReturnValue({ update: mockUpdate })
    vi.mocked(adminSupabase.createAdminClient).mockReturnValue({
      from: mockFrom
    } as any)

    vi.mocked(stripe.webhooks.constructEvent).mockReturnValue({
      type: 'checkout.session.completed',
      data: {
        object: {
          customer: 'cus_123',
          subscription: 'sub_123'
        }
      }
    } as any)

    vi.mocked(stripe.subscriptions.retrieve).mockResolvedValue({
      items: { data: [{ price: { id: 'price_pro' } }] }
    } as any)

    const request = new Request('http://localhost/api/webhooks/stripe', {
      method: 'POST',
      body: JSON.stringify({})
    })

    const response = await POST(request)
    expect(response.status).toBe(200)

    expect(mockFrom).toHaveBeenCalledWith('tenants')
    expect(mockUpdate).toHaveBeenCalledWith(expect.objectContaining({
      plan: 'pro',
      subscription_status: 'active'
    }))
  })
})
