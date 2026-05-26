/**
 * @dev-fallback TEMPORÁRIO — Este arquivo usa LocalDB quando Supabase está inacessível.
 * Para voltar ao banco real, atualize NEXT_PUBLIC_SUPABASE_URL no .env.local.
 */
import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { LocalDB } from '@/lib/local-db'
import { z } from 'zod'

const CreateProductSchema = z.object({
  name: z.string().min(1).max(120),
  category: z.string().min(1),
  unit: z.string().min(1),
  cost_price: z.number().nonnegative().nullable().optional(),
  sell_price: z.number().positive(),
  stock_current: z.number().int().default(0),
  stock_min: z.number().int().nonnegative().default(0),
  stock_max: z.number().int().positive().nullable().optional(),
  barcode: z.string().nullable().optional(),
})

export async function GET(req: Request) {
  const { orgId } = await auth()
  if (!orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const search = searchParams.get('search') ?? ''
  const page = parseInt(searchParams.get('page') ?? '1')
  const limit = Math.min(parseInt(searchParams.get('limit') ?? '50'), 100)
  const alertsOnly = searchParams.get('alerts') === 'true'

  // Tenta Supabase; se falhar, usa LocalDB (fallback dev)
  try {
    const supabase = await createServerSupabaseClient()

    if (alertsOnly) {
      const { data, error } = await supabase
        .from('products')
        .select('id, name, category, unit, stock_current, stock_min')
        .eq('tenant_id', orgId)
        .eq('active', true)
        .order('stock_current', { ascending: true })

      if (error) throw error

      const alerts = (data ?? []).filter((p) => p.stock_current <= p.stock_min)
      return NextResponse.json({ products: alerts, total: alerts.length })
    }

    let query = supabase
      .from('products')
      .select('*', { count: 'exact' })
      .eq('tenant_id', orgId)
      .eq('active', true)
      .order('name')
      .range((page - 1) * limit, page * limit - 1)

    if (search) query = query.ilike('name', `%${search}%`)

    const { data, error, count } = await query
    if (error) throw error

    return NextResponse.json({ products: data ?? [], total: count ?? 0, page, limit })
  } catch {
    // @dev-fallback: Supabase inacessível → LocalDB
    const result = LocalDB.getProducts(orgId, { search, page, limit, alertsOnly })
    return NextResponse.json(result)
  }
}

export async function POST(req: Request) {
  const { orgId } = await auth()
  if (!orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const parsed = CreateProductSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 })

  // Tenta Supabase; se falhar, usa LocalDB (fallback dev)
  try {
    const supabase = await createServerSupabaseClient()
    const { data, error } = await supabase
      .from('products')
      .insert({ ...parsed.data, tenant_id: orgId })
      .select()
      .single()

    if (error) throw error
    return NextResponse.json(data, { status: 201 })
  } catch {
    // @dev-fallback: Supabase inacessível → LocalDB
    const product = LocalDB.createProduct({
      ...parsed.data,
      tenant_id: orgId,
      cost_price: parsed.data.cost_price ?? null,
      stock_max: parsed.data.stock_max ?? null,
      barcode: parsed.data.barcode ?? null,
      active: true,
    })
    return NextResponse.json(product, { status: 201 })
  }
}
