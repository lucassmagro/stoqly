import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { writeRateLimit } from '@/lib/redis/rate-limit'
import { z } from 'zod'
import { notificationService } from '@/lib/notifications'

const MovementSchema = z.object({
  product_id: z.string().uuid(),
  type: z.enum(['purchase', 'loss', 'adjustment']),
  quantity: z.number().int().refine((v) => v !== 0, 'Quantidade não pode ser zero'),
  reason: z.string().max(500).optional(),
  unit_cost: z.number().nonnegative().nullable().optional(),
  // For agent-initiated bulk movements (loss / purchase)
  items: z.array(z.object({
    productId: z.string().uuid(),
    quantity: z.number().int().positive(),
    unitCost: z.number().nonnegative().nullable().optional(),
    productName: z.string().optional(),
  })).optional(),
  action: z.enum(['loss', 'purchase', 'adjustment']).optional(),
  fromAgent: z.boolean().optional(),
})

export async function POST(req: Request) {
  const { orgId, userId } = await auth()
  if (!orgId || !userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { success } = await writeRateLimit.limit(userId)
  if (!success) return NextResponse.json({ error: 'Muitas requisições. Tente novamente em instantes.' }, { status: 429 })

  const body = await req.json()
  const parsed = MovementSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 })

  const supabase = await createServerSupabaseClient()

  // Validate stock won't go negative for loss/sale movements
  async function validateStockAvailable(productId: string, qty: number): Promise<string | null> {
    if (qty >= 0) return null // Only check outgoing movements
    const { data: product } = await supabase
      .from('products')
      .select('stock_current, name')
      .eq('id', productId)
      .eq('tenant_id', orgId)
      .single()
    if (!product) return `Produto não encontrado`
    if (product.stock_current + qty < 0) {
      return `Estoque insuficiente para ${product.name}: disponível ${product.stock_current}, solicitado ${Math.abs(qty)}`
    }
    return null
  }

  // Agent bulk movement (has items array)
  if (parsed.data.items && parsed.data.items.length > 0) {
    const movType = parsed.data.action === 'loss' ? 'loss' : 'purchase'
    const sign = movType === 'loss' ? -1 : 1

    const movements = parsed.data.items.map((item) => ({
      tenant_id: orgId,
      product_id: item.productId,
      user_id: userId,
      type: movType,
      quantity: sign * item.quantity,
      unit_cost: item.unitCost ?? null,
      reason: parsed.data.reason ?? null,
    }))

    // Validate stock for loss movements
    if (movType === 'loss') {
      for (const mov of movements) {
        const err = await validateStockAvailable(mov.product_id, mov.quantity)
        if (err) return NextResponse.json({ error: err }, { status: 422 })
      }
    }

    const { error } = await supabase.from('stock_movements').insert(movements)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    if (movType === 'purchase') {
      const totalQty = parsed.data.items.reduce((sum, item) => sum + item.quantity, 0)
      notificationService.createNotification({
        tenantId: orgId,
        type: 'entrada_estoque',
        title: 'Nova entrada de mercadoria',
        message: `${totalQty} item(ns) adicionados ao estoque via assistente`,
        link: '/estoque'
      }).catch(console.error)
    }

    return NextResponse.json({ success: true, count: movements.length }, { status: 201 })
  }

  // Validate stock for single outgoing movement
  if (parsed.data.quantity < 0 || parsed.data.type === 'loss') {
    const qty = parsed.data.type === 'loss' && parsed.data.quantity > 0 ? -parsed.data.quantity : parsed.data.quantity
    const err = await validateStockAvailable(parsed.data.product_id, qty)
    if (err) return NextResponse.json({ error: err }, { status: 422 })
  }

  // Single movement
  const { data, error } = await supabase
    .from('stock_movements')
    .insert({
      tenant_id: orgId,
      product_id: parsed.data.product_id,
      user_id: userId,
      type: parsed.data.type,
      quantity: parsed.data.quantity,
      reason: parsed.data.reason ?? null,
      unit_cost: parsed.data.unit_cost ?? null,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  if (parsed.data.type === 'purchase') {
    notificationService.createNotification({
      tenantId: orgId,
      type: 'entrada_estoque',
      title: 'Nova entrada de mercadoria',
      message: `Entrada de ${parsed.data.quantity} unidade(s) registrada`,
      link: '/estoque'
    }).catch(console.error)
  }

  return NextResponse.json(data, { status: 201 })
}

export async function GET(req: Request) {
  const { orgId } = await auth()
  if (!orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const productId = searchParams.get('product_id') ?? ''
  const limit = Math.min(parseInt(searchParams.get('limit') ?? '50'), 200)
  const page = parseInt(searchParams.get('page') ?? '1')
  const from = (page - 1) * limit

  const supabase = await createServerSupabaseClient()
  let query = supabase
    .from('stock_movements')
    .select('*, products(name, unit)', { count: 'exact' })
    .eq('tenant_id', orgId)
    .order('created_at', { ascending: false })
    .range(from, from + limit - 1)

  if (productId) query = query.eq('product_id', productId)

  const { data, error, count } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ movements: data ?? [], total: count ?? 0, page, limit })
}
