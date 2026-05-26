import { tool } from '@langchain/core/tools'
import { z } from 'zod'
import { createAdminClient } from '@/lib/supabase/admin'
import { LocalDB } from '@/lib/local-db'
import type { TenantContext } from './prompts'

// Tipo para ação pendente de confirmação
export interface PendingAction {
  type: 'pending'
  action: 'sale' | 'loss' | 'purchase'
  description: string
  items: Array<{
    productId: string
    productName: string
    quantity: number
    unitPrice?: number
    unit: string
  }>
  total?: number
  paymentMethod?: string
  reason?: string
}

export function buildTools(ctx: TenantContext) {
  const supabase = createAdminClient()

  // @dev-fallback: LocalDB é usado quando Supabase está inacessível.
  // Produtos e vendas cadastrados no app aparecem aqui automaticamente.

  // ── GET PRODUCTS ─────────────────────────────────────────────────────────
  const getProducts = tool(
    async ({ query }) => {
      let dbQuery = supabase
        .from('products')
        .select('id, name, category, unit, sell_price, stock_current, stock_min')
        .eq('tenant_id', ctx.tenantId)
        .eq('active', true)
        .order('name')

      if (query) {
        dbQuery = dbQuery.ilike('name', `%${query}%`)
      }

      const { data, error } = await dbQuery.limit(20)
      
      let productsData: Array<{ name: string; category: string; sell_price: number | string; stock_current: number; stock_min: number; unit: string }> | null = data
      if (error || !data || data.length === 0) {
        // @dev-fallback: lê do LocalDB (dados reais cadastrados no app)
        const localResult = LocalDB.getProducts(ctx.tenantId, { search: query ?? undefined })
        productsData = localResult.products.length > 0 ? localResult.products : null
      }

      if (!productsData || productsData.length === 0) return 'Nenhum produto encontrado.'

      return productsData
        .map(
          (p) =>
            `${p.name} (${p.category}): R$${Number(p.sell_price).toFixed(2)} | Estoque: ${p.stock_current} ${p.unit}${p.stock_current <= p.stock_min ? ' ⚠️' : ''}`
        )
        .join('\n')
    },
    {
      name: 'get_products',
      description:
        'Busca produtos do catálogo com estoque atual. Use para consultar estoque de um produto específico ou listar produtos.',
      schema: z.object({
        query: z
          .string()
          .optional()
          .describe('Termo de busca pelo nome do produto. Deixe vazio para listar todos.'),
      }),
    }
  )

  // ── GET STOCK ALERTS ─────────────────────────────────────────────────────
  const getStockAlerts = tool(
    async () => {
      const { data, error } = await supabase
        .from('products')
        .select('name, category, unit, stock_current, stock_min')
        .eq('tenant_id', ctx.tenantId)
        .eq('active', true)
        .filter('stock_current', 'lte', 'stock_min')
        .order('stock_current')

      console.log(`[Tool:get_stock_alerts] orgId: ${ctx.tenantId}`)

      let alertsData: Array<{ name: string; stock_current: number; stock_min: number; unit: string }> | null = data
      if (error || !data || data.length === 0) {
        // @dev-fallback: lê do LocalDB
        alertsData = LocalDB.getStockAlerts(ctx.tenantId)
      }

      if (!alertsData || alertsData.length === 0) return 'Nenhum produto com estoque crítico. Tudo em ordem! ✅'

      return (
        `⚠️ ${alertsData.length} produto(s) com estoque abaixo do mínimo:\n` +
        alertsData
          .map((p) => `- ${p.name}: ${p.stock_current}/${p.stock_min} ${p.unit} (mínimo)`)
          .join('\n')
      )
    },
    {
      name: 'get_stock_alerts',
      description: 'Retorna produtos com estoque atual abaixo ou igual ao estoque mínimo.',
      schema: z.object({}),
    }
  )

  // ── GET SALES REPORT ─────────────────────────────────────────────────────
  const getSalesReport = tool(
    async ({ period }) => {
      const now = new Date()
      // Ajuste para o fuso horário de Brasília (UTC-3) para garantir que "hoje" seja o mesmo que no Dashboard
      const nowBr = new Date(now.toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }))
      
      let startDate: Date

      switch (period) {
        case 'today':
          startDate = new Date(nowBr.getFullYear(), nowBr.getMonth(), nowBr.getDate())
          break
        case 'week':
          startDate = new Date(nowBr.getTime() - 7 * 24 * 60 * 60 * 1000)
          break
        case 'month':
          startDate = new Date(nowBr.getFullYear(), nowBr.getMonth(), 1)
          break
        default:
          startDate = new Date(nowBr.getFullYear(), nowBr.getMonth(), nowBr.getDate())
      }

      console.log(`[Tool:get_sales_report] orgId: ${ctx.tenantId}, period: ${period}, startDate: ${startDate.toISOString()}`)

      const { data: sales, error } = await supabase
        .from('sales')
        .select('total, created_at, sale_items(quantity, unit_price, products(name))')
        .eq('tenant_id', ctx.tenantId)
        .eq('status', 'confirmed')
        .gte('created_at', startDate.toISOString())
        .order('created_at', { ascending: false })

      let total = 0
      let count = 0
      let ticketMedio = 0

      if (error || !sales || sales.length === 0) {
        // @dev-fallback: Tenta LocalDB
        const kpis = LocalDB.getKpis(ctx.tenantId)
        
        if (kpis.today_revenue > 0 || kpis.month_revenue > 0) {
          total = period === 'today' ? kpis.today_revenue : kpis.month_revenue
          count = period === 'today' ? kpis.today_transactions : Math.round(kpis.month_revenue / 35)
          ticketMedio = kpis.avg_ticket
        } else {
          // Sem vendas reais ou locais
          total = 0
          count = 0
          ticketMedio = 0
        }
      } else {
        total = sales.reduce((acc, s) => acc + Number(s.total), 0)
        count = sales.length
        ticketMedio = total / count
      }

      const periodLabel =
        period === 'today' ? 'hoje' : period === 'week' ? 'esta semana' : 'este mês'

      let result = `📊 Relatório de vendas ${periodLabel}:\n`
      result += `• Total: R$${total.toFixed(2)}\n`
      result += `• Número de vendas: ${count}\n`
      result += `• Ticket médio: R$${ticketMedio.toFixed(2)}\n`

      return result
    },
    {
      name: 'get_sales_report',
      description:
        'Retorna relatório de vendas por período: receita total, número de vendas e ticket médio.',
      schema: z.object({
        period: z
          .enum(['today', 'week', 'month'])
          .describe('Período: today = hoje, week = 7 dias, month = mês atual'),
        groupBy: z
          .enum(['product', 'day'])
          .optional()
          .describe('Agrupar por produto ou por dia'),
      }),
    }
  )

  // ── GET RANKING ───────────────────────────────────────────────────────────
  const getRanking = tool(
    async ({ period, metric }) => {
      const days = period === 'week' ? 7 : period === 'month' ? 30 : 1
      
      console.log(`[Tool:get_ranking] orgId: ${ctx.tenantId}, period: ${period}, metric: ${metric}, days: ${days}`)

      const { data, error } = await supabase.rpc('get_top_products', {
        p_tenant_id: ctx.tenantId,
        p_period_days: days,
        p_metric: metric,
        p_limit: 5,
      })

      let rankingData: Array<{ product_name: string; total_revenue: number; total_qty: number }> | null = data
      if (error || !data || data.length === 0) {
        // @dev-fallback: Tenta LocalDB
        const topProds = LocalDB.getTopProducts(ctx.tenantId, 5)
        if (topProds.length > 0) {
          rankingData = topProds.map(p => ({
            product_name: p.productName,
            total_revenue: p.revenue,
            total_qty: p.quantity,
          }))
        } else {
          rankingData = null
        }
      }

      if (!rankingData || rankingData.length === 0) return 'Sem dados de vendas para o período.'

      const metricLabel = metric === 'revenue' ? 'faturamento' : 'volume vendido'
      let result = `🏆 Top 5 produtos por ${metricLabel}:\n`
      rankingData.forEach((item: { product_name: string; total_revenue: number; total_qty: number }, i: number) => {
        result += `${i + 1}. ${item.product_name}: ${metric === 'revenue' ? `R$${Number(item.total_revenue).toFixed(2)}` : `${item.total_qty} unidades`}\n`
      })
      return result
    },
    {
      name: 'get_ranking',
      description: 'Retorna o ranking dos produtos mais vendidos por volume ou faturamento.',
      schema: z.object({
        period: z.enum(['today', 'week', 'month']).describe('Período de análise'),
        metric: z.enum(['revenue', 'volume']).describe('revenue = faturamento, volume = quantidade'),
      }),
    }
  )

  // ── REGISTER SALE (REQUER CONFIRMAÇÃO) ───────────────────────────────────
  const registerSale = tool(
    async ({ items, paymentMethod }) => {
      // Buscar dados dos produtos para calcular preços
      const productIds = items.map((i) => i.productId)
      const { data, error } = await supabase
        .from('products')
        .select('id, name, sell_price, unit, stock_current')
        .in('id', productIds)
        .eq('tenant_id', ctx.tenantId)

      let products = data
      if (error || !data || data.length === 0) {
        // Fallback para LocalDB
        const local = LocalDB.getProducts(ctx.tenantId)
        products = local.products.filter(p => productIds.includes(p.id))
      }

      if (!products || products.length === 0) return `Erro ao buscar produtos: ${error?.message || 'Nenhum mock compatível'}`

      const enrichedItems = items.map((item) => {
        const product = products!.find((p) => p.id === item.productId)
        if (!product) return null
        return {
          productId: item.productId,
          productName: product.name,
          quantity: item.quantity,
          unitPrice: Number(product.sell_price),
          unit: product.unit,
          total: item.quantity * Number(product.sell_price),
        }
      })

      if (enrichedItems.some((i) => i === null)) {
        return 'Produto não encontrado. Verifique o ID e tente novamente.'
      }

      const validItems = enrichedItems.filter(Boolean) as NonNullable<(typeof enrichedItems)[number]>[]
      const total = validItems.reduce((acc, i) => acc + i.total, 0)

      // Retorna PendingAction — a escrita só ocorre após confirmação do usuário na UI
      const pending: PendingAction = {
        type: 'pending',
        action: 'sale',
        description: `Registrar venda de ${validItems.length} item(s)`,
        items: validItems,
        total,
        paymentMethod,
      }

      return JSON.stringify(pending)
    },
    {
      name: 'register_sale',
      description:
        'Prepara o registro de uma venda. IMPORTANTE: retorna uma ação pendente que precisa ser confirmada pelo usuário antes de ser salva.',
      schema: z.object({
        items: z.array(
          z.object({
            productId: z.string().uuid().describe('ID do produto'),
            quantity: z.number().int().positive().describe('Quantidade vendida'),
          })
        ),
        paymentMethod: z
          .enum(['cash', 'pix', 'debit', 'credit'])
          .describe('Forma de pagamento: cash=dinheiro, pix, debit=débito, credit=crédito'),
      }),
    }
  )

  // ── REGISTER LOSS (REQUER CONFIRMAÇÃO) ───────────────────────────────────
  const registerLoss = tool(
    async ({ productId, quantity, reason }) => {
      const { data, error } = await supabase
        .from('products')
        .select('id, name, unit, stock_current')
        .eq('id', productId)
        .eq('tenant_id', ctx.tenantId)
        .single()

      let productData = data
      if (error || !data) {
        productData = MOCK_PRODUCTS.find(p => p.id === productId)
      }

      if (!productData) return 'Produto não encontrado.'

      const pending: PendingAction = {
        type: 'pending',
        action: 'loss',
        description: `Registrar baixa por ${reason} em ${productData.name}`,
        items: [{ productId, productName: productData.name, quantity, unit: productData.unit }],
        reason,
      }

      return JSON.stringify(pending)
    },
    {
      name: 'register_loss',
      description:
        'Prepara registro de perda/quebra de produto. Retorna ação pendente para confirmação.',
      schema: z.object({
        productId: z.string().uuid().describe('ID do produto'),
        quantity: z.number().int().positive().describe('Quantidade perdida/quebrada'),
        reason: z.string().describe('Motivo da perda: quebra, vencimento, furto, etc.'),
      }),
    }
  )

  // ── UPDATE STOCK PURCHASE (REQUER CONFIRMAÇÃO) ────────────────────────────
  const updateStockPurchase = tool(
    async ({ items }) => {
      const productIds = items.map((i) => i.productId)
      const { data, error } = await supabase
        .from('products')
        .select('id, name, unit')
        .in('id', productIds)
        .eq('tenant_id', ctx.tenantId)

      let products = data
      if (error || !data || data.length === 0) {
        products = MOCK_PRODUCTS.filter(p => productIds.includes(p.id))
      }

      if (!products || products.length === 0) return `Erro ao buscar produtos: ${error?.message || 'Mock não encontrado'}`

      const enrichedItems = items.map((item) => {
        const product = products!.find((p) => p.id === item.productId)
        if (!product) return null
        return {
          productId: item.productId,
          productName: product.name,
          quantity: item.quantity,
          unit: product.unit,
          unitCost: item.unitCost,
        }
      })

      if (enrichedItems.some((i) => i === null)) {
        return 'Um ou mais produtos não encontrados.'
      }

      const pending: PendingAction = {
        type: 'pending',
        action: 'purchase',
        description: `Entrada de estoque: ${enrichedItems.length} produto(s)`,
        items: enrichedItems.filter(Boolean) as NonNullable<(typeof enrichedItems)[number]>[],
      }

      return JSON.stringify(pending)
    },
    {
      name: 'update_stock_purchase',
      description:
        'Prepara registro de entrada de estoque por compra. Retorna ação pendente para confirmação.',
      schema: z.object({
        items: z.array(
          z.object({
            productId: z.string().uuid().describe('ID do produto'),
            quantity: z.number().int().positive().describe('Quantidade recebida'),
            unitCost: z
              .number()
              .positive()
              .optional()
              .describe('Custo unitário (opcional)'),
          })
        ),
      }),
    }
  )

  // ── GET PROFITABILITY REPORT ───────────────────────────────────────────
  const getProfitabilityReport = tool(
    async ({ period }) => {
      const days = period === 'week' ? 7 : period === 'month' ? 30 : 1
      const startDate = new Date()
      startDate.setDate(startDate.getDate() - days)

      console.log(`[Tool:get_profitability_report] orgId: ${ctx.tenantId}, period: ${period}`)

      // 1. Buscar itens vendidos
      const { data: saleItems, error: itemsError } = await supabase
        .from('sale_items')
        .select(`
          product_id,
          quantity,
          unit_price,
          sales!inner(created_at, status)
        `)
        .eq('sales.tenant_id', ctx.tenantId)
        .eq('sales.status', 'confirmed')
        .gte('sales.created_at', startDate.toISOString())

      if (itemsError) return `Erro ao buscar vendas: ${itemsError.message}`

      // 2. Buscar produtos para custo
      const { data: products, error: productsError } = await supabase
        .from('products')
        .select('id, name, cost_price')
        .eq('tenant_id', ctx.tenantId)

      if (productsError) return `Erro ao buscar produtos: ${productsError.message}`

      const { calculateProfitability } = await import('@/lib/analytics/profitability')
      const stats = calculateProfitability(saleItems ?? [], products ?? [])

      if (stats.products.length === 0) return 'Nenhuma venda registrada para calcular lucratividade no período.'

      let result = `📈 Relatório de Lucratividade (${period === 'today' ? 'hoje' : period === 'week' ? 'esta semana' : 'este mês'}):\n`
      result += `• Receita: R$${stats.revenue.toFixed(2)}\n`
      result += `• Lucro Bruto: R$${stats.profit.toFixed(2)}\n`
      result += `• Margem Média: ${stats.margin.toFixed(1)}%\n\n`

      result += `🏆 Mais lucrativos (R$):\n`
      stats.products.slice(0, 3).forEach((p, i) => {
        result += `${i + 1}. ${p.name}: Lucro R$${p.profit.toFixed(2)} (Margem ${p.margin.toFixed(1)}%)\n`
      })

      const worst = stats.products.filter(p => p.margin < 10).slice(0, 3)
      if (worst.length > 0) {
        result += `\n⚠️ Alerta de baixa margem (<10%):\n`
        worst.forEach(p => {
          result += `- ${p.name}: Margem ${p.margin.toFixed(1)}% (Lucro R$${p.profit.toFixed(2)})\n`
        })
      }

      return result
    },
    {
      name: 'get_profitability_report',
      description: 'Retorna a lucratividade, lucro bruto e margem média por período, além dos produtos mais e menos lucrativos.',
      schema: z.object({
        period: z.enum(['today', 'week', 'month']).describe('Período de análise'),
      }),
    }
  )

  return [getProducts, getStockAlerts, getSalesReport, getRanking, registerSale, registerLoss, updateStockPurchase, getProfitabilityReport]
}
