import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { writeRateLimit } from '@/lib/redis/rate-limit'
import { invalidateAnalyticsCache } from '@/lib/redis/cache'
import { z } from 'zod'

const SaleItemSchema = z.object({
  product_id: z.string().uuid(),
  quantity: z.number().int().positive(),
  unit_price: z.number().positive(),
})

const CreateSaleSchema = z.object({
  items: z.array(SaleItemSchema).min(1),
  payment_method: z.enum(['cash', 'pix', 'debit', 'credit']),
  discount: z.number().nonnegative().default(0),
  channel: z.enum(['counter', 'agent', 'whatsapp', 'ifood']).default('counter'),
  fromAgent: z.boolean().optional(),
})

export async function GET(req: Request) {
  const { orgId, userId } = await auth()
  if (!orgId || !userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const page = parseInt(searchParams.get('page') ?? '1')
  const limit = Math.min(parseInt(searchParams.get('limit') ?? '20'), 100)
  const from = (page - 1) * limit
  const status = searchParams.get('status') ?? ''
  const dateFrom = searchParams.get('from') ?? ''
  const dateTo = searchParams.get('to') ?? ''

  const supabase = await createServerSupabaseClient()

  let query = supabase
    .from('sales')
    .select(`
      id, total, subtotal, discount, payment_method, status, channel, created_at,
      sale_items(id, quantity, unit_price, total, product_id, products(name))
    `, { count: 'exact' })
    .eq('tenant_id', orgId)
    .order('created_at', { ascending: false })
    .range(from, from + limit - 1)

  if (status) query = query.eq('status', status)
  if (dateFrom) query = query.gte('created_at', dateFrom)
  if (dateTo) query = query.lte('created_at', dateTo)

  const { data, error, count } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ sales: data ?? [], total: count ?? 0, page, limit })
}

export async function POST(req: Request) {
  const { orgId, userId } = await auth()
  if (!orgId || !userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { success } = await writeRateLimit.limit(userId)
  if (!success) return NextResponse.json({ error: 'Muitas requisições. Tente novamente em instantes.' }, { status: 429 })

  const body = await req.json()
  const parsed = CreateSaleSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 })

  const { items, payment_method, discount, channel } = parsed.data

  const subtotal = items.reduce((sum, item) => sum + item.unit_price * item.quantity, 0)

  if (discount > subtotal) {
    return NextResponse.json({ error: 'Desconto não pode ser maior que o subtotal' }, { status: 422 })
  }

  const total = subtotal - discount

  const supabase = await createServerSupabaseClient()

  // Atomic transaction via RPC
  const { data: saleData, error: saleError } = await supabase
    .from('sales')
    .insert({
      tenant_id: orgId,
      user_id: userId,
      channel,
      payment_method,
      subtotal,
      discount,
      total,
      status: 'confirmed',
    })
    .select()
    .single()

  if (saleError) return NextResponse.json({ error: saleError.message }, { status: 500 })

  // Insert sale items
  const saleItems = items.map((item) => ({
    sale_id: saleData.id,
    product_id: item.product_id,
    quantity: item.quantity,
    unit_price: item.unit_price,
    total: item.unit_price * item.quantity,
  }))

  const { error: itemsError } = await supabase.from('sale_items').insert(saleItems)
  if (itemsError) {
    // Rollback: delete the sale
    await supabase.from('sales').delete().eq('id', saleData.id)
    return NextResponse.json({ error: itemsError.message }, { status: 500 })
  }

  // Insert stock movements (negative = saída)
  const movements = items.map((item) => ({
    tenant_id: orgId,
    product_id: item.product_id,
    user_id: userId,
    type: 'sale',
    quantity: -item.quantity,
    sale_id: saleData.id,
  }))

  const { error: movError } = await supabase.from('stock_movements').insert(movements)
  if (movError) {
    console.error('Stock movement error:', movError)
    // Rollback: delete sale_items and sale to maintain consistency
    await supabase.from('sale_items').delete().eq('sale_id', saleData.id)
    await supabase.from('sales').delete().eq('id', saleData.id)
    return NextResponse.json({ error: 'Erro ao atualizar estoque. Venda cancelada.' }, { status: 500 })
  }

  // Invalidate analytics cache after successful sale
  await invalidateAnalyticsCache(orgId)

  return NextResponse.json(saleData, { status: 201 })
}
