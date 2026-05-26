import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { agentRateLimit } from '@/lib/redis/rate-limit'
import { createStoqlyAgent } from '@/lib/agent/agent'
import { createAdminClient } from '@/lib/supabase/admin'
import type { TenantContext } from '@/lib/agent/prompts'
import type { BusinessType } from '@/lib/onboarding/templates'
import { HumanMessage } from '@langchain/core/messages'

export async function POST(req: Request) {
  // 1. Auth
  let { userId, orgId, orgRole } = await auth()
  
  if (process.env.ENABLE_DEV_ROUTES === 'true') {
    userId = userId || process.env.DEV_LOGIN_USER_ID || 'mock_user_id'
    orgId = orgId || 'mock_org_id'
    orgRole = orgRole || 'admin'
  }

  if (!userId || !orgId) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
  }

  // 2. Rate limit (10 msgs/min por usuário)
  const { success, reset } = await agentRateLimit.limit(userId)
  if (!success) {
    return NextResponse.json(
      { error: 'Limite de mensagens atingido. Tente novamente em breve.' },
      {
        status: 429,
        headers: { 'X-RateLimit-Reset': reset.toString() },
      }
    )
  }

  // 3. Parse body
  const { message, sessionId } = await req.json()
  if (!message || typeof message !== 'string' || message.trim().length === 0) {
    return NextResponse.json({ error: 'Mensagem inválida' }, { status: 400 })
  }

  // 4. Verificar plano (Starter não tem agente IA)
  const supabase = createAdminClient()
  let { data: tenant } = await supabase
    .from('tenants')
    .select('name, business_type, plan, ai_messages_used, ai_messages_limit')
    .eq('id', orgId)
    .single()

  if (!tenant) {
    console.log('Tenant lookup failed. orgId:', orgId, 'ENABLE_DEV_ROUTES:', process.env.ENABLE_DEV_ROUTES);
    if (process.env.ENABLE_DEV_ROUTES === 'true') {
      // Mock tenant for dev/e2e testing without touching the database
      tenant = {
        name: 'Dev Tenant Mock',
        business_type: 'retail',
        plan: 'pro',
        ai_messages_used: 0,
        ai_messages_limit: 500,
      }
    } else {
      return NextResponse.json({ error: 'Tenant não encontrado' }, { status: 404 })
    }
  }

  if (tenant.plan === 'starter') {
    return NextResponse.json(
      { error: 'O Agente IA está disponível nos planos Pro e Business. Faça upgrade para continuar.' },
      { status: 403 }
    )
  }

  // Verificar quota do plano Pro
  if (tenant.plan === 'pro' && tenant.ai_messages_used >= tenant.ai_messages_limit) {
    return NextResponse.json(
      { error: 'Você atingiu o limite de 500 mensagens do plano Pro este mês.' },
      { status: 403 }
    )
  }

  // 5. Contar produtos e categorias (resumo leve em vez de carregar catalogo inteiro)
  const { count: productCount } = await supabase
    .from('products')
    .select('*', { count: 'exact', head: true })
    .eq('tenant_id', orgId)
    .eq('active', true)

  const { data: categories } = await supabase
    .from('products')
    .select('category')
    .eq('tenant_id', orgId)
    .eq('active', true)

  const uniqueCategories = [...new Set((categories ?? []).map(c => c.category))]

  // 6. Buscar nome do usuario
  const tenantContext: TenantContext = {
    tenantId: orgId,
    tenantName: tenant.name,
    businessType: tenant.business_type as BusinessType,
    productCount: productCount ?? 0,
    categories: uniqueCategories,
    userName: 'Usuario',
    userRole: orgRole ?? 'org:vendor',
  }

  // 7. Invocar o agente com streaming
  const agent = await createStoqlyAgent(tenantContext)
  const config = {
    configurable: { thread_id: `${orgId}:${userId}:${sessionId ?? 'default'}` },
    recursionLimit: 10,
  }

  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    async start(controller) {
      try {
        const eventStream = await agent.streamEvents(
          { messages: [new HumanMessage(message.trim())] },
          { ...config, version: 'v2' }
        )

        for await (const event of eventStream) {
          if (
            event.event === 'on_chat_model_stream' &&
            event.data?.chunk?.content
          ) {
            const text = typeof event.data.chunk.content === 'string'
              ? event.data.chunk.content
              : JSON.stringify(event.data.chunk.content)
            controller.enqueue(encoder.encode(text))
          }
        }

        // Incrementar contador de mensagens
        await supabase
          .from('tenants')
          .update({ ai_messages_used: tenant.ai_messages_used + 1 })
          .eq('id', orgId)

      } catch (err) {
        const errMsg = err instanceof Error ? err.message : 'Erro interno'
        controller.enqueue(encoder.encode(`\n[Erro: ${errMsg}]`))
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Transfer-Encoding': 'chunked',
      'Cache-Control': 'no-cache',
    },
  })
}
