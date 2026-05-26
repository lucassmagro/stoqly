/**
 * @dev-fallback TEMPORÁRIO — Este arquivo usa LocalDB quando Supabase está inacessível.
 * Para voltar ao banco real, atualize NEXT_PUBLIC_SUPABASE_URL no .env.local.
 */
import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { LocalDB } from '@/lib/local-db'

export async function GET() {
  const { orgId } = await auth()
  if (!orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Tenta Supabase; se falhar, usa LocalDB (fallback dev)
  try {
    const supabase = await createServerSupabaseClient()
    const { data, error } = await supabase
      .from('products')
      .select('id, name, category, unit, stock_current, stock_min')
      .eq('tenant_id', orgId)
      .eq('active', true)
      .order('stock_current', { ascending: true })

    if (error) throw error

    const alerts = (data ?? []).filter((p) => p.stock_current <= p.stock_min)
    return NextResponse.json(alerts)
  } catch {
    // @dev-fallback: Supabase inacessível → LocalDB
    return NextResponse.json(LocalDB.getStockAlerts(orgId))
  }
}
