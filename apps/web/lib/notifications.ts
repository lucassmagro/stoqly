import { createServerSupabaseClient } from '@/lib/supabase/server'
import { LocalDB } from '@/lib/local-db'

export type NotificationType = 
  | 'estoque_critico' 
  | 'venda_realizada' 
  | 'ifood_sync' 
  | 'entrada_estoque' 
  | 'produto_zerado'

interface CreateNotificationParams {
  tenantId: string
  type: NotificationType
  title: string
  message: string
  link?: string
}

export const notificationService = {
  async createNotification({ tenantId, type, title, message, link }: CreateNotificationParams) {
    try {
      const supabase = await createServerSupabaseClient()
      const { data, error } = await supabase
        .from('notifications')
        .insert({
          tenant_id: tenantId,
          type,
          title,
          message,
          link,
          read: false
        })
        .select()
        .single()

      if (error) throw error

      // Se WhatsApp estiver conectado, simular envio de mensagem
      const whatsappStatus = LocalDB.getIntegrationStatus(tenantId, 'whatsapp')
      if (whatsappStatus.connected) {
        LocalDB.addIntegrationLog({
          integration: 'whatsapp',
          productId: type === 'estoque_critico' || type === 'produto_zerado' ? 'STOCK' : 'SALE',
          type: 'SUCCESS',
          message: `[WhatsApp] Notificação enviada: ${title}. ${message}`,
          timestamp: new Date().toISOString()
        })
      }

      return data
    } catch (err) {
      console.error('Error creating notification in Supabase, falling back to LocalDB:', err)
      const data = LocalDB.createNotification({
        tenant_id: tenantId,
        type,
        title,
        message,
        link: link ?? null
      })

      // Se WhatsApp estiver conectado, simular envio de mensagem (mesmo no fallback)
      const whatsappStatus = LocalDB.getIntegrationStatus(tenantId, 'whatsapp')
      if (whatsappStatus.connected) {
        LocalDB.addIntegrationLog({
          integration: 'whatsapp',
          productId: type === 'estoque_critico' || type === 'produto_zerado' ? 'STOCK' : 'SALE',
          type: 'SUCCESS',
          message: `[WhatsApp] Notificação enviada: ${title}. ${message}`,
          timestamp: new Date().toISOString()
        })
      }

      return data
    }
  }
}
