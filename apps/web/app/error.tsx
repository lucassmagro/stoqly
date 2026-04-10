'use client'

import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { AlertTriangle } from 'lucide-react'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('App error:', error)
  }, [error])

  return (
    <div className="flex flex-col items-center justify-center min-h-screen gap-4 p-8">
      <AlertTriangle className="h-12 w-12 text-red-500" />
      <h2 className="text-xl font-semibold text-slate-900">Erro inesperado</h2>
      <p className="text-sm text-slate-500 text-center max-w-md">
        Ocorreu um erro inesperado. Tente recarregar a pagina.
      </p>
      <Button onClick={reset}>Tentar novamente</Button>
    </div>
  )
}
