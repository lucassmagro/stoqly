import Link from 'next/link'
import { buttonVariants } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { PLANS } from '@/lib/stripe/plans'
import { formatCurrency } from '@/lib/utils'
import { Check, ArrowLeft } from 'lucide-react'

export const metadata = { title: 'Planos e preços' }

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Nav */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 cursor-pointer">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center font-bold text-white text-sm">S</div>
            <span className="text-lg font-semibold text-slate-900">Stoqly</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/sign-in" className="text-sm text-slate-600 hover:text-slate-900 cursor-pointer">Entrar</Link>
            <Link href="/sign-up" className={buttonVariants({ size: 'sm' })}>Começar grátis</Link>
          </div>
        </div>
      </nav>

      <main className="pt-28 pb-20 px-4">
        <div className="max-w-5xl mx-auto">
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 mb-8 cursor-pointer">
            <ArrowLeft size={14} />
            Voltar
          </Link>

          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold text-slate-900 mb-3">Planos simples e transparentes</h1>
            <p className="text-lg text-slate-500">Comece grátis por 14 dias. Cancele quando quiser.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {Object.entries(PLANS).map(([key, plan], idx) => {
              const isPopular = idx === 1
              return (
                <div
                  key={key}
                  className={`rounded-2xl border p-7 flex flex-col ${
                    isPopular
                      ? 'border-blue-500 shadow-xl shadow-blue-100 relative'
                      : 'border-slate-200'
                  }`}
                >
                  {isPopular && (
                    <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-blue-600 text-white text-xs px-3">
                      Mais popular
                    </Badge>
                  )}
                  <div className="mb-6">
                    <h2 className="text-xl font-bold text-slate-900 mb-1">{plan.name}</h2>
                    <div className="flex items-baseline gap-1">
                      <span className="text-4xl font-bold text-slate-900">{formatCurrency(plan.price)}</span>
                      <span className="text-slate-500 text-sm">/mês</span>
                    </div>
                  </div>
                  <ul className="space-y-3 flex-1 mb-8">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2.5">
                        <Check size={16} className="text-emerald-500 mt-0.5 shrink-0" />
                        <span className="text-sm text-slate-600">{f}</span>
                      </li>
                    ))}
                  </ul>
                  <Link
                    href="/sign-up"
                    className={buttonVariants({ variant: isPopular ? 'default' : 'outline' }) + ' w-full text-center'}
                  >
                    Começar agora
                  </Link>
                </div>
              )
            })}
          </div>

          <p className="text-center text-sm text-slate-400 mt-10">
            Todos os planos incluem 14 dias gratuitos. Sem taxa de configuração. Dados seguros com RLS e criptografia.
          </p>
        </div>
      </main>
    </div>
  )
}
