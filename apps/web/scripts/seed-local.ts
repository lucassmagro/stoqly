/**
 * Script para popular o LocalDB com dados de teste.
 * Execute com: npx tsx apps/web/scripts/seed-local.ts
 */
import * as fs from 'fs'
import * as path from 'path'
import { randomUUID } from 'crypto'

const DB_PATH = path.resolve(process.cwd(), '.tmp', 'mock-db.json')

// Tenant ID mock — mesmo valor que o middleware injeta quando orgId está vazio em dev
const TENANT_ID = 'mock_org_id'
const USER_ID = 'user_dev_seed'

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

const now = new Date()
const products: Product[] = [
  { id: randomUUID(), tenant_id: TENANT_ID, name: 'Heineken Lata 350ml', category: 'Cerveja', unit: 'un', sell_price: 6.50, cost_price: 3.80, stock_current: 63, stock_min: 24, stock_max: null, barcode: null, active: true, created_at: now.toISOString(), updated_at: now.toISOString() },
  { id: randomUUID(), tenant_id: TENANT_ID, name: 'Brahma Chopp Lata 350ml', category: 'Cerveja', unit: 'un', sell_price: 5.00, cost_price: 2.80, stock_current: 57, stock_min: 24, stock_max: null, barcode: null, active: true, created_at: now.toISOString(), updated_at: now.toISOString() },
  { id: randomUUID(), tenant_id: TENANT_ID, name: 'Amstel Lata 350ml', category: 'Cerveja', unit: 'un', sell_price: 5.00, cost_price: 2.70, stock_current: 60, stock_min: 12, stock_max: null, barcode: null, active: true, created_at: now.toISOString(), updated_at: now.toISOString() },
  { id: randomUUID(), tenant_id: TENANT_ID, name: 'Spaten Lata 350ml', category: 'Cerveja', unit: 'un', sell_price: 6.00, cost_price: 3.50, stock_current: 5, stock_min: 12, stock_max: null, barcode: null, active: true, created_at: now.toISOString(), updated_at: now.toISOString() },
  { id: randomUUID(), tenant_id: TENANT_ID, name: 'Budweiser Lata 350ml', category: 'Cerveja', unit: 'un', sell_price: 5.50, cost_price: 3.00, stock_current: 59, stock_min: 24, stock_max: null, barcode: null, active: true, created_at: now.toISOString(), updated_at: now.toISOString() },
  { id: randomUUID(), tenant_id: TENANT_ID, name: 'Corona Long Neck 330ml', category: 'Cerveja', unit: 'un', sell_price: 9.00, cost_price: 5.50, stock_current: 4, stock_min: 12, stock_max: null, barcode: null, active: true, created_at: now.toISOString(), updated_at: now.toISOString() },
  { id: randomUUID(), tenant_id: TENANT_ID, name: 'Monster Original 473ml', category: 'Energético', unit: 'un', sell_price: 12.00, cost_price: 7.00, stock_current: 7, stock_min: 4, stock_max: null, barcode: null, active: true, created_at: now.toISOString(), updated_at: now.toISOString() },
  { id: randomUUID(), tenant_id: TENANT_ID, name: 'Red Bull Original 250ml', category: 'Energético', unit: 'un', sell_price: 12.00, cost_price: 7.50, stock_current: 7, stock_min: 6, stock_max: null, barcode: null, active: true, created_at: now.toISOString(), updated_at: now.toISOString() },
  { id: randomUUID(), tenant_id: TENANT_ID, name: 'Monster Violet 473ml', category: 'Energético', unit: 'un', sell_price: 12.00, cost_price: 7.00, stock_current: 1, stock_min: 4, stock_max: null, barcode: null, active: true, created_at: now.toISOString(), updated_at: now.toISOString() },
  { id: randomUUID(), tenant_id: TENANT_ID, name: 'Coca-Cola Lata 350ml', category: 'Refrigerante', unit: 'un', sell_price: 5.00, cost_price: 2.80, stock_current: 12, stock_min: 12, stock_max: null, barcode: null, active: true, created_at: now.toISOString(), updated_at: now.toISOString() },
  { id: randomUUID(), tenant_id: TENANT_ID, name: 'Guaraná Antarctica 2L', category: 'Refrigerante', unit: 'un', sell_price: 12.00, cost_price: 7.00, stock_current: 5, stock_min: 4, stock_max: null, barcode: null, active: true, created_at: now.toISOString(), updated_at: now.toISOString() },
  { id: randomUUID(), tenant_id: TENANT_ID, name: 'Coca-Cola Zero 600ml', category: 'Refrigerante', unit: 'un', sell_price: 7.50, cost_price: 4.50, stock_current: 0, stock_min: 6, stock_max: null, barcode: null, active: true, created_at: now.toISOString(), updated_at: now.toISOString() },
  { id: randomUUID(), tenant_id: TENANT_ID, name: 'Del Valle Maracujá 290ml', category: 'Suco', unit: 'un', sell_price: 5.50, cost_price: 3.00, stock_current: 9, stock_min: 4, stock_max: null, barcode: null, active: true, created_at: now.toISOString(), updated_at: now.toISOString() },
  { id: randomUUID(), tenant_id: TENANT_ID, name: 'Smirnoff Ice', category: 'Ice', unit: 'un', sell_price: 10.00, cost_price: 6.00, stock_current: 8, stock_min: 6, stock_max: null, barcode: null, active: true, created_at: now.toISOString(), updated_at: now.toISOString() },
  { id: randomUUID(), tenant_id: TENANT_ID, name: 'Mascate Melancia Lata', category: 'Outros', unit: 'un', sell_price: 13.00, cost_price: 8.00, stock_current: 14, stock_min: 6, stock_max: null, barcode: null, active: true, created_at: now.toISOString(), updated_at: now.toISOString() },
]

