import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { z } from 'zod'
import { hasPermission } from '@/lib/auth/permissions'

const CancelSchema = z.object({
  cancel_reason: z.string().min(1).max(500),
})

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { orgId } = await auth()
  if (!orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('sales')
    .select(`
      *,
      sale_items(*, products(name, unit))
    `)
    .eq('id', id)
    .eq('tenant_id', orgId)
    .single()

  if (error || !data) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(data)
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { orgId, userId, orgRole } = await auth()
  if (!orgId || !userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  if (!hasPermission(orgRole ?? 'org:vendor', 'sales:cancel')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { id } = await params
  const body = await req.json()
  const parsed = CancelSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 })

  const supabase = await createServerSupabaseClient()

  // Get the sale to reverse stock
  const { data: sale, error: fetchError } = await supabase
    .from('sales')
    .select('*, sale_items(*)')
    .eq('id', id)
    .eq('tenant_id', orgId)
    .single()

  if (fetchError || !sale) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (sale.status === 'cancelled') return NextResponse.json({ error: 'Venda já cancelada' }, { status: 400 })

  // Update sale status
  const { data, error } = await supabase
    .from('sales')
    .update({
      status: 'cancelled',
      cancel_reason: parsed.data.cancel_reason,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .eq('tenant_id', orgId)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Reverse stock: create positive movements for each item
  const reversals = (sale.sale_items as Array<{ product_id: string; quantity: number }>).map((item) => ({
    tenant_id: orgId,
    product_id: item.product_id,
    user_id: userId,
    type: 'adjustment',
    quantity: item.quantity, // positive = restores stock
    reason: `Cancelamento da venda ${id}`,
    sale_id: id,
  }))

  await supabase.from('stock_movements').insert(reversals)

  return NextResponse.json(data)
}
