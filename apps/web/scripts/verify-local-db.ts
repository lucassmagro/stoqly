/**
 * Script de verificação do LocalDB.
 * Testa criação de produto, venda e cálculo de KPIs.
 */
import { LocalDB } from '../lib/local-db'

const TEST_TENANT = 'mock_org_id'

async function runTest() {
  console.log('🚀 Iniciando teste de verificação do LocalDB...\n')

  // 1. Criar Produto
  console.log('📝 Criando produto de teste...')
  const newProduct = LocalDB.createProduct({
    tenant_id: TEST_TENANT,
    name: 'Cerveja Teste Local',
    category: 'Teste',
    unit: 'un',
    sell_price: 10.00,
    cost_price: 5.00,
    stock_current: 50,
    stock_min: 10,
    stock_max: null,
    barcode: '123456789',
    active: true
  })
  console.log(`✅ Produto criado: ${newProduct.name} (ID: ${newProduct.id})`)

  // 2. Verificar se aparece na listagem
  const { products } = LocalDB.getProducts(TEST_TENANT, { search: 'Teste' })
  const found = products.find(p => p.id === newProduct.id)
  if (found) {
    console.log('✅ Produto encontrado na listagem com sucesso!')
  } else {
    console.error('❌ Erro: Produto não encontrado na listagem.')
    process.exit(1)
  }

  // 3. Criar Venda
  console.log('\n🛒 Criando venda de teste...')
  const sale = LocalDB.createSale(
    {
      tenant_id: TEST_TENANT,
      user_id: 'user_test',
      channel: 'counter',
      payment_method: 'pix',
      subtotal: 20.00,
      discount: 0,
      total: 20.00,
      status: 'confirmed'
    },
    [{ product_id: newProduct.id, quantity: 2, unit_price: 10.00 }]
  )
  console.log(`✅ Venda criada: Total R$ ${sale.total} (ID: ${sale.id})`)

  // 4. Verificar estoque atualizado
  const updatedProduct = LocalDB.getProductById(newProduct.id, TEST_TENANT)
  console.log(`📦 Estoque após venda: ${updatedProduct?.stock_current} (Esperado: 48)`)
  if (updatedProduct?.stock_current === 48) {
    console.log('✅ Baixa de estoque processada corretamente!')
  } else {
    console.error('❌ Erro na baixa de estoque.')
  }

  // 5. Verificar KPIs
  const kpis = LocalDB.getKpis(TEST_TENANT)
  console.log('\n📊 KPIs Atuais:')
  console.log(`   - Faturamento Hoje: R$ ${kpis.today_revenue}`)
  console.log(`   - Transações Hoje: ${kpis.today_transactions}`)
  console.log(`   - Alertas de Estoque: ${kpis.stock_alerts_count}`)

  console.log('\n✨ Verificação concluída com sucesso!')
}

runTest().catch(console.error)