interface Sale { id: string; tenant_id: string; user_id: string; channel: string; payment_method: string; subtotal: number; discount: number; total: number; status: string; created_at: string; updated_at: string }
interface SaleItem { id: string; sale_id: string; product_id: string; quantity: number; unit_price: number; unit_cost: number | null; total: number }

const sales: Sale[] = []
const saleItems: SaleItem[] = []

// Gerar 30 vendas nos últimos 7 dias
const paymentMethods = ['pix', 'cash', 'debit', 'credit']
for (let i = 0; i < 30; i++) {
  const saleDate = new Date(now.getTime() - Math.random() * 7 * 24 * 60 * 60 * 1000)
  const saleId = randomUUID()
  
  const numItems = Math.floor(Math.random() * 4) + 1
  const shuffled = [...products].sort(() => 0.5 - Math.random())
  const selected = shuffled.slice(0, numItems)
  
  let subtotal = 0
  const items: SaleItem[] = selected.map(p => {
    const qty = Math.floor(Math.random() * 5) + 1
    const item: SaleItem = {
      id: randomUUID(),
      sale_id: saleId,
      product_id: p.id,
      quantity: qty,
      unit_price: p.sell_price,
      unit_cost: p.cost_price,
      total: qty * p.sell_price,
    }
    subtotal += item.total
    return item
  })
  
  sales.push({
    id: saleId,
    tenant_id: TENANT_ID,
    user_id: USER_ID,
    channel: 'counter',
    payment_method: paymentMethods[Math.floor(Math.random() * paymentMethods.length)],
    subtotal,
    discount: 0,
    total: subtotal,
    status: 'confirmed',
    created_at: saleDate.toISOString(),
    updated_at: saleDate.toISOString(),
  })
  saleItems.push(...items)
}

// Atualizar estoques com base nas vendas
const stockDeductions: Record<string, number> = {}
saleItems.forEach(item => {
  stockDeductions[item.product_id] = (stockDeductions[item.product_id] ?? 0) + item.quantity
})
for (const p of products) {
  p.stock_current = Math.max(0, p.stock_current - (stockDeductions[p.id] ?? 0))
}

const dir = path.dirname(DB_PATH)
if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })

const db = { products, sales, sale_items: saleItems }
fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8')

console.log(`✅ LocalDB criado em ${DB_PATH}`)
console.log(`   📦 ${products.length} produtos`)
console.log(`   🛒 ${sales.length} vendas`)
console.log(`   📋 ${saleItems.length} itens de venda`)
console.log(`   ⚠️  Alertas de estoque: ${products.filter(p => p.stock_current <= p.stock_min).map(p => p.name).join(', ')}`)
console.log(`\n✨ Tenant ID usado: ${TENANT_ID}`)
console.log('   (O app usará este tenant quando o usuário não tem orgId no Clerk)')
