import { tool } from '@langchain/core/tools'
import { z } from 'zod'
import { createAdminClient } from '@/lib/supabase/admin'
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
      if (error) return `Erro ao buscar produtos: ${error.message}`

      if (!data || data.length === 0) return 'Nenhum produto encontrado.'

      return data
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

      if (error) return `Erro ao buscar alertas: ${error.message}`
      if (!data || data.length === 0) return 'Nenhum produto com estoque crítico. Tudo em ordem! ✅'

      return (
        `⚠️ ${data.length} produto(s) com estoque abaixo do mínimo:\n` +
        data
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
      let startDate: Date

      switch (period) {
        case 'today':
          startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate())
          break
        case 'week':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
          break
        case 'month':
          startDate = new Date(now.getFullYear(), now.getMonth(), 1)
          break
        default:
          startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate())
      }

      const { data: sales, error } = await supabase
        .from('sales')
        .select('total, created_at, sale_items(quantity, unit_price, products(name))')
        .eq('tenant_id', ctx.tenantId)
        .eq('status', 'confirmed')
        .gte('created_at', startDate.toISOString())
        .order('created_at', { ascending: false })

      if (error) return `Erro ao buscar vendas: ${error.message}`
      if (!sales || sales.length === 0) return `Nenhuma venda no período (${period}).`

      const total = sales.reduce((acc, s) => acc + Number(s.total), 0)
      const ticketMedio = total / sales.length

      const periodLabel =
        period === 'today' ? 'hoje' : period === 'week' ? 'esta semana' : 'este mês'

      let result = `📊 Relatório de vendas ${periodLabel}:\n`
      result += `• Total: R$${total.toFixed(2)}\n`
      result += `• Número de vendas: ${sales.length}\n`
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

      const { data, error } = await supabase.rpc('get_top_products', {
        p_tenant_id: ctx.tenantId,
        p_period_days: days,
        p_metric: metric,
        p_limit: 5,
      })

      if (error) return `Erro ao buscar ranking: ${error.message}`
      if (!data || data.length === 0) return 'Sem dados de vendas para o período.'

      const metricLabel = metric === 'revenue' ? 'faturamento' : 'volume vendido'
      let result = `🏆 Top 5 produtos por ${metricLabel}:\n`
      data.forEach((item: { product_name: string; total_revenue: number; total_qty: number }, i: number) => {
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
      const { data: products, error } = await supabase
        .from('products')
        .select('id, name, sell_price, unit, stock_current')
        .in('id', productIds)
        .eq('tenant_id', ctx.tenantId)

      if (error || !products) return `Erro ao buscar produtos: ${error?.message}`

      const enrichedItems = items.map((item) => {
        const product = products.find((p) => p.id === item.productId)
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
      const { data: product, error } = await supabase
        .from('products')
        .select('id, name, unit, stock_current')
        .eq('id', productId)
        .eq('tenant_id', ctx.tenantId)
        .single()

      if (error || !product) return 'Produto não encontrado.'

      const pending: PendingAction = {
        type: 'pending',
        action: 'loss',
        description: `Registrar baixa por ${reason} em ${product.name}`,
        items: [{ productId, productName: product.name, quantity, unit: product.unit }],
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
      const { data: products, error } = await supabase
        .from('products')
        .select('id, name, unit')
        .in('id', productIds)
        .eq('tenant_id', ctx.tenantId)

      if (error || !products) return `Erro ao buscar produtos: ${error?.message}`

      const enrichedItems = items.map((item) => {
        const product = products.find((p) => p.id === item.productId)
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

  return [getProducts, getStockAlerts, getSalesReport, getRanking, registerSale, registerLoss, updateStockPurchase]
}
