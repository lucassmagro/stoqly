import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { calculateProfitability } from '@/lib/analytics/profitability'

export async function GET(req: Request) {
  const { orgId } = await auth()
  if (!orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const days = parseInt(searchParams.get('days') ?? '30')
  const startDate = new Date()
  startDate.setDate(startDate.getDate() - days)

  try {
    const supabase = await createServerSupabaseClient()

    // 1. Buscar itens vendidos no período
    const { data: saleItems, error: itemsError } = await supabase
      .from('sale_items')
      .select(`
        product_id,
        quantity,
        unit_price,
        sales!inner(created_at, status)
      `)
      .eq('sales.tenant_id', orgId)
      .eq('sales.status', 'confirmed')
      .gte('sales.created_at', startDate.toISOString())

    if (itemsError) throw itemsError

    // 2. Buscar produtos para obter o custo atual
    const { data: products, error: productsError } = await supabase
      .from('products')
      .select('id, name, cost_price')
      .eq('tenant_id', orgId)

    if (productsError) throw productsError

    const result = calculateProfitability(saleItems ?? [], products ?? [])
    return NextResponse.json(result)
  } catch (error) {
    console.error('[Profitability API Error]', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
