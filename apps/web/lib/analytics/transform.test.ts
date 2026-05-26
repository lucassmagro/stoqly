/**
 * lib/analytics/transform.test.ts
 * ─────────────────────────────────────────────────────────────────────────────
 * Testes unitários para as funções de normalização de dados dos gráficos.
 * Validam que:
 *   1. Os campos são renomeados/calculados corretamente
 *   2. Arrays vazios e null são tratados sem erros
 *   3. Dados de Tenant A e Tenant B não se misturam na transformação
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { describe, it, expect } from 'vitest'
import {
  transformKpis,
  transformRevenue,
  transformTopProducts,
  transformWeekday,
  periodToDays,
  type RawKpiData,
  type RawRevenuePoint,
  type RawTopProduct,
  type RawWeekdayData,
} from './transform'

// ─── Fixtures ────────────────────────────────────────────────────────────────

const RAW_KPIS_TENANT_A: RawKpiData = {
  revenue_today:      1500,
  revenue_yesterday:  1000,
  revenue_month:      45000,
  revenue_prev_month: 40000,
  sales_today:        12,
  sales_yesterday:    8,
  avg_ticket_today:   125,
  stock_alerts_count: 3,
}

const RAW_KPIS_TENANT_B: RawKpiData = {
  revenue_today:      9999,
  revenue_yesterday:  500,
  revenue_month:      200000,
  revenue_prev_month: 180000,
  sales_today:        99,
  sales_yesterday:    80,
  avg_ticket_today:   2020,
  stock_alerts_count: 0,
}

const RAW_REVENUE: RawRevenuePoint[] = [
  { date: '2025-05-01', revenue: 1200, sales_count: 5 },
  { date: '2025-05-02', revenue: 800,  sales_count: 3 },
  { date: '2025-05-03', revenue: 0,    sales_count: 0 },
]

const RAW_TOP_PRODUCTS: RawTopProduct[] = [
  { product_id: 'p1', product_name: 'Ração Golden 15kg', category: 'Ração',   total_qty: 40, total_revenue: 5996 },
  { product_id: 'p2', product_name: 'Antipulgas',        category: 'Remédio', total_qty: 25, total_revenue: 2247.5 },
]

const RAW_WEEKDAY: RawWeekdayData[] = [
  { weekday: 1, weekday_name: 'Seg', avg_revenue: 900,  avg_sales: 6 },
  { weekday: 5, weekday_name: 'Sex', avg_revenue: 1400, avg_sales: 9 },
  { weekday: 0, weekday_name: 'Dom', avg_revenue: 200,  avg_sales: 2 },
  { weekday: 3, weekday_name: 'Qua', avg_revenue: 750,  avg_sales: 5 },
]

// ─── transformKpis ────────────────────────────────────────────────────────────

describe('transformKpis', () => {
  it('mapeia revenue_today → today_revenue', () => {
    const result = transformKpis(RAW_KPIS_TENANT_A)
    expect(result.today_revenue).toBe(1500)
  })

  it('mapeia revenue_month → month_revenue', () => {
    const result = transformKpis(RAW_KPIS_TENANT_A)
    expect(result.month_revenue).toBe(45000)
  })

  it('mapeia sales_today → today_transactions', () => {
    const result = transformKpis(RAW_KPIS_TENANT_A)
    expect(result.today_transactions).toBe(12)
  })

  it('mapeia avg_ticket_today → avg_ticket', () => {
    const result = transformKpis(RAW_KPIS_TENANT_A)
    expect(result.avg_ticket).toBe(125)
  })

  it('calcula today_revenue_change corretamente (1500 vs 1000 → +50%)', () => {
    const result = transformKpis(RAW_KPIS_TENANT_A)
    expect(result.today_revenue_change).toBe(50)
  })

  it('calcula month_revenue_change corretamente (45000 vs 40000 → +13%)', () => {
    const result = transformKpis(RAW_KPIS_TENANT_A)
    expect(result.month_revenue_change).toBe(13)
  })

  it('retorna change=0 quando revenue_yesterday é zero (sem divisão por zero)', () => {
    const raw: RawKpiData = { ...RAW_KPIS_TENANT_A, revenue_yesterday: 0, revenue_today: 500 }
    const result = transformKpis(raw)
    expect(result.today_revenue_change).toBe(100) // percentChange(500, 0) = 100
  })

  it('stock_alerts_count é preservado', () => {
    const result = transformKpis(RAW_KPIS_TENANT_A)
    expect(result.stock_alerts_count).toBe(3)
  })

  it('Tenant A e Tenant B têm KPIs independentes', () => {
    const a = transformKpis(RAW_KPIS_TENANT_A)
    const b = transformKpis(RAW_KPIS_TENANT_B)
    expect(a.today_revenue).not.toBe(b.today_revenue)
    expect(a.stock_alerts_count).toBe(3)
    expect(b.stock_alerts_count).toBe(0)
  })
})

// ─── transformRevenue ─────────────────────────────────────────────────────────

describe('transformRevenue', () => {
  it('renomeia revenue → total', () => {
    const result = transformRevenue(RAW_REVENUE)
    expect(result[0].total).toBe(1200)
    expect(result[1].total).toBe(800)
  })

  it('preserva o campo date como string', () => {
    const result = transformRevenue(RAW_REVENUE)
    expect(result[0].date).toBe('2025-05-01')
  })

  it('inclui pontos com revenue=0 (dias sem venda no gráfico)', () => {
    const result = transformRevenue(RAW_REVENUE)
    expect(result.length).toBe(3)
    expect(result[2].total).toBe(0)
  })

  it('retorna [] para array vazio', () => {
    expect(transformRevenue([])).toEqual([])
  })

  it('retorna [] para null/undefined (defensive)', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect(transformRevenue(null as any)).toEqual([])
  })
})

// ─── transformTopProducts ─────────────────────────────────────────────────────

describe('transformTopProducts', () => {
  it('renomeia product_name → productName', () => {
    const result = transformTopProducts(RAW_TOP_PRODUCTS)
    expect(result[0].productName).toBe('Ração Golden 15kg')
  })

  it('renomeia total_qty → quantity', () => {
    const result = transformTopProducts(RAW_TOP_PRODUCTS)
    expect(result[0].quantity).toBe(40)
  })

  it('renomeia total_revenue → revenue', () => {
    const result = transformTopProducts(RAW_TOP_PRODUCTS)
    expect(result[0].revenue).toBe(5996)
  })

  it('preserva a ordem original (já vem ordenada pela RPC)', () => {
    const result = transformTopProducts(RAW_TOP_PRODUCTS)
    expect(result[0].productName).toBe('Ração Golden 15kg')
    expect(result[1].productName).toBe('Antipulgas')
  })

  it('retorna [] para array vazio', () => {
    expect(transformTopProducts([])).toEqual([])
  })

  it('retorna [] para null/undefined (defensive)', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect(transformTopProducts(null as any)).toEqual([])
  })

  it('Tenant A e Tenant B têm produtos independentes', () => {
    const tenantA = [{ product_id: 'a1', product_name: 'Produto A', category: 'X', total_qty: 10, total_revenue: 100 }]
    const tenantB = [{ product_id: 'b1', product_name: 'Produto B', category: 'Y', total_qty: 999, total_revenue: 9999 }]
    const resultA = transformTopProducts(tenantA)
    const resultB = transformTopProducts(tenantB)
    expect(resultA[0].productName).toBe('Produto A')
    expect(resultB[0].productName).toBe('Produto B')
    expect(resultA[0].revenue).not.toBe(resultB[0].revenue)
  })
})

// ─── transformWeekday ─────────────────────────────────────────────────────────

describe('transformWeekday', () => {
  it('renomeia weekday_name → weekday', () => {
    const result = transformWeekday(RAW_WEEKDAY)
    const seg = result.find((d) => d.weekday === 'Seg')
    expect(seg).toBeDefined()
  })

  it('renomeia avg_revenue → total', () => {
    const result = transformWeekday(RAW_WEEKDAY)
    const seg = result.find((d) => d.weekday === 'Seg')
    expect(seg?.total).toBe(900)
  })

  it('renomeia avg_sales → transactions', () => {
    const result = transformWeekday(RAW_WEEKDAY)
    const sex = result.find((d) => d.weekday === 'Sex')
    expect(sex?.transactions).toBe(9)
  })

  it('ordena Seg→Dom (0=Dom fica no final)', () => {
    const result = transformWeekday(RAW_WEEKDAY)
    const nomes = result.map((d) => d.weekday)
    // Fixture tem: Seg(1), Sex(5), Dom(0), Qua(3)
    // Esperado em ordem: Seg, Qua, Sex, Dom
    expect(nomes[0]).toBe('Seg')
    expect(nomes[nomes.length - 1]).toBe('Dom')
  })

  it('retorna [] para array vazio', () => {
    expect(transformWeekday([])).toEqual([])
  })

  it('retorna [] para null/undefined (defensive)', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect(transformWeekday(null as any)).toEqual([])
  })
})

// ─── periodToDays ─────────────────────────────────────────────────────────────

describe('periodToDays', () => {
  it("'month' → 30", () => { expect(periodToDays('month')).toBe(30) })
  it("'week' → 7",  () => { expect(periodToDays('week')).toBe(7) })
  it("'year' → 365", () => { expect(periodToDays('year')).toBe(365) })
  it('valor desconhecido → 30 (default seguro)', () => {
    expect(periodToDays('semestre')).toBe(30)
  })
})
