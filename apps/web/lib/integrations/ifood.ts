/**
 * lib/integrations/ifood.ts
 * 
 * Integração com a Merchant API do iFood (v1.0)
 * Documentação: https://developer.ifood.com.br/
 */

import { LocalDB } from '../local-db'

interface IFoodConfig {
  clientId: string
  clientSecret: string
  merchantId: string
}

interface IFoodTokenResponse {
  accessToken: string
  expiresIn: number
}

class IFoodClient {
  private config: IFoodConfig | null = null
  private token: string | null = null
  private tokenExpiry: number = 0

  constructor() {
    this.config = {
      clientId: process.env.IFOOD_CLIENT_ID || '',
      clientSecret: process.env.IFOOD_CLIENT_SECRET || '',
      merchantId: process.env.IFOOD_MERCHANT_ID || ''
    }
  }

  private isSimulation(): boolean {
    return !this.config?.clientId || !this.config?.clientSecret
  }

  async getAccessToken(): Promise<string> {
    if (this.isSimulation()) return 'simulated-token'
    
    if (this.token && Date.now() < this.tokenExpiry) {
      return this.token
    }

    try {
      const params = new URLSearchParams()
      params.append('grant_type', 'client_credentials')
      params.append('client_id', this.config!.clientId)
      params.append('client_secret', this.config!.clientSecret)

      const response = await fetch('https://merchant-api.ifood.com.br/authentication/v1.0/oauth/token', {
        method: 'POST',
        body: params,
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
      })

      if (!response.ok) throw new Error('Falha na autenticação com iFood')

      const data = await response.json() as IFoodTokenResponse
      this.token = data.accessToken
      this.tokenExpiry = Date.now() + (data.expiresIn * 1000) - 60000 // 1 min buffer
      return this.token
    } catch (error) {
      console.error('[iFood] Auth Error:', error)
      throw error
    }
  }

  /**
   * Atualiza a quantidade de estoque de um item no iFood
   */
  async syncProductStock(productId: string, quantity: number): Promise<boolean> {
    const mapping = this.getMapping(productId)
    if (!mapping) return false

    console.log(`[iFood] Sincronizando estoque: StoqlyID ${productId} -> iFoodID ${mapping.externalId} | Qtd: ${quantity}`)

    if (this.isSimulation()) {
      this.logEvent(productId, 'STOCK_SYNC', `Simulação: Estoque atualizado para ${quantity}`)
      return true
    }

    try {
      const token = await this.getAccessToken()
      const response = await fetch(`https://merchant-api.ifood.com.br/catalog/v1.0/merchants/${this.config!.merchantId}/items/${mapping.externalId}/stock`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          stock: quantity,
          infinite: false
        })
      })

      if (response.ok) {
        this.logEvent(productId, 'STOCK_SYNC', `Sucesso: Estoque atualizado para ${quantity}`)
        return true
      }

      const errorData = await response.json()
      this.logEvent(productId, 'ERROR', `Erro iFood: ${JSON.stringify(errorData)}`)
      return false
    } catch (error) {
      console.error('[iFood] Sync Error:', error)
      return false
    }
  }

  /**
   * Pausa um produto no iFood (Indisponível)
   */
  async pauseProduct(productId: string): Promise<boolean> {
    return this.updateStatus(productId, 'UNAVAILABLE')
  }

  /**
   * Reativa um produto no iFood (Disponível)
   */
  async resumeProduct(productId: string): Promise<boolean> {
    return this.updateStatus(productId, 'AVAILABLE')
  }

  private async updateStatus(productId: string, status: 'AVAILABLE' | 'UNAVAILABLE'): Promise<boolean> {
    const mapping = this.getMapping(productId)
    if (!mapping) return false

    console.log(`[iFood] Atualizando status: StoqlyID ${productId} -> iFoodID ${mapping.externalId} | Status: ${status}`)

    if (this.isSimulation()) {
      this.logEvent(productId, 'STATUS_UPDATE', `Simulação: Status alterado para ${status}`)
      return true
    }

    try {
      const token = await this.getAccessToken()
      const response = await fetch(`https://merchant-api.ifood.com.br/catalog/v1.0/merchants/${this.config!.merchantId}/items/${mapping.externalId}/status`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status })
      })

      if (response.ok) {
        this.logEvent(productId, 'STATUS_UPDATE', `Sucesso: Status alterado para ${status}`)
        return true
      }

      return false
    } catch (error) {
      console.error('[iFood] Status Update Error:', error)
      return false
    }
  }

  // MOCK de Mapeamento (Em produção, isso viria do DB)
  private getMapping(productId: string) {
    // Para teste, vamos mapear qualquer produto que contenha "Cerveja" ou IDs específicos
    const mockMappings: Record<string, string> = {
      'skol-lata': 'ifood-item-123',
      'brahma-600': 'ifood-item-456'
    }
    
    // Fallback para permitir testes com qualquer ID em dev
    if (process.env.NODE_ENV === 'development') {
      return { externalId: mockMappings[productId] || `ifood-gen-${productId.slice(0, 8)}` }
    }
    
    return null
  }

  private logEvent(productId: string, type: string, message: string) {
    // Em dev, salvamos no LocalDB para mostrar no painel de integrações
    if (process.env.NODE_ENV === 'development') {
      // @ts-ignore - Estendendo LocalDB dinamicamente para logs de integração
      LocalDB.addIntegrationLog?.({
        integration: 'ifood',
        productId,
        type,
        message,
        timestamp: new Date().toISOString()
      })
    }
    console.log(`[iFood Log] [${type}] ${message}`)
  }
}

export const ifood = new IFoodClient()
