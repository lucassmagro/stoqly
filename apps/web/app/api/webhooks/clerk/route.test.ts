import { describe, it, expect, vi, beforeEach } from 'vitest'
import { POST } from './route'
import { Webhook } from 'svix'
import * as adminSupabase from '@/lib/supabase/admin'
import * as resendEmails from '@/lib/resend/emails'

vi.mock('next/headers', () => ({
  headers: vi.fn(() => Promise.resolve(new Map([
    ['svix-id', 'test-id'],
    ['svix-timestamp', 'test-timestamp'],
    ['svix-signature', 'test-signature']
  ])))
}))

vi.mock('svix', () => ({
  Webhook: vi.fn()
}))

vi.mock('@/lib/supabase/admin', () => ({
  createAdminClient: vi.fn()
}))

vi.mock('@/lib/resend/emails', () => ({
  sendWelcomeEmail: vi.fn()
}))

describe('Clerk Webhook', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    process.env.CLERK_WEBHOOK_SECRET = 'test_secret'
  })

  it('deve processar a criação de usuário/organização corretamente', async () => {
    const mockInsert = vi.fn().mockResolvedValue({ error: null })
    const mockFrom = vi.fn().mockReturnValue({ insert: mockInsert })
    vi.mocked(adminSupabase.createAdminClient).mockReturnValue({
      from: mockFrom
    } as any)

    const mockVerify = vi.fn().mockReturnValue({
      type: 'organization.created',
      data: {
        id: 'org_123',
        name: 'Test Org',
        slug: 'test-org'
      }
    })
    vi.mocked(Webhook).mockImplementation(function() {
      return { verify: mockVerify }
    } as any)

    const request = new Request('http://localhost/api/webhooks/clerk', {
      method: 'POST',
      body: JSON.stringify({})
    })

    const response = await POST(request)
    expect(response.status).toBe(200)
    
    const json = await response.json()
    expect(json).toEqual({ received: true })

    expect(mockFrom).toHaveBeenCalledWith('tenants')
    expect(mockInsert).toHaveBeenCalledWith(expect.objectContaining({
      id: 'org_123',
      name: 'Test Org',
      slug: 'test-org'
    }))
  })
})
