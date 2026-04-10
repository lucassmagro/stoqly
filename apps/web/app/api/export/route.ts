import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'

/**
 * GET /api/export?type=products|sales
 * Exporta dados em CSV. Disponível apenas para planos Pro e Business.
 */
export async function GET(req: Request) {
  const { orgId } = await auth()
  if (!orgId) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const type = searchParams.get('type')

  if (type !== 'products' && type !== 'sales') {
    return NextResponse.json(
      { error: 'Parâmetro "type" inválido. Use "products" ou "sales".' },
      { status: 400 }
    )
  }

  const supabase = await createServerSupabaseClient()

  // Verificar plano do tenant
  const { data: tenant, error: tenantError } = await supabase
    .from('tenants')
    .select('plan')
    .eq('id', orgId)
    .single()

  if (tenantError || !tenant) {
    return NextResponse.json({ error: 'Tenant não encontrado' }, { status: 404 })
  }

  if (tenant.plan === 'starter') {
    return NextResponse.json(
      { error: 'Exportação de dados disponível nos planos Pro e Business.' },
      { status: 403 }
    )
  }

  if (type === 'products') {
    return exportProducts(supabase, orgId)
  }

  return exportSales(supabase, orgId)
}

function escapeCsvField(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`
  }
  return value
}

function toCsvRow(fields: string[]): string {
  return fields.map(escapeCsvField).join(',')
}

async function exportProducts(
  supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>,
  orgId: string
) {
  const { data, error } = await supabase
    .from('products')
    .select('name, category, unit, sell_price, cost_price, stock_current, stock_min')
    .eq('tenant_id', orgId)
    .eq('active', true)
    .order('name')

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const headers = ['Nome', 'Categoria', 'Unidade', 'Preco Venda', 'Custo', 'Estoque Atual', 'Estoque Minimo']
  const rows = (data ?? []).map((p) =>
    toCsvRow([
      p.name,
      p.category,
      p.unit,
      p.sell_price?.toString() ?? '0',
      p.cost_price?.toString() ?? '',
      p.stock_current?.toString() ?? '0',
      p.stock_min?.toString() ?? '0',
    ])
  )

  const csv = [toCsvRow(headers), ...rows].join('\n')

  return new Response(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="produtos.csv"',
    },
  })
}

async function exportSales(
  supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>,
  orgId: string
) {
  const { data, error } = await supabase
    .from('sales')
    .select('created_at, total, subtotal, discount, payment_method, status, channel')
    .eq('tenant_id', orgId)
    .order('created_at', { ascending: false })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const paymentLabels: Record<string, string> = {
    cash: 'Dinheiro',
    pix: 'PIX',
    debit: 'Débito',
    credit: 'Crédito',
  }

  const statusLabels: Record<string, string> = {
    confirmed: 'Confirmada',
    cancelled: 'Cancelada',
    edited: 'Editada',
  }

  const channelLabels: Record<string, string> = {
    counter: 'Balcão',
    agent: 'Agente IA',
    whatsapp: 'WhatsApp',
    ifood: 'iFood',
  }

  const headers = ['Data', 'Total', 'Subtotal', 'Desconto', 'Pagamento', 'Status', 'Canal']
  const rows = (data ?? []).map((s) =>
    toCsvRow([
      new Date(s.created_at).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }),
      s.total?.toString() ?? '0',
      s.subtotal?.toString() ?? '0',
      s.discount?.toString() ?? '0',
      paymentLabels[s.payment_method] ?? s.payment_method,
      statusLabels[s.status] ?? s.status,
      channelLabels[s.channel] ?? s.channel,
    ])
  )

  const csv = [toCsvRow(headers), ...rows].join('\n')

  return new Response(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="vendas.csv"',
    },
  })
}
