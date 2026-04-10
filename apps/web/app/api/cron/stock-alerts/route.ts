import { NextResponse } from 'next/server'
import { createAdminSupabaseClient } from '@/lib/supabase/admin'
import { sendStockAlertEmail } from '@/lib/resend/emails'
import { clerkClient } from '@clerk/nextjs/server'

export async function GET(req: Request) {
  // Verify cron secret
  if (!process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'CRON_SECRET não configurado' }, { status: 500 })
  }

  const authHeader = req.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const admin = createAdminSupabaseClient()

  // Get all tenants with pro/business plan
  const { data: tenants } = await admin
    .from('tenants')
    .select('id, name')
    .in('subscription_status', ['active'])
    .in('plan', ['pro', 'business'])

  if (!tenants?.length) return NextResponse.json({ sent: 0 })

  let sent = 0

  for (const tenant of tenants) {
    // Get stock alerts for this tenant
    const { data: products } = await admin
      .from('products')
      .select('name, stock_current, stock_min, unit')
      .eq('tenant_id', tenant.id)
      .eq('active', true)

    const alerts = (products ?? []).filter((p) => p.stock_current <= p.stock_min)
    if (alerts.length === 0) continue

    // Get admin email from Clerk
    try {
      const client = await clerkClient()
      const memberships = await client.organizations.getOrganizationMembershipList({
        organizationId: tenant.id,
        limit: 10,
      })
      const admins = memberships.data.filter((m) => m.role === 'org:admin')
      for (const admin of admins) {
        const email = admin.publicUserData?.identifier
        if (email) {
          await sendStockAlertEmail(email, tenant.name, alerts)
          sent++
        }
      }
    } catch {
      // Skip this tenant on error
    }
  }

  return NextResponse.json({ sent })
}
