'use client'

import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { PageHeader } from '@/components/shared/page-header'
import { KpiCard } from '@/components/dashboard/kpi-card'
import { RevenueChart } from '@/components/dashboard/revenue-chart'
import { TopProducts } from '@/components/dashboard/top-products'
import { WeekdayChart } from '@/components/dashboard/weekday-chart'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { DollarSign, TrendingUp, ShoppingCart, Tag, CreditCard, Banknote, Smartphone, CircleDollarSign } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import { useKpis, useRevenue, useTopProducts, useWeekday } from '@/hooks/use-analytics'

const PAYMENT_LABELS: Record<string, { label: string; icon: React.ReactNode }> = {
  pix: { label: 'PIX', icon: <Smartphone size={16} /> },
  cash: { label: 'Dinheiro', icon: <Banknote size={16} /> },
  credit: { label: 'Crédito', icon: <CreditCard size={16} /> },
  debit: { label: 'Débito', icon: <CircleDollarSign size={16} /> },
}

interface PaymentBreakdown {
  payment_method: string
  total: number
  count: number
}

export default function FinanceiroPage() {
  const { data: kpis, isLoading: kpisLoading } = useKpis()
  const { data: revenue = [], isLoading: revenueLoading } = useRevenue(30)
  const { data: topProducts = [], isLoading: topLoading } = useTopProducts(10)
  const { data: weekday = [], isLoading: weekdayLoading } = useWeekday()
  const [period, setPeriod] = useState<'7' | '30' | '90'>('30')

  const { data: recentSalesRaw = [], isLoading: salesLoading } = useQuery<Array<{ payment_method: string; total: number }>>({
    queryKey: ['analytics', 'recent_sales'],
    queryFn: async () => {
      const res = await fetch('/api/analytics?type=recent_sales')
      const data = await res.json()
      return Array.isArray(data) ? data : []
    },
    staleTime: 60_000,
  })

  const paymentBreakdown = useMemo<PaymentBreakdown[]>(() => {
    const grouped: Record<string, { total: number; count: number }> = {}
    for (const sale of recentSalesRaw) {
      const method = sale.payment_method || 'other'
      if (!grouped[method]) grouped[method] = { total: 0, count: 0 }
      grouped[method].total += Number(sale.total)
      grouped[method].count += 1
    }
    return Object.entries(grouped)
      .map(([payment_method, v]) => ({ payment_method, ...v }))
      .sort((a, b) => b.total - a.total)
  }, [recentSalesRaw])

  const totalPayments = paymentBreakdown.reduce((sum, p) => sum + p.total, 0)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Financeiro"
        description="Análise financeira detalhada do seu negócio"
        action={
          <div className="flex gap-1">
            {(['7', '30', '90'] as const).map((p) => (
              <Button
                key={p}
                variant={period === p ? 'default' : 'outline'}
                size="sm"
                onClick={() => setPeriod(p)}
              >
                {p === '7' ? '7 dias' : p === '30' ? '30 dias' : '90 dias'}
              </Button>
            ))}
          </div>
        }
      />

      {/* KPIs financeiros */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Receita hoje"
          value={kpis ? formatCurrency(kpis.today_revenue) : '\u2014'}
          change={kpis?.today_revenue_change}
          changeLabel="vs ontem"
          icon={<DollarSign size={18} />}
          accent="blue"
          loading={kpisLoading}
        />
        <KpiCard
          title="Receita do mês"
          value={kpis ? formatCurrency(kpis.month_revenue) : '\u2014'}
          change={kpis?.month_revenue_change}
          changeLabel="vs mês ant."
          icon={<TrendingUp size={18} />}
          accent="emerald"
          loading={kpisLoading}
        />
        <KpiCard
          title="Transações hoje"
          value={kpis ? String(kpis.today_transactions) : '\u2014'}
          icon={<ShoppingCart size={18} />}
          accent="blue"
          loading={kpisLoading}
        />
        <KpiCard
          title="Ticket médio"
          value={kpis ? formatCurrency(kpis.avg_ticket) : '\u2014'}
          change={kpis?.avg_ticket_change}
          changeLabel="vs mês ant."
          icon={<Tag size={18} />}
          accent="blue"
          loading={kpisLoading}
        />
      </div>

      {/* Receita por forma de pagamento */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Receita por forma de pagamento</CardTitle>
        </CardHeader>
        <CardContent>
          {salesLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-3 flex-1 rounded-full" />
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-5 w-14 rounded-md" />
                </div>
              ))}
            </div>
          ) : paymentBreakdown.length === 0 ? (
            <p className="text-sm text-slate-500">Nenhuma venda no período</p>
          ) : (
            <div className="space-y-3">
              {paymentBreakdown.map((p) => {
                const pct = totalPayments > 0 ? (p.total / totalPayments) * 100 : 0
                const info = PAYMENT_LABELS[p.payment_method] ?? { label: p.payment_method, icon: <CreditCard size={16} /> }
                return (
                  <div key={p.payment_method} className="flex items-center gap-3">
                    <div className="flex items-center gap-2 w-28 text-sm text-slate-700">
                      {info.icon}
                      <span>{info.label}</span>
                    </div>
                    <div className="flex-1 bg-slate-100 rounded-full h-3 overflow-hidden">
                      <div
                        className="h-full bg-blue-500 rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="text-sm font-medium text-slate-900 w-24 text-right">
                      {formatCurrency(p.total)}
                    </div>
                    <Badge variant="secondary" className="text-xs w-14 justify-center">
                      {pct.toFixed(0)}%
                    </Badge>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Gráfico de faturamento */}
      <RevenueChart data={revenue} loading={revenueLoading} />

      {/* Análises detalhadas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <TopProducts data={topProducts} loading={topLoading} />
        <WeekdayChart data={weekday} loading={weekdayLoading} />
      </div>
    </div>
  )
}
