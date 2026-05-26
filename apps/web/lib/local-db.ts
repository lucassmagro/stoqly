/**
 * @dev-fallback LOCAL DB — Banco de dados local em JSON para desenvolvimento.
 * Usado automaticamente quando o Supabase está inacessível (ENOTFOUND).
 * Para usar o banco real, atualize o NEXT_PUBLIC_SUPABASE_URL no .env.local.
 * Os dados são salvos em .tmp/mock-db.json (no .gitignore).
 */

import * as fs from 'fs'
import * as path from 'path'
import { randomUUID } from 'crypto'

const DB_PATH = path.resolve(process.cwd(), '.tmp', 'mock-db.json')

interface Product {
  id: string
  tenant_id: string
  name: string
  category: string
  unit: string
  sell_price: number
  cost_price: number | null
  stock_current: number
  stock_min: number
  stock_max: number | null
  barcode: string | null
  active: boolean
  created_at: string
  updated_at: string
}

interface SaleItem {
  id: string
  sale_id: string
  product_id: string
  quantity: number
  unit_price: number
  unit_cost: number | null
  total: number
}

interface Sale {
  id: string
  tenant_id: string
  user_id: string
  channel: string
  payment_method: string
  subtotal: number
  discount: number
  total: number
  status: string
  created_at: string
  updated_at: string
  sale_items?: SaleItem[]
}

interface Notification {
  id: string
  tenant_id: string
  type: 'estoque_critico' | 'venda_realizada' | 'ifood_sync' | 'entrada_estoque' | 'produto_zerado'
  title: string
  message: string
  read: boolean
  link: string | null
  created_at: string
}

interface LocalDB {
  products: Product[]
  sales: Sale[]
  sale_items: SaleItem[]
  integration_logs: IntegrationLog[]
  notifications: Notification[]
  integrations: Record<string, { connected: boolean; settings: any }>
}

export interface IntegrationLog {
  id: string
  integration: 'ifood' | 'whatsapp' | 'other'
  productId: string
  type: string
  message: string
  timestamp: string
}

function loadDB(): LocalDB {
  try {
    const dir = path.dirname(DB_PATH)
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
    if (!fs.existsSync(DB_PATH)) return { products: [], sales: [], sale_items: [], integration_logs: [], notifications: [], integrations: {} }
    const raw = fs.readFileSync(DB_PATH, 'utf8')
    const db = JSON.parse(raw)
    return {
      products: [],
      sales: [],
      sale_items: [],
      integration_logs: [],
      notifications: [],
      integrations: {},
      ...db
    }
  } catch {
    return { products: [], sales: [], sale_items: [], integration_logs: [], notifications: [], integrations: {} }
  }
}

function saveDB(db: LocalDB): void {
  const dir = path.dirname(DB_PATH)
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8')
}

/**
 * Em modo dev, qualquer tenant que não tenha dados no LocalDB é
 * redirecionado automaticamente para o tenant de demo 'mock_org_id'.
 * Isso garante que os dados de seed apareçam para qualquer orgId do Clerk.
 */
function resolveTenantId(tenantId: string): string {
  if (process.env.ENABLE_DEV_ROUTES !== 'true') return tenantId
  
  const db = loadDB()
  // Se o tenant atual já tem vendas ou produtos, usa ele mesmo
  const hasData = db.products.some((p) => p.tenant_id === tenantId) || 
                  db.sales.some((s) => s.tenant_id === tenantId)
  
  if (!hasData && db.products.length > 0) {
    return 'mock_org_id'
  }
  
  return tenantId
}


