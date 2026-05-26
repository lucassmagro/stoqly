'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCurrency } from '@/lib/utils'

interface TopProduct {
  productName: string
  quantity: number
  revenue: number
}

interface TopProductsProps {
  data?: TopProduct[]
  loading?: boolean
}

export function TopProducts({ data, loading }: TopProductsProps) {
  if (loading) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <Skeleton className="h-5 w-40" />
        </CardHeader>
        <CardContent className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="space-y-1">
              <div className="flex justify-between">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-4 w-20" />
              </div>
              <Skeleton className="h-2 w-full rounded-full" />
            </div>
          ))}
        </CardContent>
      </Card>
    )
  }

  const isEmpty = !data || data.length === 0
  const maxRevenue = data ? Math.max(...data.map((p) => p.revenue), 1) : 1

  return (
    <Card className="h-[400px] flex flex-col">
      <CardHeader className="pb-2 shrink-0">
        <CardTitle className="text-sm font-semibold text-slate-700">Produtos mais vendidos (mês)</CardTitle>
      </CardHeader>
      <CardContent className="flex-1 overflow-hidden">
        {isEmpty ? (
          <div className="h-40 flex items-center justify-center text-sm text-slate-400">
            Nenhuma venda registrada no mês
          </div>
        ) : (
          <div className="space-y-3">
            {data!.map((product, idx) => (
              <div key={idx}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-slate-700 truncate max-w-[60%]">{product.productName}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs text-slate-500">{product.quantity}×</span>
                    <span className="text-sm font-medium text-slate-900">{formatCurrency(product.revenue)}</span>
                  </div>
                </div>
                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 rounded-full transition-all duration-500"
                    style={{ width: `${(product.revenue / maxRevenue) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
