'use client'

import { KpiCard } from '@/components/dashboard/kpi-card'
import { RevenueChart } from '@/components/dashboard/revenue-chart'
import { TopProducts } from '@/components/dashboard/top-products'
import { WeekdayChart } from '@/components/dashboard/weekday-chart'
import { RecentSales } from '@/components/dashboard/recent-sales'
import { StockAlerts } from '@/components/dashboard/stock-alerts'
import { DollarSign, ShoppingCart, TrendingUp, Package } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import { useKpis, useRevenue, useTopProducts, useWeekday, useRecentSales, useStockAlerts } from '@/hooks/use-analytics'

export default function DashboardPage() {
  const { data: kpis, isLoading: kpisLoading } = useKpis()
  const { data: revenue = [], isLoading: revenueLoading } = useRevenue()
  const { data: topProducts = [], isLoading: topLoading } = useTopProducts(5)
  const { data: weekday = [], isLoading: weekdayLoading } = useWeekday()
  const { data: recentSales = [], isLoading: salesLoading } = useRecentSales()
  const { data: stockAlerts = [], isLoading: alertsLoading } = useStockAlerts()

  const loading = kpisLoading

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Dashboard</h1>
        <p className="text-sm text-slate-500 mt-0.5">Visao geral do seu negocio</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Vendas hoje"
          value={kpis ? formatCurrency(kpis.today_revenue) : '\u2014'}
          change={kpis?.today_revenue_change}
          changeLabel="vs ontem"
          icon={<DollarSign size={18} />}
          accent="blue"
          loading={loading}
        />
        <KpiCard
          title="Vendas no mes"
          value={kpis ? formatCurrency(kpis.month_revenue) : '\u2014'}
          change={kpis?.month_revenue_change}
          changeLabel="vs mes ant."
          icon={<TrendingUp size={18} />}
          accent="emerald"
          loading={loading}
        />
        <KpiCard
          title="Transacoes hoje"
          value={kpis ? String(kpis.today_transactions) : '\u2014'}
          icon={<ShoppingCart size={18} />}
          accent="blue"
          loading={loading}
        />
        <KpiCard
          title="Ticket medio"
          value={kpis ? formatCurrency(kpis.avg_ticket) : '\u2014'}
          change={kpis?.avg_ticket_change}
          changeLabel="vs mes ant."
          icon={<Package size={18} />}
          accent={kpis && kpis.stock_alerts_count > 0 ? 'amber' : 'blue'}
          loading={loading}
        />
      </div>

      {/* Grafico de faturamento */}
      <RevenueChart data={revenue} loading={revenueLoading} />

      {/* Middle row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <TopProducts data={topProducts} loading={topLoading} />
        <WeekdayChart data={weekday} loading={weekdayLoading} />
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <RecentSales data={recentSales} loading={salesLoading} />
        </div>
        <StockAlerts data={stockAlerts} loading={alertsLoading} />
      </div>
    </div>
  )
}
