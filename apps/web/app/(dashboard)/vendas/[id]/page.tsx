import { auth } from '@clerk/nextjs/server'
import { notFound } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { PageHeader } from '@/components/shared/page-header'
import { Badge } from '@/components/ui/badge'
import { formatCurrency } from '@/lib/utils'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { CancelSaleButton } from '@/components/sales/cancel-sale-button'

export const metadata = { title: 'Venda' }

const PAYMENT_LABELS: Record<string, string> = {
  cash: 'Dinheiro', pix: 'PIX', debit: 'Débito', credit: 'Crédito',
}

const STATUS_VARIANTS: Record<string, 'default' | 'secondary' | 'destructive'> = {
  confirmed: 'default', edited: 'secondary', cancelled: 'destructive',
}

export default async function SaleDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { orgId, orgRole } = await auth()
  if (!orgId) notFound()

  const supabase = await createServerSupabaseClient()
  const { data: sale, error } = await supabase
    .from('sales')
    .select(`*, sale_items(*, products(name, unit))`)
    .eq('id', id)
    .eq('tenant_id', orgId)
    .single()

  if (error || !sale) notFound()

  const canCancel = (orgRole === 'org:admin' || orgRole === 'org:manager') && sale.status === 'confirmed'

  return (
    <div className="space-y-6 max-w-2xl">
      <PageHeader
        title={`Venda · ${formatCurrency(sale.total)}`}
        description={format(new Date(sale.created_at), "dd 'de' MMMM 'de' yyyy 'às' HH:mm", { locale: ptBR })}
        action={canCancel ? <CancelSaleButton saleId={id} /> : undefined}
      />

      <div className="flex items-center gap-3">
        <Badge variant={STATUS_VARIANTS[sale.status] ?? 'secondary'}>
          {sale.status === 'confirmed' ? 'Confirmada' : sale.status === 'cancelled' ? 'Cancelada' : 'Editada'}
        </Badge>
        <Badge variant="secondary">{PAYMENT_LABELS[sale.payment_method] ?? sale.payment_method}</Badge>
      </div>

      {sale.cancel_reason && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-sm font-medium text-red-800">Motivo do cancelamento</p>
          <p className="text-sm text-red-700 mt-1">{sale.cancel_reason}</p>
        </div>
      )}

      <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-slate-600">Produto</th>
              <th className="text-center px-4 py-3 font-medium text-slate-600">Qtd</th>
              <th className="text-right px-4 py-3 font-medium text-slate-600">Preço unit.</th>
              <th className="text-right px-4 py-3 font-medium text-slate-600">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(sale.sale_items as Array<{ id: string; quantity: number; unit_price: number; total: number; products: { name: string; unit: string } }>).map((item) => (
              <tr key={item.id}>
                <td className="px-4 py-3 font-medium text-slate-900">{item.products?.name}</td>
                <td className="px-4 py-3 text-center text-slate-700">{item.quantity} {item.products?.unit}</td>
                <td className="px-4 py-3 text-right text-slate-700">{formatCurrency(item.unit_price)}</td>
                <td className="px-4 py-3 text-right font-medium text-slate-900">{formatCurrency(item.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col items-end gap-1 text-sm">
        <div className="flex justify-between w-48 text-slate-600">
          <span>Subtotal</span>
          <span>{formatCurrency(sale.subtotal)}</span>
        </div>
        {sale.discount > 0 && (
          <div className="flex justify-between w-48 text-emerald-600">
            <span>Desconto</span>
            <span>- {formatCurrency(sale.discount)}</span>
          </div>
        )}
        <div className="flex justify-between w-48 font-bold text-base text-slate-900 pt-1 border-t border-slate-200">
          <span>Total</span>
          <span>{formatCurrency(sale.total)}</span>
        </div>
      </div>
    </div>
  )
}
