/**
 * scripts/test-ifood-sync.ts
 * 
 * Simula uma venda para testar o gatilho de sincronização com o iFood.
 */
import { ifood } from '../apps/web/lib/integrations/ifood'
import { LocalDB } from '../apps/web/lib/local-db'

async function runTest() {
  console.log('🚀 Iniciando teste de sincronização iFood...\n')

  const TEST_PRODUCT_ID = 'skol-lata' // ID mapeado no mock do ifood.ts
  const TEST_ORG_ID = 'mock_org_id'

  // 1. Verificar estoque inicial
  const product = LocalDB.getProductById(TEST_PRODUCT_ID, TEST_ORG_ID)
  console.log(`📦 Estoque inicial de ${product?.name}: ${product?.stock_current}`)

  // 2. Simular uma venda via LocalDB (isso deve disparar o log se chamado pelo fluxo da API)
  // Como estamos rodando o script fora do request do Next.js, chamamos o cliente ifood diretamente
  // para simular o que a rota /api/sales/route.ts faria.

  console.log('\n🛒 Simulando venda de 2 unidades...')
  const newStock = (product?.stock_current || 10) - 2
  
  await ifood.syncProductStock(TEST_PRODUCT_ID, newStock)

  // 3. Simular quebra de estoque (estoque = 0)
  console.log('\n⚠️ Simulando quebra de estoque (estoque = 0)...')
  await ifood.pauseProduct(TEST_PRODUCT_ID)

  // 4. Verificar logs no LocalDB
  const logs = LocalDB.getIntegrationLogs('ifood')
  console.log('\n📋 Logs de Integração Gerados:')
  logs.forEach(log => {
    console.log(`   [${log.timestamp}] [${log.type}] ${log.message}`)
  })

  if (logs.length >= 2) {
    console.log('\n✨ Teste concluído com sucesso! Gatilhos iFood funcionando.')
  } else {
    console.error('\n❌ Erro: Logs de integração não encontrados.')
  }
}

runTest().catch(console.error)
