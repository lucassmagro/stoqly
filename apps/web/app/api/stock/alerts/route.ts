import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'

export async function GET() {
  const { orgId } = await auth()
  if (!orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('products')
    .select('id, name, category, unit, stock_current, stock_min')
    .eq('tenant_id', orgId)
    .eq('active', true)
    .order('stock_current', { ascending: true })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const alerts = (data ?? []).filter((p) => p.stock_current <= p.stock_min)
  return NextResponse.json(alerts)
}
