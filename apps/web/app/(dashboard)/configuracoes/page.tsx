import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { PageHeader } from '@/components/shared/page-header'
import { Badge } from '@/components/ui/badge'
import { ManageBillingButton } from '@/components/settings/manage-billing-button'
import { PLANS } from '@/lib/stripe/plans'
import { formatCurrency } from '@/lib/utils'
import { BUSINESS_TEMPLATES } from '@/lib/onboarding/templates'
import { Check } from 'lucide-react'

export const metadata = { title: 'Configurações' }

export default async function ConfiguracoesPage() {
  const { orgId, orgRole } = await auth()
  if (!orgId) redirect('/dashboard')

  const supabase = await createServerSupabaseClient()
  const { data: tenant } = await supabase
    .from('tenants')
    .select('*')
    .eq('id', orgId)
    .single()

  const plan = tenant?.plan ?? 'starter'
  const planConfig = PLANS[plan as keyof typeof PLANS]
  const businessType = tenant?.business_type ?? 'other'
  const businessLabel = BUSINESS_TEMPLATES[businessType as keyof typeof BUSINESS_TEMPLATES]?.label ?? businessType
  const isAdmin = orgRole === 'org:admin'

  return (
    <div className="space-y-8 max-w-2xl">
      <PageHeader title="Configurações" description="Informações do negócio e plano" />

      {/* Info do negócio */}
      <div className="bg-white rounded-lg border border-slate-200 p-6">
        <h2 className="text-sm font-semibold text-slate-900 mb-4">Seu negócio</h2>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-slate-500 mb-0.5">Tipo de negócio</p>
            <p className="font-medium text-slate-900">{businessLabel}</p>
          </div>
          <div>
            <p className="text-slate-500 mb-0.5">Plano atual</p>
            <Badge>{planConfig?.name ?? plan}</Badge>
          </div>
          <div>
            <p className="text-slate-500 mb-0.5">Categorias configuradas</p>
            <p className="font-medium text-slate-900">
              {(tenant?.custom_categories ?? []).length} categorias
            </p>
          </div>
          <div>
            <p className="text-slate-500 mb-0.5">Unidades configuradas</p>
            <p className="font-medium text-slate-900">
              {(tenant?.custom_units ?? []).length} unidades
            </p>
          </div>
        </div>

        {tenant?.custom_categories?.length > 0 && (
          <div className="mt-4">
            <p className="text-xs text-slate-500 mb-2">Categorias</p>
            <div className="flex flex-wrap gap-1.5">
              {(tenant.custom_categories as string[]).map((c: string) => (
                <Badge key={c} variant="secondary" className="text-xs font-normal">{c}</Badge>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Plano e billing */}
      {isAdmin && (
        <div className="bg-white rounded-lg border border-slate-200 p-6">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Plano e cobrança</h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {Object.entries(PLANS).map(([key, p]) => {
              const isCurrentPlan = key === plan
              return (
                <div
                  key={key}
                  className={`rounded-lg border p-4 ${isCurrentPlan ? 'border-blue-500 bg-blue-50' : 'border-slate-200'}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-semibold text-slate-900">{p.name}</span>
                    {isCurrentPlan && <Badge className="text-xs">Atual</Badge>}
                  </div>
                  <p className="text-xl font-bold text-slate-900 mb-3">
                    {formatCurrency(p.price)}<span className="text-xs font-normal text-slate-500">/mês</span>
                  </p>
                  <ul className="space-y-1">
                    {p.features.map((f) => (
                      <li key={f} className="flex items-start gap-1.5 text-xs text-slate-600">
                        <Check size={12} className="text-emerald-500 mt-0.5 shrink-0" />
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>

          <div className="mt-4 flex gap-3">
            {tenant?.stripe_subscription_id ? (
              <ManageBillingButton />
            ) : (
              <ManageBillingButton label="Assinar agora" />
            )}
          </div>
        </div>
      )}
    </div>
  )
}
