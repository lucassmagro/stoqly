import { auth } from '@clerk/nextjs/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { PageHeader } from '@/components/shared/page-header'
import { ProductForm } from '@/components/products/product-form'
import { BUSINESS_TEMPLATES } from '@/lib/onboarding/templates'

export const metadata = { title: 'Novo produto' }

export default async function NovoEstoquePage() {
  const { orgId } = await auth()

  let categories: string[] = ['Geral']
  let units: string[] = ['un', 'cx', 'kg', 'lt']

  if (orgId) {
    const supabase = await createServerSupabaseClient()
    const { data: tenant } = await supabase
      .from('tenants')
      .select('custom_categories, custom_units, business_type')
      .eq('id', orgId)
      .single()

    if (tenant) {
      categories = tenant.custom_categories?.length
        ? tenant.custom_categories
        : BUSINESS_TEMPLATES[tenant.business_type as keyof typeof BUSINESS_TEMPLATES]?.categories ?? ['Geral']
      units = tenant.custom_units?.length
        ? tenant.custom_units
        : BUSINESS_TEMPLATES[tenant.business_type as keyof typeof BUSINESS_TEMPLATES]?.units ?? ['un']
    }
  }

  return (
    <div>
      <PageHeader
        title="Novo produto"
        description="Preencha os dados do produto para cadastrá-lo no estoque"
      />
      <ProductForm categories={categories} units={units} />
    </div>
  )
}
