import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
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
  const category = searchParams.get('category') ?? ''
  const page = parseInt(searchParams.get('page') ?? '1')
  const limit = Math.min(parseInt(searchParams.get('limit') ?? '50'), 100)
  const alertsOnly = searchParams.get('alerts') === 'true'
  const from = (page - 1) * limit

  const supabase = await createServerSupabaseClient()

  if (alertsOnly) {
    // Return products where stock_current <= stock_min using raw SQL via RPC
    const { data, error } = await supabase
      .from('products')
      .select('id, name, category, unit, stock_current, stock_min')
      .eq('tenant_id', orgId)
      .eq('active', true)
      .order('stock_current', { ascending: true })

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    // Filter in JS since PostgREST can't compare two columns directly without RPC
    const alerts = (data ?? []).filter((p) => p.stock_current <= p.stock_min)
    return NextResponse.json({ products: alerts, total: alerts.length })
  }

  let query = supabase
    .from('products')
    .select('*', { count: 'exact' })
    .eq('tenant_id', orgId)
    .eq('active', true)
    .order('name')
    .range(from, from + limit - 1)

  if (search) query = query.ilike('name', `%${search}%`)
  if (category) query = query.eq('category', category)

  const { data, error, count } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ products: data ?? [], total: count ?? 0, page, limit })
}

export async function POST(req: Request) {
  const { orgId } = await auth()
  if (!orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const parsed = CreateProductSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 })

  const supabase = await createServerSupabaseClient()
  const { data, error } = await supabase
    .from('products')
    .insert({ ...parsed.data, tenant_id: orgId })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
