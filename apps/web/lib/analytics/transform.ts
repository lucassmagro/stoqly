/**
 * lib/analytics/transform.ts
 * ─────────────────────────────────────────────────────────────────────────────
 * Camada de normalização entre as RPCs do Supabase e os tipos do frontend.
 *
 * As RPCs retornam snake_case e nomes legados; os componentes React esperam
 * campos específicos documentados abaixo. Estas funções são PURAS (sem I/O),
 * fáceis de testar com Vitest e desacopladas de qualquer banco de dados.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { percentChange } from '@/lib/utils'

// ─── Tipos brutos vindos das RPCs ────────────────────────────────────────────

export interface RawKpiData {
  revenue_today: number
  revenue_yesterday: number
  revenue_month: number
  revenue_prev_month: number
  sales_today: number
  sales_yesterday: number
  avg_ticket_today: number
  stock_alerts_count: number
}

export interface RawRevenuePoint {
  date: string        // DATE do PostgreSQL — "2025-05-01"
  revenue: number
  sales_count: number
}

export interface RawTopProduct {
  product_id: string
  product_name: string
  category: string
  total_qty: number
  total_revenue: number
}

export interface RawWeekdayData {
  weekday: number       // 0=domingo … 6=sábado
  weekday_name: string  // "Dom", "Seg", …
  avg_revenue: number
  avg_sales: number
}

// ─── Tipos esperados pelos componentes ────────────────────────────────────────

export interface KpiData {
  today_revenue: number
  today_revenue_change: number
  month_revenue: number
  month_revenue_change: number
  today_transactions: number
  avg_ticket: number
  avg_ticket_change: number
  stock_alerts_count: number
}

export interface RevenuePoint {
  date: string
  total: number
}

export interface TopProduct {
  productName: string
  quantity: number
  revenue: number
}

export interface WeekdayData {
  weekday: string   // Nome curto exibido no eixo X
  total: number
  transactions: number
}

// ─── Funções de transformação ─────────────────────────────────────────────────

/**
 * Transforma os dados brutos dos KPIs da RPC `get_dashboard_kpis`
 * para o formato consumido pelos KpiCard do dashboard.
 *
 * Campos de variação (change) são calculados aqui como diferença percentual
 * entre o período atual e o anterior.
 */
export function transformKpis(raw: RawKpiData): KpiData {
  const revenue_today = raw.revenue_today ?? 0
  const revenue_yesterday = raw.revenue_yesterday ?? 0
  const revenue_month = raw.revenue_month ?? 0
  const revenue_prev_month = raw.revenue_prev_month ?? 0
  const sales_today = raw.sales_today ?? 0
  const avg_ticket_today = raw.avg_ticket_today ?? 0
  const stock_alerts_count = raw.stock_alerts_count ?? 0

  return {
    today_revenue:        revenue_today,
    today_revenue_change: percentChange(revenue_today, revenue_yesterday),

    month_revenue:        revenue_month,
    month_revenue_change: percentChange(revenue_month, revenue_prev_month),

    today_transactions:   Number(sales_today),

    avg_ticket:           avg_ticket_today,
    avg_ticket_change:    0,

    stock_alerts_count:   Number(stock_alerts_count),
  }
}

/**
 * Normaliza o array de pontos do gráfico de faturamento.
 * RPC retorna `revenue`; o componente RevenueChart espera `total`.
 */
export function transformRevenue(raw: RawRevenuePoint[]): RevenuePoint[] {
  if (!Array.isArray(raw)) return []
  return raw.map((point) => ({
    date:  String(point.date),
    total: Number(point.revenue),
  }))
}

/**
 * Normaliza o array de top produtos.
 * RPC retorna snake_case (`product_name`, `total_qty`, `total_revenue`);
 * o componente TopProducts espera camelCase (`productName`, `quantity`, `revenue`).
 */
export function transformTopProducts(raw: RawTopProduct[]): TopProduct[] {
  if (!Array.isArray(raw)) return []
  return raw.map((p) => ({
    productName: String(p.product_name),
    quantity:    Number(p.total_qty),
    revenue:     Number(p.total_revenue),
  }))
}

/**
 * Normaliza os dados de vendas por dia da semana.
 * RPC retorna `weekday_name`, `avg_revenue`, `avg_sales`;
 * o componente WeekdayChart espera `weekday`, `total`, `transactions`.
 */
export function transformWeekday(raw: RawWeekdayData[]): WeekdayData[] {
  if (!Array.isArray(raw)) return []

  // Ordenar por dia da semana (0=Dom … 6=Sáb) e exibir Seg-Dom
  const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0]
  const sorted = [...raw].sort(
    (a, b) => DAY_ORDER.indexOf(a.weekday) - DAY_ORDER.indexOf(b.weekday)
  )

  return sorted.map((d) => ({
    weekday:      String(d.weekday_name),
    total:        Number(d.avg_revenue),
    transactions: Number(d.avg_sales),
  }))
}

/**
 * Converte string de período ('month' | 'week' | 'year') para número de dias.
 * Usada para adaptar `p_period` (string) → `p_period_days` (integer) na RPC.
 */
export function periodToDays(period: string): number {
  switch (period) {
    case 'week':  return 7
    case 'year':  return 365
    case 'month':
    default:      return 30
  }
}
