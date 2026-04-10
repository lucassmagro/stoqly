'use client'

import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { AlertTriangle } from 'lucide-react'

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('Dashboard error:', error)
  }, [error])

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
      <AlertTriangle className="h-12 w-12 text-amber-500" />
      <h2 className="text-xl font-semibold text-slate-900">Algo deu errado</h2>
      <p className="text-sm text-slate-500 text-center max-w-md">
        Ocorreu um erro ao carregar esta pagina. Tente novamente ou entre em contato com o suporte.
      </p>
      <Button onClick={reset}>Tentar novamente</Button>
    </div>
  )
}
