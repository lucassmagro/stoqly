import { createClient } from '@supabase/supabase-js'
import * as fs from 'fs'
import * as path from 'path'
import * as crypto from 'crypto'

// Função simples para carregar o .env.local sem depender do pacote dotenv
function loadEnv() {
  const envPath = path.resolve(process.cwd(), 'apps', 'web', '.env.local')
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, 'utf8')
    content.split(/\r?\n/).forEach(line => {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith('#')) return
      const idx = trimmed.indexOf('=')
      if (idx > 0) {
        const key = trimmed.slice(0, idx).trim()
        let val = trimmed.slice(idx + 1).trim()
        if (val.startsWith('"') && val.endsWith('"')) val = val.slice(1, -1)
        if (!process.env[key]) process.env[key] = val
      }
    })
  }
}

loadEnv()

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing SUPABASE env vars. Verifique seu .env.local')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey)

async function seed() {
  console.log('Buscando tenants...')
  let { data: tenants, error: tErr } = await supabase.from('tenants').select('id, name')
  
  if (tErr || !tenants || tenants.length === 0) {
    console.log('Nenhum tenant encontrado. Criando um tenant mock...')
    const mockTenantId = 'mock_org_id'
    const { error: insertErr } = await supabase.from('tenants').insert({
      id: mockTenantId,
      name: 'Mock Dev Store',
      slug: 'mock-dev-store',
      business_type: 'distributor',
      plan: 'pro'
    })
    
    if (insertErr) {
      console.error('Falha ao criar tenant mock:', insertErr)
      return
    }
    tenants = [{ id: mockTenantId, name: 'Mock Dev Store' }]
  }

  // Pegamos o tenant atual onde o usuário dev provavelmente está
  const tenantId = tenants[0].id
  console.log(`Usando tenant: ${tenants[0].name} (${tenantId})`)

  console.log('Buscando produtos...')
  let { data: products, error: pErr } = await supabase.from('products').select('*').eq('tenant_id', tenantId)
  
  if (pErr || !products || products.length === 0) {
    console.log('Nenhum produto encontrado. Criando produtos mock...')
    const sampleProducts = [
      { tenant_id: tenantId, name: 'Ração Golden 15kg', category: 'Alimentação', unit: 'un', sell_price: 150.0, stock_current: 2, stock_min: 5 },
      { tenant_id: tenantId, name: 'Antipulgas Bravecto', category: 'Medicamentos', unit: 'un', sell_price: 180.0, stock_current: 0, stock_min: 10 },
      { tenant_id: tenantId, name: 'Shampoo Neutro 500ml', category: 'Higiene', unit: 'un', sell_price: 25.0, stock_current: 15, stock_min: 5 },
      { tenant_id: tenantId, name: 'Coleira Peitoral', category: 'Acessórios', unit: 'un', sell_price: 45.0, stock_current: 8, stock_min: 5 },
      { tenant_id: tenantId, name: 'Brinquedo Mordedor', category: 'Acessórios', unit: 'un', sell_price: 15.0, stock_current: 20, stock_min: 10 },
      { tenant_id: tenantId, name: 'Cerveja Lata 350ml', category: 'Bebidas', unit: 'un', sell_price: 5.50, stock_current: 100, stock_min: 24 }
    ]
    const { error: prodErr } = await supabase.from('products').insert(sampleProducts)
    if (prodErr) {
      console.error('Erro ao criar produtos:', prodErr)
      return
    }
    
    const { data: newProds } = await supabase.from('products').select('*').eq('tenant_id', tenantId)
    products = newProds
  }

  console.log(`Encontrados ${products.length} produtos. Limpando vendas antigas...`)
  await supabase.from('sales').delete().eq('tenant_id', tenantId)

  const salesToInsert = []
  const itemsToInsert = []

  const now = new Date()
  
  // Gerar ~150 vendas nos ultimos 30 dias
  for (let i = 0; i < 150; i++) {
    const pastDays = Math.floor(Math.random() * 30)
    // Distribuir vendas ao longo do dia comercial
    const hour = Math.floor(Math.random() * 10) + 9 // 9h as 18h
    const minute = Math.floor(Math.random() * 60)
    
    const saleDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - pastDays, hour, minute)
    
    const saleId = crypto.randomUUID()
    
    // Entre 1 e 5 produtos diferentes por venda
    const numItems = Math.floor(Math.random() * 5) + 1
    let total = 0
    
    const saleItems = []
    // Selecionar produtos diferentes embaralhando
    const shuffledProducts = [...products].sort(() => 0.5 - Math.random())
    const selectedProducts = shuffledProducts.slice(0, numItems)

    for(const product of selectedProducts) {
      const quantity = Math.floor(Math.random() * 4) + 1
      const unitPrice = Number(product.sell_price)
      total += quantity * unitPrice
      
      saleItems.push({
        sale_id: saleId,
        product_id: product.id,
        quantity,
        unit_price: unitPrice,
        unit_cost: product.cost_price || (unitPrice * 0.5)
      })
    }

    const methods = ['pix', 'credit', 'debit', 'cash']
    salesToInsert.push({
      id: saleId,
      tenant_id: tenantId,
      total,
      payment_method: methods[Math.floor(Math.random() * methods.length)],
      status: 'confirmed',
      created_at: saleDate.toISOString(),
      updated_at: saleDate.toISOString()
    })
    
    itemsToInsert.push(...saleItems)
  }

  console.log('Inserindo vendas...')
  const { error: sErr } = await supabase.from('sales').insert(salesToInsert)
  if (sErr) {
    console.error('Erro vendas:', sErr)
    return
  }
  
  console.log('Inserindo itens das vendas...')
  const { error: siErr } = await supabase.from('sale_items').insert(itemsToInsert)
  if (siErr) {
    console.error('Erro itens:', siErr)
    return
  }

  console.log(`Sucesso! ${salesToInsert.length} vendas criadas com ${itemsToInsert.length} itens.`)
}

seed().catch(console.error)
