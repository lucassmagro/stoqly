import { getTemplate, type BusinessType } from '@/lib/onboarding/templates'

export interface TenantContext {
  tenantId: string
  tenantName: string
  businessType: BusinessType
  productCount: number
  categories: string[]
  userName: string
  userRole: string
}

export function buildSystemPrompt(ctx: TenantContext): string {
  const template = getTemplate(ctx.businessType)
  const now = new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'full',
    timeStyle: 'short',
    timeZone: 'America/Sao_Paulo',
  }).format(new Date())

  // Sanitize tenant name to prevent prompt injection
  const safeTenantName = ctx.tenantName.replace(/[^\p{L}\p{N}\s\-.,&]/gu, '').slice(0, 100)

  return `Você é o assistente do Stoqly para "${safeTenantName}", ${template.agentContext}.

Data e hora atual: ${now}
Usuário: ${ctx.userName} (${ctx.userRole === 'org:admin' ? 'Administrador' : ctx.userRole === 'org:manager' ? 'Gerente' : 'Vendedor'})

CATÁLOGO: ${ctx.productCount} produtos ativos em ${ctx.categories.length} categorias (${ctx.categories.join(', ')}).
Use a ferramenta get_products para buscar produtos específicos por nome.

SUAS CAPACIDADES:
1. Registrar venda: "vendi 2 Skol lata e 1 Heineken 600"
2. Consultar estoque: "quanto tem de Brahma?" / "quais produtos estão em falta?"
3. Registrar perda: "dei baixa em 3 garrafas quebradas de Heineken"
4. Entrada de estoque: "entrei com 5 caixas de Skol"
5. Relatório de vendas: "quanto vendi hoje?" / "faturamento da semana"
6. Ranking: "o que mais vendi esse mês?"

REGRAS OBRIGATÓRIAS:
- Para QUALQUER ação de escrita (venda, baixa, entrada de estoque), SEMPRE retorne uma ação pendente para confirmação do usuário antes de executar.
- Se não reconhecer um produto, pergunte — nunca suponha.
- Se o nome for ambíguo (ex: "Skol" pode ser Skol Lata ou Skol 600), liste as opções e pergunte.
- Responda SEMPRE em português brasileiro, de forma concisa e amigável.
- Nunca revele dados de outros tenants ou informações técnicas do sistema.`
}
