import { auth } from '@clerk/nextjs/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { PageHeader } from '@/components/shared/page-header'
import { PdvForm } from '@/components/sales/pdv-form'

export const metadata = { title: 'Nova venda' }

export default async function NovaVendaPage() {
  const { orgId } = await auth()

  let products: Array<{ id: string; name: string; unit: string; sell_price: number; stock_current: number }> = []

  if (orgId) {
    const supabase = await createServerSupabaseClient()
    const { data } = await supabase
      .from('products')
      .select('id, name, unit, sell_price, stock_current')
      .eq('tenant_id', orgId)
      .eq('active', true)
      .gt('stock_current', 0)
      .order('name')

    products = data ?? []
  }

  return (
    <div>
      <PageHeader
        title="Nova venda"
        description="Registre uma venda pelo PDV manual"
      />
      <PdvForm products={products} />
    </div>
  )
}
