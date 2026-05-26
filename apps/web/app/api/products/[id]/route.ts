/**
 * @dev-fallback TEMPORÁRIO — Este arquivo usa LocalDB quando Supabase está inacessível.
 * Para voltar ao banco real, atualize NEXT_PUBLIC_SUPABASE_URL no .env.local.
 */
import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { LocalDB } from '@/lib/local-db'
import { z } from 'zod'

const UpdateProductSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  category: z.string().min(1).optional(),
  unit: z.string().min(1).optional(),
  cost_price: z.number().nonnegative().nullable().optional(),
  sell_price: z.number().positive().optional(),
  stock_current: z.number().int().nonnegative().optional(),
  stock_min: z.number().int().nonnegative().optional(),
  stock_max: z.number().int().positive().nullable().optional(),
  barcode: z.string().nullable().optional(),
})

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { orgId } = await auth()
  if (!orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params

  // Tenta Supabase; se falhar, usa LocalDB (fallback dev)
  try {
    const supabase = await createServerSupabaseClient()
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('id', id)
      .eq('tenant_id', orgId)
      .eq('active', true)
      .single()

    if (error) throw error
    if (!data) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json(data)
  } catch {
    // @dev-fallback: Supabase inacessível → LocalDB
    const product = LocalDB.getProductById(id, orgId)
    if (!product) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json(product)
  }
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { orgId } = await auth()
  if (!orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const body = await req.json()
  const parsed = UpdateProductSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 })

  // Tenta Supabase; se falhar, usa LocalDB (fallback dev)
  try {
    const supabase = await createServerSupabaseClient()
    const { data, error } = await supabase
      .from('products')
      .update({ ...parsed.data, updated_at: new Date().toISOString() })
      .eq('id', id)
      .eq('tenant_id', orgId)
      .select()
      .single()

    if (error) throw error
    return NextResponse.json(data)
  } catch {
    // @dev-fallback: Supabase inacessível → LocalDB
    const updated = LocalDB.updateProduct(id, orgId, parsed.data)
    if (!updated) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json(updated)
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { orgId } = await auth()
  if (!orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params

  // Tenta Supabase; se falhar, usa LocalDB (fallback dev)
  try {
    const supabase = await createServerSupabaseClient()
    const { error } = await supabase
      .from('products')
      .update({ active: false, updated_at: new Date().toISOString() })
      .eq('id', id)
      .eq('tenant_id', orgId)

    if (error) throw error
    return new NextResponse(null, { status: 204 })
  } catch {
    // @dev-fallback: Supabase inacessível → LocalDB
    const ok = LocalDB.deleteProduct(id, orgId)
    if (!ok) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return new NextResponse(null, { status: 204 })
  }
}
