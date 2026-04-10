export type PlanId = 'starter' | 'pro' | 'business'

export interface Plan {
  id: PlanId
  name: string
  price: number
  priceId: string
  features: string[]
  aiMessages: number
  maxUsers: number
  highlighted?: boolean
}

export const PLANS: Record<PlanId, Plan> = {
  starter: {
    id: 'starter',
    name: 'Starter',
    price: 149,
    priceId: process.env.STRIPE_STARTER_PRICE_ID ?? '',
    features: [
      'Até 2 usuários',
      'Controle de estoque completo',
      'PDV manual',
      'Dashboard básico',
      'Alertas de estoque',
    ],
    aiMessages: 0,
    maxUsers: 2,
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    price: 299,
    priceId: process.env.STRIPE_PRO_PRICE_ID ?? '',
    features: [
      'Até 5 usuários',
      'Tudo do Starter',
      'Agente IA (500 msgs/mês)',
      'Relatórios avançados',
      'Alertas por email',
      'Exportação de dados',
    ],
    aiMessages: 500,
    maxUsers: 5,
    highlighted: true,
  },
  business: {
    id: 'business',
    name: 'Business',
    price: 499,
    priceId: process.env.STRIPE_BUSINESS_PRICE_ID ?? '',
    features: [
      'Usuários ilimitados',
      'Tudo do Pro',
      'Agente IA ilimitado',
      'API access',
      'Suporte prioritário',
      'Integrações (em breve)',
    ],
    aiMessages: 9999,
    maxUsers: 9999,
  },
}

export function getPlanById(planId: PlanId): Plan {
  return PLANS[planId]
}

export function getPlanByPriceId(priceId: string): Plan | undefined {
  return Object.values(PLANS).find((p) => p.priceId === priceId)
}

export const PLAN_LIST = Object.values(PLANS)
