import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { buttonVariants } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Bot, Package, TrendingUp, ShoppingCart, Check, ArrowRight, Zap } from 'lucide-react'

export default async function LandingPage() {
  const { userId } = await auth()
  if (userId) {
    redirect('/dashboard')
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Nav */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center font-bold text-white text-sm">S</div>
            <span className="text-lg font-semibold text-slate-900">Stoqly</span>
          </div>
          <div className="hidden md:flex items-center gap-6">
            <Link href="#features" className="text-sm text-slate-600 hover:text-slate-900 cursor-pointer">Funcionalidades</Link>
            <Link href="/pricing" className="text-sm text-slate-600 hover:text-slate-900 cursor-pointer">Preços</Link>
            <Link href="/about" className="text-sm text-slate-600 hover:text-slate-900 cursor-pointer">Sobre</Link>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/sign-in" className="text-sm text-slate-600 hover:text-slate-900 cursor-pointer">
              Entrar
            </Link>
            <Link href="/sign-up" className={buttonVariants({ size: 'sm' })}>Começar grátis</Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-32 pb-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <Badge variant="secondary" className="mb-6 text-blue-600 bg-blue-50 border-blue-100">
            <Zap size={12} className="mr-1" />
            Gestão com IA conversacional
          </Badge>
          <h1 className="text-5xl sm:text-6xl font-bold text-slate-900 leading-tight mb-6">
            Gerencie seu negócio<br />
            <span className="text-blue-600">conversando com IA</span>
          </h1>
          <p className="text-xl text-slate-500 mb-10 max-w-2xl mx-auto leading-relaxed">
            Stoqly é o sistema de estoque e PDV mais simples do Brasil.
            Diga <em>&ldquo;vendi 5 Skol lata&rdquo;</em> e pronto &mdash; a venda é registrada.
          </p>
          <div className="flex items-center justify-center gap-3 flex-wrap">
            <Link href="/sign-up" className={buttonVariants({ size: 'lg' }) + ' h-12 px-8 text-base'}>
              Começar gratuitamente <ArrowRight size={16} className="ml-2" />
            </Link>
            <Link href="/pricing" className={buttonVariants({ variant: 'outline', size: 'lg' }) + ' h-12 px-8 text-base'}>
              Ver planos
            </Link>
          </div>
          <p className="text-xs text-slate-400 mt-4">Sem cartão. Setup em 3 minutos.</p>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 px-4 bg-slate-50">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-bold text-slate-900 text-center mb-4">
            Tudo que você precisa, sem complicação
          </h2>
          <p className="text-slate-500 text-center mb-12 max-w-xl mx-auto">
            Pensado para distribuidoras, restaurantes, farmácias, pet shops e qualquer negócio com estoque.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
               {
                icon: <Bot size={22} className="text-blue-600" />,
                title: 'Assistente IA',
                description: 'Registre vendas, consulte estoque e obtenha relatórios em português natural. Sem formulários complexos.',
              },
              {
                icon: <Package size={22} className="text-blue-600" />,
                title: 'Controle de Estoque',
                description: 'Alertas automáticos de reposição, histórico de movimentações e entrada de mercadoria simplificada.',
              },
              {
                icon: <ShoppingCart size={22} className="text-blue-600" />,
                title: 'PDV Simples',
                description: 'Registre vendas via PDV manual ou pelo chat da IA. Aceita PIX, dinheiro, débito e crédito.',
              },
              {
                icon: <TrendingUp size={22} className="text-blue-600" />,
                title: 'Dashboard em Tempo Real',
                description: 'Faturamento do dia, produtos mais vendidos e comparativo com períodos anteriores.',
              },
              {
                icon: <Zap size={22} className="text-blue-600" />,
                title: 'Multi-usuário',
                description: 'Convide vendedores e gerentes com permissões específicas. Cada um acessa só o que precisa.',
              },
              {
                icon: <Check size={22} className="text-blue-600" />,
                title: 'PWA Mobile',
                description: 'Instale como app no celular. Funciona em qualquer dispositivo sem precisar ir à loja de apps.',
              },
            ].map((f) => (
              <div key={f.title} className="bg-white rounded-xl border border-slate-200 p-6 hover:shadow-md transition-shadow">
                <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center mb-4">
                  {f.icon}
                </div>
                <h3 className="font-semibold text-slate-900 mb-2">{f.title}</h3>
                <p className="text-sm text-slate-500 leading-relaxed">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-slate-900 mb-4">Pronto para simplificar?</h2>
          <p className="text-slate-500 mb-8">Crie sua conta e configure seu negócio em menos de 3 minutos.</p>
          <Link href="/sign-up" className={buttonVariants({ size: 'lg' }) + ' h-12 px-8 text-base'}>
            Criar conta gratuita <ArrowRight size={16} className="ml-2" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-100 py-8 px-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between text-sm text-slate-400">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-blue-600 rounded flex items-center justify-center font-bold text-white text-xs">S</div>
            <span>Stoqly</span>
          </div>
          <div className="flex gap-4">
            <Link href="/pricing" className="hover:text-slate-600 cursor-pointer">Preços</Link>
            <Link href="/sign-in" className="hover:text-slate-600 cursor-pointer">Entrar</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