export const LocalDB = {
  // ── PRODUCTS ──────────────────────────────────────────────────────────────

  getProducts(tenantId: string, filters: { search?: string; alertsOnly?: boolean; page?: number; limit?: number } = {}) {
    const tid = resolveTenantId(tenantId)
    const db = loadDB()
    let products = db.products.filter((p) => p.tenant_id === tid && p.active !== false)
    if (filters.search) {
      const q = filters.search.toLowerCase()
      products = products.filter((p) => p.name.toLowerCase().includes(q))
    }
    if (filters.alertsOnly) {
      products = products.filter((p) => p.stock_current <= p.stock_min)
    }
    products = products.sort((a, b) => a.name.localeCompare(b.name))
    const total = products.length
    const page = filters.page ?? 1
    const limit = filters.limit ?? 50
    const from = (page - 1) * limit
    return { products: products.slice(from, from + limit), total, page, limit }
  },

  getProductById(id: string, tenantId: string): Product | undefined {
    const tid = resolveTenantId(tenantId)
    const db = loadDB()
    return db.products.find((p) => p.id === id && p.tenant_id === tid)
  },

  createProduct(data: Omit<Product, 'id' | 'created_at' | 'updated_at'>): Product {
    const tid = resolveTenantId(data.tenant_id)
    const db = loadDB()
    const now = new Date().toISOString()
    const product: Product = { ...data, tenant_id: tid, id: randomUUID(), created_at: now, updated_at: now }
    db.products.push(product)
    saveDB(db)
    return product
  },

  updateProduct(id: string, tenantId: string, data: Partial<Product>): Product | null {
    const tid = resolveTenantId(tenantId)
    const db = loadDB()
    const idx = db.products.findIndex((p) => p.id === id && p.tenant_id === tid)
    if (idx === -1) return null
    db.products[idx] = { ...db.products[idx], ...data, updated_at: new Date().toISOString() }
    saveDB(db)
    return db.products[idx]
  },

  deleteProduct(id: string, tenantId: string): boolean {
    const tid = resolveTenantId(tenantId)
    const db = loadDB()
    const idx = db.products.findIndex((p) => p.id === id && p.tenant_id === tid)
    if (idx === -1) return false
    // Soft delete
    db.products[idx].active = false
    db.products[idx].updated_at = new Date().toISOString()
    saveDB(db)
    return true
  },

  // ── SALES ─────────────────────────────────────────────────────────────────

  getSales(tenantId: string, filters: { page?: number; limit?: number; status?: string } = {}) {
    const tid = resolveTenantId(tenantId)
    const db = loadDB()
    let sales = db.sales.filter((s) => s.tenant_id === tid)
    if (filters.status) sales = sales.filter((s) => s.status === filters.status)
    sales = sales.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    const total = sales.length
    const page = filters.page ?? 1
    const limit = filters.limit ?? 20
    const from = (page - 1) * limit
    const paginatedSales = sales.slice(from, from + limit).map((s) => ({
      ...s,
      sale_items: db.sale_items
        .filter((i) => i.sale_id === s.id)
        .map((i) => {
          const product = db.products.find((p) => p.id === i.product_id)
          return { ...i, products: product ? { name: product.name } : null }
        }),
    }))
    return { sales: paginatedSales, total, page, limit }
  },

  getSaleById(id: string, tenantId: string) {
    const tid = resolveTenantId(tenantId)
    const db = loadDB()
    const sale = db.sales.find((s) => s.id === id && s.tenant_id === tid)
    if (!sale) return null
    return {
      ...sale,
      sale_items: db.sale_items
        .filter((i) => i.sale_id === id)
        .map((i) => {
          const product = db.products.find((p) => p.id === i.product_id)
          return { ...i, products: product ? { name: product.name } : null }
        }),
    }
  },

  createSale(
    saleData: Omit<Sale, 'id' | 'created_at' | 'updated_at' | 'sale_items'>,
    items: Array<{ product_id: string; quantity: number; unit_price: number; unit_cost?: number }>
  ): Sale {
    const tid = resolveTenantId(saleData.tenant_id)
    const db = loadDB()
    const now = new Date().toISOString()
    const saleId = randomUUID()
    const sale: Sale = { ...saleData, tenant_id: tid, id: saleId, created_at: now, updated_at: now }
    db.sales.push(sale)

    // Insert items & decrement stock
    for (const item of items) {
      const saleItem: SaleItem = {
        id: randomUUID(),
        sale_id: saleId,
        product_id: item.product_id,
        quantity: item.quantity,
        unit_price: item.unit_price,
        unit_cost: item.unit_cost ?? null,
        total: item.quantity * item.unit_price,
      }
      db.sale_items.push(saleItem)

      // Decrement stock
      const productIdx = db.products.findIndex((p) => p.id === item.product_id)
      if (productIdx !== -1) {
        db.products[productIdx].stock_current = Math.max(
          0,
          db.products[productIdx].stock_current - item.quantity
        )
        db.products[productIdx].updated_at = now
      }
    }

    saveDB(db)
    return sale
  },

  // ── ANALYTICS ─────────────────────────────────────────────────────────────

  getKpis(tenantId: string) {
    const tid = resolveTenantId(tenantId)
    const db = loadDB()
    const now = new Date()
    
    const startOfToday = new Date(now)
    startOfToday.setUTCHours(0, 0, 0, 0)
    const startOfMonth = new Date(now)
    startOfMonth.setUTCDate(1)
    startOfMonth.setUTCHours(0, 0, 0, 0)

    let confirmedSales = db.sales.filter(s => s.tenant_id === tid && s.status === 'confirmed')
    if (confirmedSales.length === 0 && tid !== 'mock_org_id') {
      confirmedSales = db.sales.filter(s => s.tenant_id === 'mock_org_id' && s.status === 'confirmed')
    }
    
    const todaySales = confirmedSales.filter(s => new Date(s.created_at) >= startOfToday)
    const monthSales = confirmedSales.filter(s => new Date(s.created_at) >= startOfMonth)

    const todayRevenue = todaySales.reduce((acc, s) => acc + Number(s.total), 0)
    const monthRevenue = monthSales.reduce((acc, s) => acc + Number(s.total), 0)

    const alerts = db.products.filter((p) => p.tenant_id === tid && p.active !== false && p.stock_current <= p.stock_min)

    return {
      today_revenue: todayRevenue,
      today_revenue_change: 0,
      month_revenue: monthRevenue,
      month_revenue_change: 0,
      today_transactions: todaySales.length,
      avg_ticket: todaySales.length > 0 ? todayRevenue / todaySales.length : 0,
      avg_ticket_change: 0,
      stock_alerts_count: alerts.length,
    }
  },

  getRevenue(tenantId: string, days = 30) {
    const tid = resolveTenantId(tenantId)
    const db = loadDB()
    const result: Record<string, number> = {}
    const now = new Date()

    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now)
      d.setUTCDate(d.getUTCDate() - i)
      const key = `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}`
      result[key] = 0
    }

    const cutoff = new Date(now)
    cutoff.setUTCDate(cutoff.getUTCDate() - days)

    let tenantSales = db.sales.filter(s => s.tenant_id === tid && s.status === 'confirmed')
    if (tenantSales.length === 0 && tid !== 'mock_org_id') {
      tenantSales = db.sales.filter(s => s.tenant_id === 'mock_org_id' && s.status === 'confirmed')
    }

    tenantSales.forEach((s) => {
      const d = new Date(s.created_at)
      if (d >= cutoff) {
        const key = `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}`
        if (result[key] !== undefined) {
          result[key] += Number(s.total)
        }
      }
    })

    return Object.entries(result).map(([date, total]) => ({ date, total }))
  },

  getTopProducts(tenantId: string, limit = 5) {
    const tid = resolveTenantId(tenantId)
    const db = loadDB()
    const productTotals: Record<string, { name: string; quantity: number; revenue: number }> = {}

    const tenantSaleIds = new Set(db.sales.filter((s) => s.tenant_id === tid && s.status === 'confirmed').map((s) => s.id))

    db.sale_items
      .filter((i) => tenantSaleIds.has(i.sale_id))
      .forEach((i) => {
        const product = db.products.find((p) => p.id === i.product_id)
        const name = product?.name ?? 'Produto removido'
        if (!productTotals[i.product_id]) productTotals[i.product_id] = { name, quantity: 0, revenue: 0 }
        productTotals[i.product_id].quantity += i.quantity
        productTotals[i.product_id].revenue += i.total
      })

    return Object.values(productTotals)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, limit)
      .map((p) => ({ productName: p.name, quantity: p.quantity, revenue: p.revenue }))
  },

  getRecentSales(tenantId: string, limit = 10) {
    const tid = resolveTenantId(tenantId)
    const { sales } = this.getSales(tid, { page: 1, limit })
    return sales.map((s) => ({
      id: s.id,
      total: s.total,
      payment_method: s.payment_method,
      status: s.status,
      items_count: s.sale_items?.length ?? 0,
      created_at: s.created_at,
    }))
  },

  getStockAlerts(tenantId: string) {
    const tid = resolveTenantId(tenantId)
    const db = loadDB()
    return db.products
      .filter((p) => p.tenant_id === tid && p.active !== false && p.stock_current <= p.stock_min)
      .map((p) => ({ id: p.id, name: p.name, stock_current: p.stock_current, stock_min: p.stock_min, unit: p.unit }))
  },

  // ── INTEGRATIONS ──────────────────────────────────────────────────────────

  addIntegrationLog(log: Omit<IntegrationLog, 'id'>) {
    const db = loadDB()
    const newLog = {
      ...log,
      id: crypto.randomUUID()
    }
    db.integration_logs = [newLog, ...(db.integration_logs || [])].slice(0, 100)
    saveDB(db)
    return newLog
  },

  getIntegrationLogs(integration?: string, limit = 50) {
    const db = loadDB()
    let logs = db.integration_logs || []
    if (integration) {
      logs = logs.filter(l => l.integration === integration)
    }
    return logs.slice(0, limit)
  },

  // ── NOTIFICATIONS ─────────────────────────────────────────────────────────

  getNotifications(tenantId: string, filters: { page?: number; limit?: number; type?: string; read?: boolean } = {}) {
    const tid = resolveTenantId(tenantId)
    const db = loadDB()
    let notifications = (db.notifications || []).filter((n) => n.tenant_id === tid)
    
    if (filters.type) notifications = notifications.filter((n) => n.type === filters.type)
    if (filters.read !== undefined) notifications = notifications.filter((n) => n.read === filters.read)
    
    notifications = notifications.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    
    const total = notifications.length
    const page = filters.page ?? 1
    const limit = filters.limit ?? 50
    const from = (page - 1) * limit
    
    return { notifications: notifications.slice(from, from + limit), total, page, limit }
  },

  createNotification(data: Omit<Notification, 'id' | 'read' | 'created_at'>): Notification {
    const tid = resolveTenantId(data.tenant_id)
    const db = loadDB()
    const now = new Date().toISOString()
    const notification: Notification = { 
      ...data, 
      tenant_id: tid, 
      id: randomUUID(), 
      read: false, 
      created_at: now 
    }
    
    if (!db.notifications) db.notifications = []
    db.notifications.unshift(notification)
    saveDB(db)
    return notification
  },

  markNotificationAsRead(id: string, tenantId: string): boolean {
    const tid = resolveTenantId(tenantId)
    const db = loadDB()
    const idx = (db.notifications || []).findIndex((n) => n.id === id && n.tenant_id === tid)
    if (idx === -1) return false
    db.notifications[idx].read = true
    saveDB(db)
    return true
  },

  markAllNotificationsAsRead(tenantId: string): void {
    const tid = resolveTenantId(tenantId)
    const db = loadDB()
    if (!db.notifications) return
    db.notifications.forEach((n) => {
      if (n.tenant_id === tid) n.read = true
    })
    saveDB(db)
  },

  clearReadNotifications(tenantId: string): void {
    const tid = resolveTenantId(tenantId)
    const db = loadDB()
    if (!db.notifications) return
    db.notifications = db.notifications.filter((n) => n.tenant_id !== tid || !n.read)
    saveDB(db)
  },

  // ── INTEGRATION SETTINGS ──────────────────────────────────────────────────

  getIntegrationStatus(tenantId: string, integrationId: string) {
    const tid = resolveTenantId(tenantId)
    const db = loadDB()
    if (!db.integrations) db.integrations = {}
    return db.integrations[`${tid}:${integrationId}`] || { connected: false, settings: {} }
  },

  updateIntegrationStatus(tenantId: string, integrationId: string, data: { connected: boolean; settings?: any }) {
    const tid = resolveTenantId(tenantId)
    const db = loadDB()
    if (!db.integrations) db.integrations = {}
    const key = `${tid}:${integrationId}`
    db.integrations[key] = {
      ...db.integrations[key],
      ...data,
      settings: { ...db.integrations[key]?.settings, ...data.settings }
    }
    saveDB(db)
    return db.integrations[key]
  }
}
