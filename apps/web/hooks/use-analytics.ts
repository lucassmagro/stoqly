import { useQuery } from '@tanstack/react-query'

interface KpiData {
  today_revenue: number
  today_revenue_change: number
  month_revenue: number
  month_revenue_change: number
  today_transactions: number
  avg_ticket: number
  avg_ticket_change: number
  stock_alerts_count: number
}

interface RevenuePoint {
  date: string
  total: number
}

interface TopProduct {
  productName: string
  quantity: number
  revenue: number
}

interface WeekdayData {
  weekday: string
  total: number
  transactions: number
}

interface RecentSale {
  id: string
  total: number
  payment_method: string
  status: string
  items_count: number
  created_at: string
}

interface StockAlert {
  id: string
  name: string
  stock_current: number
  stock_min: number
  unit: string
}

async function fetchJSON<T>(url: string): Promise<T> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Fetch failed: ${res.status}`)
  return res.json()
}

// Removidos MOCK_KPIS, MOCK_REVENUE, etc. para priorizar dados reais do banco.
const INITIAL_KPIS: KpiData = {
  today_revenue: 0,
  today_revenue_change: 0,
  month_revenue: 0,
  month_revenue_change: 0,
  today_transactions: 0,
  avg_ticket: 0,
  avg_ticket_change: 0,
  stock_alerts_count: 0
}

export function useKpis() {
  return useQuery<KpiData>({
    queryKey: ['analytics', 'kpis'],
    queryFn: async () => {
      try {
        const data = await fetchJSON<KpiData>('/api/analytics?type=kpis')
        return data || INITIAL_KPIS
      } catch { return INITIAL_KPIS }
    },
    staleTime: 0,
  })
}

export function useRevenue(days = 30) {
  return useQuery<RevenuePoint[]>({
    queryKey: ['analytics', 'revenue', days],
    queryFn: async () => {
      try {
        const data = await fetchJSON<RevenuePoint[]>(`/api/analytics?type=revenue&days=${days}`)
        return Array.isArray(data) ? data : []
      } catch { return [] }
    },
    staleTime: 5 * 60_000,
  })
}

export function useTopProducts(limit = 5) {
  return useQuery<TopProduct[]>({
    queryKey: ['analytics', 'top_products', limit],
    queryFn: async () => {
      try {
        const data = await fetchJSON<TopProduct[]>(`/api/analytics?type=top_products&period=month&limit=${limit}`)
        return Array.isArray(data) ? data : []
      } catch { return [] }
    },
    staleTime: 5 * 60_000,
  })
}

export function useWeekday() {
  return useQuery<WeekdayData[]>({
    queryKey: ['analytics', 'weekday'],
    queryFn: async () => {
      try {
        const data = await fetchJSON<WeekdayData[]>('/api/analytics?type=weekday')
        return Array.isArray(data) ? data : []
      } catch { return [] }
    },
    staleTime: 60 * 60_000,
  })
}

export function useRecentSales() {
  return useQuery<RecentSale[]>({
    queryKey: ['analytics', 'recent_sales'],
    queryFn: async () => {
      try {
        const data = await fetchJSON<RecentSale[]>('/api/analytics?type=recent_sales')
        return Array.isArray(data) ? data : []
      } catch { return [] }
    },
    staleTime: 0,
  })
}

export function useStockAlerts() {
  return useQuery<StockAlert[]>({
    queryKey: ['stock', 'alerts'],
    queryFn: async () => {
      try {
        const data = await fetchJSON<StockAlert[]>('/api/stock/alerts')
        return Array.isArray(data) ? data : []
      } catch { return [] }
    },
    staleTime: 60_000,
  })
}
