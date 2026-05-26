/**
 * @dev-fallback TEMPORÁRIO — Este arquivo usa LocalDB quando Supabase está inacessível.
 * Para voltar ao banco real, atualize NEXT_PUBLIC_SUPABASE_URL no .env.local.
 */
import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { LocalDB } from '@/lib/local-db'
import { z } from 'zod'
import { ifood } from '@/lib/integrations/ifood'
import { invalidateAnalyticsCache } from '@/lib/redis/cache'
import { notificationService } from '@/lib/notifications'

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
  const status = searchParams.get('status') ?? ''
  const dateFrom = searchParams.get('from') ?? ''
  const dateTo = searchParams.get('to') ?? ''

  // Tenta Supabase; se falhar, usa LocalDB (fallback dev)
  try {
    const supabase = await createServerSupabaseClient()

    let query = supabase
      .from('sales')
      .select(`
        id, total, subtotal, discount, payment_method, status, channel, created_at,
        sale_items(id, quantity, unit_price, total, product_id, products(name))
      `, { count: 'exact' })
      .eq('tenant_id', orgId)
      .order('created_at', { ascending: false })
      .range((page - 1) * limit, page * limit - 1)

    if (status) query = query.eq('status', status)
    if (dateFrom) query = query.gte('created_at', dateFrom)
    if (dateTo) query = query.lte('created_at', dateTo)

    const { data, error, count } = await query
    if (error) throw error

    return NextResponse.json({ sales: data ?? [], total: count ?? 0, page, limit })
  } catch {
    // @dev-fallback: Supabase inacessível → LocalDB
    const result = LocalDB.getSales(orgId, { page, limit, status })
    return NextResponse.json(result)
  }
}

export async function POST(req: Request) {
  const { orgId, userId } = await auth()
  if (!orgId || !userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const parsed = CreateSaleSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 })

  const { items, payment_method, discount, channel } = parsed.data
  const subtotal = items.reduce((sum, item) => sum + item.unit_price * item.quantity, 0)

  if (discount > subtotal) {
    return NextResponse.json({ error: 'Desconto não pode ser maior que o subtotal' }, { status: 422 })
  }

  const total = subtotal - discount

  // Tenta Supabase; se falhar, usa LocalDB (fallback dev)
  try {
    const supabase = await createServerSupabaseClient()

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

    if (saleError) throw saleError

    const saleItems = items.map((item) => ({
      sale_id: saleData.id,
      product_id: item.product_id,
      quantity: item.quantity,
      unit_price: item.unit_price,
      total: item.unit_price * item.quantity,
    }))

    const { error: itemsError } = await supabase.from('sale_items').insert(saleItems)
    if (itemsError) {
      await supabase.from('sales').delete().eq('id', saleData.id)
      throw itemsError
    }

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
      await supabase.from('sale_items').delete().eq('sale_id', saleData.id)
      await supabase.from('sales').delete().eq('id', saleData.id)
      throw movError
    }

    // Trigger de Integração iFood (Assíncrono)
    for (const item of items) {
      const { data: product } = await supabase.from('products').select('id, name, stock_current, stock_min').eq('id', item.product_id).single()
      if (product) {
        if (product.stock_current <= 0) {
          ifood.pauseProduct(product.id).catch(console.error)
          notificationService.createNotification({
            tenantId: orgId,
            type: 'produto_zerado',
            title: `Produto sem estoque: ${product.name}`,
            message: `${product.name} está sem estoque e foi pausado no iFood`,
            link: '/estoque'
          }).catch(console.error)
        } else {
          ifood.syncProductStock(product.id, product.stock_current).catch(console.error)
          
          if (product.stock_current <= product.stock_min) {
            notificationService.createNotification({
              tenantId: orgId,
              type: 'estoque_critico',
              title: `Estoque crítico: ${product.name}`,
              message: `Restam apenas ${product.stock_current} unidades (mínimo: ${product.stock_min})`,
              link: '/estoque'
            }).catch(console.error)
          }
        }
      }
    }

    // Notificação de venda realizada
    notificationService.createNotification({
      tenantId: orgId,
      type: 'venda_realizada',
      title: 'Nova venda registrada',
      message: `Venda de R$ ${total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} finalizada — ${items.length} item(ns)`,
      link: '/vendas'
    }).catch(console.error)
    
    // Invalida cache de analytics (Dashboard)
    await invalidateAnalyticsCache(orgId)

    return NextResponse.json(saleData, { status: 201 })
  } catch {
    // @dev-fallback: Se Supabase falhar, registra no LocalDB
    const sale = LocalDB.createSale(
      { tenant_id: orgId, user_id: userId, ...body },
      body.items
    )

    // Trigger de Integração iFood (Assíncrono)
    for (const item of body.items) {
      const product = LocalDB.getProductById(item.product_id, orgId)
      if (product) {
        if (product.stock_current <= 0) {
          ifood.pauseProduct(product.id).catch(console.error)
          notificationService.createNotification({
            tenantId: orgId,
            type: 'produto_zerado',
            title: `Produto sem estoque: ${product.name}`,
            message: `${product.name} está sem estoque e foi pausado no iFood`,
            link: '/estoque'
          }).catch(console.error)
        } else {
          ifood.syncProductStock(product.id, product.stock_current).catch(console.error)

          if (product.stock_current <= product.stock_min) {
            notificationService.createNotification({
              tenantId: orgId,
              type: 'estoque_critico',
              title: `Estoque crítico: ${product.name}`,
              message: `Restam apenas ${product.stock_current} unidades (mínimo: ${product.stock_min})`,
              link: '/estoque'
            }).catch(console.error)
          }
        }
      }
    }

    // Notificação de venda realizada
    notificationService.createNotification({
      tenantId: orgId,
      type: 'venda_realizada',
      title: 'Nova venda registrada',
      message: `Venda de R$ ${total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} finalizada — ${body.items.length} item(ns)`,
      link: '/vendas'
    }).catch(console.error)

    // Invalida cache de analytics (Dashboard)
    await invalidateAnalyticsCache(orgId)

    return NextResponse.json(sale, { status: 201 })
  }
}
