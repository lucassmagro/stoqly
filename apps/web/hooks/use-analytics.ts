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

export function useKpis() {
  return useQuery<KpiData>({
    queryKey: ['analytics', 'kpis'],
    queryFn: () => fetchJSON('/api/analytics?type=kpis'),
    staleTime: 60_000,
  })
}

export function useRevenue(days = 30) {
  return useQuery<RevenuePoint[]>({
    queryKey: ['analytics', 'revenue', days],
    queryFn: async () => {
      const data = await fetchJSON<RevenuePoint[]>(`/api/analytics?type=revenue&days=${days}`)
      return Array.isArray(data) ? data : []
    },
    staleTime: 5 * 60_000,
  })
}

export function useTopProducts(limit = 5) {
  return useQuery<TopProduct[]>({
    queryKey: ['analytics', 'top_products', limit],
    queryFn: async () => {
      const data = await fetchJSON<TopProduct[]>(`/api/analytics?type=top_products&period=month&limit=${limit}`)
      return Array.isArray(data) ? data : []
    },
    staleTime: 5 * 60_000,
  })
}

export function useWeekday() {
  return useQuery<WeekdayData[]>({
    queryKey: ['analytics', 'weekday'],
    queryFn: async () => {
      const data = await fetchJSON<WeekdayData[]>('/api/analytics?type=weekday')
      return Array.isArray(data) ? data : []
    },
    staleTime: 60 * 60_000,
  })
}

export function useRecentSales() {
  return useQuery<RecentSale[]>({
    queryKey: ['analytics', 'recent_sales'],
    queryFn: async () => {
      const data = await fetchJSON<RecentSale[]>('/api/analytics?type=recent_sales')
      return Array.isArray(data) ? data : []
    },
    staleTime: 60_000,
  })
}

export function useStockAlerts() {
  return useQuery<StockAlert[]>({
    queryKey: ['stock', 'alerts'],
    queryFn: async () => {
      const data = await fetchJSON<StockAlert[]>('/api/stock/alerts')
      return Array.isArray(data) ? data : []
    },
    staleTime: 60_000,
  })
}
