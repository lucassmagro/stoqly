import { formatCurrency } from '@/lib/utils'

export interface ProfitabilityData {
  revenue: number
  cost: number
  profit: number
  margin: number
  products: ProductProfitability[]
}

export interface ProductProfitability {
  id: string
  name: string
  quantity: number
  revenue: number
  cost: number
  profit: number
  margin: number
  hasCost: boolean
}

export function calculateProfitability(items: any[], products: any[]): ProfitabilityData {
  const productMap = new Map(products.map(p => [p.id, p]))
  const stats = new Map<string, ProductProfitability>()

  let totalRevenue = 0
  let totalCost = 0

  for (const item of items) {
    const product = productMap.get(item.product_id)
    const costPrice = product?.cost_price ?? 0
    const itemRevenue = Number(item.unit_price) * Number(item.quantity)
    const itemCost = costPrice * Number(item.quantity)

    totalRevenue += itemRevenue
    totalCost += itemCost

    const existing = stats.get(item.product_id)
    if (existing) {
      existing.quantity += Number(item.quantity)
      existing.revenue += itemRevenue
      existing.cost += itemCost
      existing.profit = existing.revenue - existing.cost
      existing.margin = existing.revenue > 0 ? (existing.profit / existing.revenue) * 100 : 0
    } else {
      const profit = itemRevenue - itemCost
      stats.set(item.product_id, {
        id: item.product_id,
        name: product?.name ?? 'Produto removido',
        quantity: Number(item.quantity),
        revenue: itemRevenue,
        cost: itemCost,
        profit,
        margin: itemRevenue > 0 ? (profit / itemRevenue) * 100 : 0,
        hasCost: !!product?.cost_price && product.cost_price > 0,
      })
    }
  }

  const totalProfit = totalRevenue - totalCost
  const totalMargin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0

  return {
    revenue: totalRevenue,
    cost: totalCost,
    profit: totalProfit,
    margin: totalMargin,
    products: Array.from(stats.values()).sort((a, b) => b.profit - a.profit),
  }
}
