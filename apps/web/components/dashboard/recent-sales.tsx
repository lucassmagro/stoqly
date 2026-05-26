'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { formatCurrency } from '@/lib/utils'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

interface RecentSale {
  id: string
  total: number
  payment_method: string
  status: string
  items_count: number
  created_at: string
}

interface RecentSalesProps {
  data?: RecentSale[]
  loading?: boolean
}

const PAYMENT_LABELS: Record<string, string> = {
  cash: 'Dinheiro',
  pix: 'PIX',
  debit: 'Débito',
  credit: 'Crédito',
}

const STATUS_VARIANTS: Record<string, 'default' | 'secondary' | 'destructive'> = {
  confirmed: 'default',
  edited: 'secondary',
  cancelled: 'destructive',
}

const STATUS_LABELS: Record<string, string> = {
  confirmed: 'Confirmada',
  edited: 'Editada',
  cancelled: 'Cancelada',
}

export function RecentSales({ data, loading }: RecentSalesProps) {
  if (loading) {
    return (
      <Card className="h-[400px] flex flex-col">
        <CardHeader className="pb-2 shrink-0">
          <Skeleton className="h-5 w-36" />
        </CardHeader>
        <CardContent className="flex-1 overflow-hidden">
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  const isEmpty = !data || data.length === 0

  return (
    <Card className="h-[400px] flex flex-col">
      <CardHeader className="pb-2 shrink-0">
        <CardTitle className="text-sm font-semibold text-slate-700">Últimas vendas</CardTitle>
      </CardHeader>
      <CardContent className="flex-1 overflow-hidden">
        {isEmpty ? (
          <div className="h-full flex items-center justify-center text-sm text-slate-400">
            Nenhuma venda registrada ainda
          </div>
        ) : (
          <ScrollArea className="h-full pr-4">
            <div className="divide-y divide-slate-100">
            {data!.map((sale) => (
              <div key={sale.id} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="text-sm font-medium text-slate-900">{formatCurrency(sale.total)}</p>
                  <p className="text-xs text-slate-500">
                    {PAYMENT_LABELS[sale.payment_method] ?? sale.payment_method} · {sale.items_count} {sale.items_count === 1 ? 'item' : 'itens'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={STATUS_VARIANTS[sale.status] ?? 'secondary'} className="text-xs">
                    {STATUS_LABELS[sale.status] ?? sale.status}
                  </Badge>
                  <span className="text-xs text-slate-400 hidden sm:inline">
                    {format(new Date(sale.created_at), "dd/MM HH:mm", { locale: ptBR })}
                  </span>
                </div>
              </div>
            ))}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  )
}
