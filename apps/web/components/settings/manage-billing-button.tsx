'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { CreditCard } from 'lucide-react'

export function ManageBillingButton({ label = 'Gerenciar assinatura' }: { label?: string }) {
  const [loading, setLoading] = useState(false)

  const handleClick = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/billing/portal', { method: 'POST' })
      if (!res.ok) {
        const err = await res.json()
        toast.error(err.error ?? 'Erro ao abrir portal de cobrança')
        return
      }
      const { url } = await res.json()
      window.location.href = url
    } catch {
      toast.error('Erro de conexão')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Button variant="outline" onClick={handleClick} disabled={loading}>
      <CreditCard size={15} className="mr-1.5" />
      {loading ? 'Abrindo...' : label}
    </Button>
  )
}
