import { auth } from '@clerk/nextjs/server'
import { notFound } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { PageHeader } from '@/components/shared/page-header'
import { ProductForm } from '@/components/products/product-form'
import { Badge } from '@/components/ui/badge'
import { formatCurrency } from '@/lib/utils'
import { BUSINESS_TEMPLATES } from '@/lib/onboarding/templates'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

import { DeleteProductButton } from '@/components/products/delete-product-button'

export const metadata = { title: 'Produto' }

interface StockMovement {
  id: string
  type: string
  quantity: number
  reason: string | null
  created_at: string
}

const MOVEMENT_LABELS: Record<string, string> = {
  purchase: 'Entrada',
  sale: 'Venda',
  loss: 'Baixa/Perda',
  adjustment: 'Ajuste',
}

export default async function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { orgId } = await auth()
  if (!orgId) notFound()

  const supabase = await createServerSupabaseClient()

  const [productRes, movementsRes, tenantRes] = await Promise.all([
    supabase.from('products').select('*').eq('id', id).eq('tenant_id', orgId).single(),
    supabase.from('stock_movements').select('*').eq('product_id', id).eq('tenant_id', orgId)
      .order('created_at', { ascending: false }).limit(30),
    supabase.from('tenants').select('custom_categories, custom_units, business_type').eq('id', orgId).single(),
  ])

  if (productRes.error || !productRes.data) notFound()

  const product = productRes.data
  const movements: StockMovement[] = (movementsRes.data ?? []) as StockMovement[]
  const tenant = tenantRes.data

  const categories = tenant?.custom_categories?.length
    ? tenant.custom_categories
    : BUSINESS_TEMPLATES[tenant?.business_type as keyof typeof BUSINESS_TEMPLATES]?.categories ?? ['Geral']
  const units = tenant?.custom_units?.length
    ? tenant.custom_units
    : BUSINESS_TEMPLATES[tenant?.business_type as keyof typeof BUSINESS_TEMPLATES]?.units ?? ['un']

  return (
    <div className="space-y-8">
      <PageHeader 
        title={product.name} 
        description={`${product.category} · ${product.unit}`} 
        action={<DeleteProductButton productId={product.id} productName={product.name} />}
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Preço de venda', value: formatCurrency(product.sell_price) },
          { label: 'Custo', value: product.cost_price ? formatCurrency(product.cost_price) : '—' },
          { label: 'Em estoque', value: `${product.stock_current} ${product.unit}` },
          { label: 'Estoque mínimo', value: `${product.stock_min} ${product.unit}` },
        ].map(({ label, value }) => (
          <div key={label} className="bg-white rounded-lg border border-slate-200 p-4">
            <p className="text-xs text-slate-500 mb-1">{label}</p>
            <p className="text-lg font-semibold text-slate-900">{value}</p>
          </div>
        ))}
      </div>

      <ProductForm
        defaultValues={{
          name: product.name,
          category: product.category,
          unit: product.unit,
          sell_price: product.sell_price,
          cost_price: product.cost_price ?? undefined,
          stock_current: product.stock_current,
          stock_min: product.stock_min,
        }}
        productId={product.id}
        categories={categories}
        units={units}
      />

      {movements.length > 0 && (
        <div>
          <h2 className="text-base font-semibold text-slate-900 mb-3">Histórico de movimentações</h2>
          <div className="rounded-lg border border-slate-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="text-left px-4 py-2.5 font-medium text-slate-600">Tipo</th>
                  <th className="text-right px-4 py-2.5 font-medium text-slate-600">Qtd</th>
                  <th className="text-left px-4 py-2.5 font-medium text-slate-600">Motivo</th>
                  <th className="text-right px-4 py-2.5 font-medium text-slate-600">Data</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {movements.map((m) => (
                  <tr key={m.id}>
                    <td className="px-4 py-3">
                      <Badge variant="secondary" className="text-xs font-normal">
                        {MOVEMENT_LABELS[m.type] ?? m.type}
                      </Badge>
                    </td>
                    <td className={`px-4 py-3 text-right font-medium ${m.quantity > 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                      {m.quantity > 0 ? '+' : ''}{m.quantity}
                    </td>
                    <td className="px-4 py-3 text-slate-500">{m.reason ?? '—'}</td>
                    <td className="px-4 py-3 text-right text-slate-500">
                      {format(new Date(m.created_at), 'dd/MM/yy HH:mm', { locale: ptBR })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
