'use client'

export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen bg-slate-50 flex items-center justify-center p-8">
        <div className="text-center space-y-4">
          <h2 className="text-xl font-semibold text-slate-900">Erro critico</h2>
          <p className="text-sm text-slate-500">
            Ocorreu um erro critico na aplicacao. {error.message}
          </p>
          <button
            onClick={reset}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Recarregar
          </button>
        </div>
      </body>
    </html>
  )
}
