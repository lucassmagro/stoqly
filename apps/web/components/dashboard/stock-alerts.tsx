'use client'

import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { AlertTriangle, ArrowRight } from 'lucide-react'
import { cn } from '@/lib/utils'

interface StockAlert {
  id: string
  name: string
  stock_current: number
  stock_min: number
  unit: string
}

interface StockAlertsProps {
  data?: StockAlert[]
  loading?: boolean
}

export function StockAlerts({ data, loading }: StockAlertsProps) {
  if (loading) {
    return (
      <Card className="h-[400px] flex flex-col">
        <CardHeader className="pb-2 shrink-0">
          <Skeleton className="h-5 w-40" />
        </CardHeader>
        <CardContent className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
          ))}
        </CardContent>
      </Card>
    )
  }

  const isEmpty = !data || data.length === 0

  return (
    <Card className={cn("h-[400px] flex flex-col", data && data.length > 0 ? 'border-amber-200 bg-amber-50/30' : '')}>
      <CardHeader className="pb-2 shrink-0">
        <CardTitle className="text-sm font-semibold text-slate-700 flex items-center gap-2">
          {data && data.length > 0 && <AlertTriangle size={15} className="text-amber-500" />}
          Alertas de estoque
          {data && data.length > 0 && (
            <Badge variant="secondary" className="bg-amber-100 text-amber-700 text-xs ml-auto">
              {data.length}
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 overflow-hidden">
        {isEmpty ? (
          <div className="h-full flex flex-col items-center justify-center text-sm text-slate-400 gap-1">
            <span className="text-2xl">✅</span>
            <span>Estoque em dia!</span>
          </div>
        ) : (
          <ScrollArea className="h-full pr-4">
            <div className="space-y-2 mb-3">
              {data!.slice(0, 5).map((product) => (
                <div key={product.id} className="flex items-center justify-between">
                  <span className="text-sm text-slate-700 truncate max-w-[60%]">{product.name}</span>
                  <Badge
                    variant="secondary"
                    className={
                      product.stock_current === 0
                        ? 'bg-red-100 text-red-700'
                        : 'bg-amber-100 text-amber-700'
                    }
                  >
                    {product.stock_current === 0
                      ? 'Esgotado'
                      : `${product.stock_current} ${product.unit}`}
                  </Badge>
                </div>
              ))}
            </div>
            {data!.length > 5 && (
              <Link
                href="/estoque?filter=alerts"
                className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 cursor-pointer mt-2"
              >
                Ver todos ({data!.length}) <ArrowRight size={12} />
              </Link>
            )}
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  )
}
