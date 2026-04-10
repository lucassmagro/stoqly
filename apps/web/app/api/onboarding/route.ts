import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { getTemplate, type BusinessType } from '@/lib/onboarding/templates'
import { z } from 'zod'

const onboardingSchema = z.object({
  businessType: z.enum([
    'distributor', 'restaurant', 'pharmacy', 'clothing', 'petshop', 'grocery', 'other'
  ]),
  categories: z.array(z.string().min(1)).min(1).max(30),
  units: z.array(z.string().min(1)).min(1).max(20),
})

export async function POST(req: Request) {
  const { userId, orgId } = await auth()
  if (!userId || !orgId) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
  }

  const body = await req.json()
  const parsed = onboardingSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Dados inválidos', details: parsed.error.format() }, { status: 400 })
  }

  const { businessType, categories, units } = parsed.data
  const supabase = createAdminClient()

  // Salvar configurações do tenant
  const { error } = await supabase
    .from('tenants')
    .update({
      business_type: businessType,
      custom_categories: categories,
      custom_units: units,
      onboarding_completed: true,
    })
    .eq('id', orgId)

  if (error) {
    console.error('[Onboarding] Erro ao salvar:', error)
    return NextResponse.json({ error: 'Erro ao salvar configurações' }, { status: 500 })
  }

  // Opcionalmente: criar produtos de exemplo baseados no template
  const template = getTemplate(businessType as BusinessType)
  if (template.sampleProducts.length > 0) {
    const sampleProductsWithTenant = template.sampleProducts.map((p) => ({
      ...p,
      tenant_id: orgId,
      cost_price: p.sell_price * 0.6, // Estimativa: 40% de margem bruta
    }))

    await supabase.from('products').insert(sampleProductsWithTenant)
    // Ignora erro de produtos de exemplo — não crítico
  }

  return NextResponse.json({ success: true })
}
