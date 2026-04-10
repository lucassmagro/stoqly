import { NextResponse } from 'next/server'
import { clerkClient } from '@clerk/nextjs/server'
import { createAdminClient } from '@/lib/supabase/admin'

const DEV_EMAIL = 'dev@stoqly.dev'
const DEV_PASSWORD = 'Stoqly#Dev2026xK'
const DEV_ORG_NAME = 'Dev Store'
const DEV_TENANT_ID = 'dev_tenant_stoqly'

export async function POST() {
  if (process.env.ENABLE_DEV_ROUTES !== 'true') {
    return NextResponse.json({ error: 'Rotas dev desabilitadas' }, { status: 403 })
  }

  const clerk = await clerkClient()
  const supabase = createAdminClient()
  const warnings: string[] = []

  try {
    // 1. Criar ou encontrar usuario
    const existingUsers = await clerk.users.getUserList({
      emailAddress: [DEV_EMAIL],
    })

    let user = existingUsers.data[0]

    if (!user) {
      user = await clerk.users.createUser({
        emailAddress: [DEV_EMAIL],
        password: DEV_PASSWORD,
        firstName: 'Dev',
        lastName: 'Admin',
      })
      console.log('[Seed] Usuario criado:', user.id)
    } else {
      console.log('[Seed] Usuario ja existe:', user.id)
    }

    // 2. Tentar criar Organization (pode falhar se feature desabilitada)
    let orgId: string = DEV_TENANT_ID
    let orgCreated = false

    try {
      const userOrgs = await clerk.users.getOrganizationMembershipList({
        userId: user.id,
      })

      if (userOrgs.data.length > 0) {
        orgId = userOrgs.data[0].organization.id
        orgCreated = true
        console.log('[Seed] Org ja existe:', orgId)
      } else {
        const org = await clerk.organizations.createOrganization({
          name: DEV_ORG_NAME,
          createdBy: user.id,
        })
        orgId = org.id
        orgCreated = true
        console.log('[Seed] Org criada:', orgId)
      }
    } catch (orgErr: unknown) {
      const clerkOrgErr = orgErr as { errors?: Array<{ code: string }> }
      if (clerkOrgErr.errors?.some(e => e.code === 'organization_not_enabled_in_instance')) {
        warnings.push(
          'Organizations nao esta habilitado no Clerk. Usando tenant_id fixo para dev. ' +
          'Habilite em: https://dashboard.clerk.com → Organizations → Enable'
        )
        console.warn('[Seed] Organizations desabilitado, usando tenant fixo:', DEV_TENANT_ID)
      } else {
        throw orgErr
      }
    }

    // 3. Criar ou atualizar tenant no Supabase
    const tenantData = {
      id: orgId,
      slug: 'dev-store',
      name: DEV_ORG_NAME,
      business_type: 'distributor',
      custom_categories: ['Cerveja', 'Refrigerante', 'Energetico', 'Ice', 'Suco', 'Outros'],
      custom_units: ['un', 'cx', 'fardo', 'grade', 'lt', 'kg', 'pack'],
      onboarding_completed: true,
      plan: 'business',
      subscription_status: 'active',
    }

    // Tenta pelo id primeiro, senao pelo slug
    const { data: existingTenant } = await supabase
      .from('tenants')
      .select('id')
      .eq('id', orgId)
      .single()

    if (existingTenant) {
      // Atualiza categorias/units
      await supabase.from('tenants').update({
        custom_categories: tenantData.custom_categories,
        custom_units: tenantData.custom_units,
      }).eq('id', orgId)
      console.log('[Seed] Tenant atualizado:', orgId)
    } else {
      // Verifica se existe por slug (de um seed anterior com outro org)
      const { data: tenantBySlug } = await supabase
        .from('tenants')
        .select('id')
        .eq('slug', 'dev-store')
        .single()

      if (tenantBySlug && tenantBySlug.id !== orgId) {
        // Tenant antigo com slug diferente — remove e recria com orgId correto
        await supabase.from('products').delete().eq('tenant_id', tenantBySlug.id)
        await supabase.from('tenants').delete().eq('id', tenantBySlug.id)
        const { error: tenantReCreateError } = await supabase.from('tenants').insert(tenantData)
        if (tenantReCreateError) {
          console.error('[Seed] Erro ao recriar tenant:', tenantReCreateError)
          return NextResponse.json({
            error: 'Erro ao recriar tenant no Supabase',
            details: tenantReCreateError.message,
          }, { status: 500 })
        }
        console.log('[Seed] Tenant antigo removido e recriado com orgId correto:', orgId)
      } else if (tenantBySlug) {
        console.log('[Seed] Tenant ja existe com orgId correto:', orgId)
      } else {
        const { error: tenantError } = await supabase.from('tenants').insert(tenantData)
        if (tenantError) {
          console.error('[Seed] Erro ao criar tenant:', tenantError)
          return NextResponse.json({
            error: 'Erro ao criar tenant no Supabase',
            details: tenantError.message,
            hint: 'Verifique se as tabelas existem no Supabase. Rode as migrations primeiro.',
          }, { status: 500 })
        }
        console.log('[Seed] Tenant criado:', orgId)
      }
    }

    // 4. Limpar produtos antigos e inserir novos
    await supabase.from('products').delete().eq('tenant_id', orgId)
    console.log('[Seed] Produtos antigos removidos')

    const existingProducts: null[] = [] // forcando recriar sempre

    if (!existingProducts || existingProducts.length === 0) {
      const t = orgId
      const sampleProducts = [
        // Cerveja Lata
        { tenant_id: t, name: 'Heineken Lata 350ml', category: 'Cerveja', unit: 'un', sell_price: 6.50, stock_current: 63, stock_min: 24 },
        { tenant_id: t, name: 'Original Lata 350ml', category: 'Cerveja', unit: 'un', sell_price: 6.00, stock_current: 53, stock_min: 24 },
        { tenant_id: t, name: 'Eisenbahn Lata 350ml', category: 'Cerveja', unit: 'un', sell_price: 5.50, stock_current: 62, stock_min: 24 },
        { tenant_id: t, name: 'Brahma Chopp Lata 350ml', category: 'Cerveja', unit: 'un', sell_price: 5.00, stock_current: 57, stock_min: 24 },
        { tenant_id: t, name: 'Brahma Duplo Malte Lata 350ml', category: 'Cerveja', unit: 'un', sell_price: 5.50, stock_current: 35, stock_min: 12 },
        { tenant_id: t, name: 'Amstel Lata 350ml', category: 'Cerveja', unit: 'un', sell_price: 5.00, stock_current: 60, stock_min: 12 },
        { tenant_id: t, name: 'Spaten Lata 350ml', category: 'Cerveja', unit: 'un', sell_price: 6.00, stock_current: 15, stock_min: 12 },
        { tenant_id: t, name: 'Budweiser Lata 350ml', category: 'Cerveja', unit: 'un', sell_price: 5.50, stock_current: 59, stock_min: 24 },
        { tenant_id: t, name: 'Petra Lata 350ml', category: 'Cerveja', unit: 'un', sell_price: 5.00, stock_current: 48, stock_min: 12 },
        { tenant_id: t, name: 'Itaipava Lata 350ml', category: 'Cerveja', unit: 'un', sell_price: 3.50, stock_current: 48, stock_min: 12 },
        // Long Neck
        { tenant_id: t, name: 'Heineken Long Neck 330ml', category: 'Cerveja', unit: 'un', sell_price: 8.50, stock_current: 48, stock_min: 12 },
        { tenant_id: t, name: 'Heineken 0.0 Long Neck 330ml', category: 'Cerveja', unit: 'un', sell_price: 8.50, stock_current: 28, stock_min: 6 },
        { tenant_id: t, name: 'Stella Artois Long Neck 330ml', category: 'Cerveja', unit: 'un', sell_price: 8.00, stock_current: 24, stock_min: 12 },
        { tenant_id: t, name: 'Sol Long Neck 330ml', category: 'Cerveja', unit: 'un', sell_price: 7.50, stock_current: 24, stock_min: 12 },
        { tenant_id: t, name: 'Corona Long Neck 330ml', category: 'Cerveja', unit: 'un', sell_price: 9.00, stock_current: 14, stock_min: 12 },
        { tenant_id: t, name: 'Budweiser Long Neck 330ml', category: 'Cerveja', unit: 'un', sell_price: 7.50, stock_current: 25, stock_min: 12 },
        { tenant_id: t, name: 'Skol Beats Sense Long Neck 330ml', category: 'Cerveja', unit: 'un', sell_price: 10.00, stock_current: 6, stock_min: 6 },
        { tenant_id: t, name: 'Skol Beats Red Mix Long Neck 330ml', category: 'Cerveja', unit: 'un', sell_price: 10.00, stock_current: 6, stock_min: 6 },
        { tenant_id: t, name: 'Skol Beats GT Long Neck 330ml', category: 'Cerveja', unit: 'un', sell_price: 10.00, stock_current: 6, stock_min: 6 },
        { tenant_id: t, name: 'Skol Beats Green Mic Long Neck 330ml', category: 'Cerveja', unit: 'un', sell_price: 10.00, stock_current: 6, stock_min: 6 },
        // Refri Lata
        { tenant_id: t, name: 'Guarana Antarctica Lata 350ml', category: 'Refrigerante', unit: 'un', sell_price: 5.00, stock_current: 6, stock_min: 12 },
        { tenant_id: t, name: 'Coca-Cola Lata 350ml', category: 'Refrigerante', unit: 'un', sell_price: 5.00, stock_current: 12, stock_min: 12 },
        { tenant_id: t, name: 'Coca-Cola Zero Lata 350ml', category: 'Refrigerante', unit: 'un', sell_price: 5.00, stock_current: 16, stock_min: 12 },
        // Refri 2L
        { tenant_id: t, name: 'Coca-Cola 2L', category: 'Refrigerante', unit: 'un', sell_price: 13.00, stock_current: 6, stock_min: 4 },
        { tenant_id: t, name: 'Coca-Cola Zero 2L', category: 'Refrigerante', unit: 'un', sell_price: 13.00, stock_current: 10, stock_min: 4 },
        { tenant_id: t, name: 'Guarana Antarctica 2L', category: 'Refrigerante', unit: 'un', sell_price: 12.00, stock_current: 5, stock_min: 4 },
        { tenant_id: t, name: 'Sprite 2L', category: 'Refrigerante', unit: 'un', sell_price: 12.00, stock_current: 7, stock_min: 4 },
        { tenant_id: t, name: 'Fanta Laranja 2L', category: 'Refrigerante', unit: 'un', sell_price: 11.00, stock_current: 6, stock_min: 4 },
        { tenant_id: t, name: 'Red Horse 2L', category: 'Refrigerante', unit: 'un', sell_price: 11.00, stock_current: 8, stock_min: 4 },
        // Refri 600ml
        { tenant_id: t, name: 'Coca-Cola 600ml', category: 'Refrigerante', unit: 'un', sell_price: 15.00, stock_current: 13, stock_min: 6 },
        { tenant_id: t, name: 'Coca-Cola Zero 600ml', category: 'Refrigerante', unit: 'un', sell_price: 7.50, stock_current: 0, stock_min: 6 },
        { tenant_id: t, name: 'Fanta Laranja 600ml', category: 'Refrigerante', unit: 'un', sell_price: 7.50, stock_current: 2, stock_min: 4 },
        // Energetico
        { tenant_id: t, name: 'Monster Ultra Branco 473ml', category: 'Energetico', unit: 'un', sell_price: 7.00, stock_current: 4, stock_min: 6 },
        { tenant_id: t, name: 'Monster Khaotic 473ml', category: 'Energetico', unit: 'un', sell_price: 12.00, stock_current: 4, stock_min: 6 },
        { tenant_id: t, name: 'Monster Peach 473ml', category: 'Energetico', unit: 'un', sell_price: 12.00, stock_current: 4, stock_min: 6 },
        { tenant_id: t, name: 'Monster Mango Loco 473ml', category: 'Energetico', unit: 'un', sell_price: 12.00, stock_current: 7, stock_min: 6 },
        { tenant_id: t, name: 'Monster Melancia 473ml', category: 'Energetico', unit: 'un', sell_price: 12.00, stock_current: 6, stock_min: 6 },
        { tenant_id: t, name: 'Monster Violet 473ml', category: 'Energetico', unit: 'un', sell_price: 12.00, stock_current: 1, stock_min: 4 },
        { tenant_id: t, name: 'Monster Original 473ml', category: 'Energetico', unit: 'un', sell_price: 12.00, stock_current: 7, stock_min: 4 },
        { tenant_id: t, name: 'Red Bull Original 250ml', category: 'Energetico', unit: 'un', sell_price: 12.00, stock_current: 7, stock_min: 6 },
        { tenant_id: t, name: 'Red Bull Tropical 250ml', category: 'Energetico', unit: 'un', sell_price: 11.00, stock_current: 11, stock_min: 6 },
        { tenant_id: t, name: 'Red Bull Pessego 250ml', category: 'Energetico', unit: 'un', sell_price: 11.00, stock_current: 2, stock_min: 4 },
        { tenant_id: t, name: 'Red Bull Amora 250ml', category: 'Energetico', unit: 'un', sell_price: 11.00, stock_current: 6, stock_min: 4 },
        { tenant_id: t, name: 'Red Horse Lata', category: 'Energetico', unit: 'un', sell_price: 11.00, stock_current: 2, stock_min: 4 },
        // Ice/Drinks
        { tenant_id: t, name: '51 Ice Melancia', category: 'Ice', unit: 'un', sell_price: 10.00, stock_current: 6, stock_min: 6 },
        { tenant_id: t, name: '51 Ice Maracuja', category: 'Ice', unit: 'un', sell_price: 10.00, stock_current: 6, stock_min: 6 },
        { tenant_id: t, name: '51 Ice Limao', category: 'Ice', unit: 'un', sell_price: 10.00, stock_current: 6, stock_min: 6 },
        { tenant_id: t, name: '51 Ice Fruit Mix', category: 'Ice', unit: 'un', sell_price: 10.00, stock_current: 6, stock_min: 6 },
        { tenant_id: t, name: 'Smirnoff Ice', category: 'Ice', unit: 'un', sell_price: 10.00, stock_current: 8, stock_min: 6 },
        // Suco
        { tenant_id: t, name: 'Del Valle Maracuja 290ml', category: 'Suco', unit: 'un', sell_price: 10.00, stock_current: 9, stock_min: 4 },
        { tenant_id: t, name: 'Del Valle Pessego 290ml', category: 'Suco', unit: 'un', sell_price: 5.50, stock_current: 9, stock_min: 4 },
        { tenant_id: t, name: 'Del Valle Goiaba 290ml', category: 'Suco', unit: 'un', sell_price: 5.50, stock_current: 1, stock_min: 4 },
        { tenant_id: t, name: 'Del Valle Uva 290ml', category: 'Suco', unit: 'un', sell_price: 5.50, stock_current: 6, stock_min: 4 },
        // Outros
        { tenant_id: t, name: 'Mansao Maromba Beijo na Boca', category: 'Outros', unit: 'un', sell_price: 5.50, stock_current: 11, stock_min: 6 },
        { tenant_id: t, name: 'Mansao Maromba Melancia Gin', category: 'Outros', unit: 'un', sell_price: 21.90, stock_current: 9, stock_min: 6 },
        { tenant_id: t, name: 'Mansao Maromba Whisky', category: 'Outros', unit: 'un', sell_price: 21.90, stock_current: 6, stock_min: 6 },
        { tenant_id: t, name: 'Xeque Mate Lata', category: 'Outros', unit: 'un', sell_price: 11.00, stock_current: 11, stock_min: 6 },
        { tenant_id: t, name: 'Mascate Melancia Lata', category: 'Outros', unit: 'un', sell_price: 13.00, stock_current: 14, stock_min: 6 },
        { tenant_id: t, name: 'Mascate Maracuja Lata', category: 'Outros', unit: 'un', sell_price: 14.50, stock_current: 3, stock_min: 6 },
        { tenant_id: t, name: 'Draft Vinho Garrafa', category: 'Outros', unit: 'un', sell_price: 14.50, stock_current: 10, stock_min: 4 },
      ]

      const { error: prodError } = await supabase.from('products').insert(sampleProducts)
      if (prodError) {
        warnings.push('Produtos nao foram criados: ' + prodError.message)
      } else {
        console.log('[Seed] 60 produtos da distribuidora criados')
      }
    }

    return NextResponse.json({
      success: true,
      credentials: {
        email: DEV_EMAIL,
        password: DEV_PASSWORD,
      },
      user: { id: user.id, email: DEV_EMAIL },
      orgId,
      orgCreated,
      warnings: warnings.length > 0 ? warnings : undefined,
      message: 'Conta dev pronta! Acesse /sign-in e use as credenciais acima.',
    })
  } catch (err: unknown) {
    console.error('[Seed] Erro completo:', err)
    const clerkErr = err as { errors?: Array<{ message: string; code: string }>; status?: number }
    if (clerkErr.errors) {
      return NextResponse.json({
        error: 'Clerk API error',
        details: clerkErr.errors,
        status: clerkErr.status,
      }, { status: clerkErr.status || 500 })
    }
    const message = err instanceof Error ? err.message : String(err)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
