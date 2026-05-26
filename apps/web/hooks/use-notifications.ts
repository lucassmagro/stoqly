import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

export interface Notification {
  id: string
  tenant_id: string
  type: 'estoque_critico' | 'venda_realizada' | 'ifood_sync' | 'entrada_estoque' | 'produto_zerado'
  title: string
  message: string
  read: boolean
  link: string | null
  created_at: string
}

interface NotificationResponse {
  notifications: Notification[]
  total: number
  page: number
  limit: number
}

export function useNotifications(filters: { page?: number; limit?: number; type?: string; read?: boolean } = {}) {
  const queryClient = useQueryClient()

  const query = useQuery<NotificationResponse>({
    queryKey: ['notifications', filters],
    queryFn: async () => {
      const params = new URLSearchParams()
      if (filters.page) params.set('page', filters.page.toString())
      if (filters.limit) params.set('limit', filters.limit.toString())
      if (filters.type) params.set('type', filters.type)
      if (filters.read !== undefined) params.set('read', filters.read.toString())

      const res = await fetch(`/api/notifications?${params.toString()}`)
      if (!res.ok) throw new Error('Failed to fetch notifications')
      return res.json()
    },
    refetchInterval: 30000, // Polling a cada 30 segundos
  })

  const markAsRead = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch('/api/notifications', {
        method: 'PATCH',
        body: JSON.stringify({ id }),
      })
      if (!res.ok) throw new Error('Failed to mark as read')
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })

  const markAllAsRead = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/notifications', {
        method: 'PATCH',
        body: JSON.stringify({ all: true }),
      })
      if (!res.ok) throw new Error('Failed to mark all as read')
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })

  const clearRead = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/notifications', {
        method: 'DELETE',
      })
      if (!res.ok) throw new Error('Failed to clear read notifications')
      return res.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })

  return {
    ...query,
    markAsRead,
    markAllAsRead,
    clearRead,
  }
}
