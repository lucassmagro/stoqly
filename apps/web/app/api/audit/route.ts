import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'

export async function GET(req: Request) {
  const { orgId, orgRole } = await auth()
  if (!orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Only org:admin and org:manager can read audit logs
  if (orgRole !== 'org:admin' && orgRole !== 'org:manager') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { searchParams } = new URL(req.url)
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1'))
  const limit = Math.min(Math.max(1, parseInt(searchParams.get('limit') ?? '20')), 100)
  const from = (page - 1) * limit

  const supabase = await createServerSupabaseClient()

  const { data, error, count } = await supabase
    .from('audit_logs')
    .select('id, tenant_id, user_id, action, table_name, record_id, new_value, created_at', { count: 'exact' })
    .eq('tenant_id', orgId)
    .order('created_at', { ascending: false })
    .range(from, from + limit - 1)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Map to frontend format
  const logs = (data ?? []).map(log => ({
    id: log.id,
    tenant_id: log.tenant_id,
    user_id: log.user_id,
    action: log.action,
    entity: log.table_name,
    entity_id: log.record_id,
    details: log.new_value as Record<string, unknown> | null,
    created_at: log.created_at
  }))

  return NextResponse.json({ logs, total: count ?? 0, page, limit })
}
