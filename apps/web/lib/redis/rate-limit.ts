import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'

// Rate limiter para o endpoint do agente IA: 10 mensagens por minuto por usuário
export const agentRateLimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(10, '1 m'),
  analytics: false,
  prefix: 'stoqly:agent',
})

// Rate limiter mais agressivo para endpoints de auth: 5 req/10min por IP
export const authRateLimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(5, '10 m'),
  analytics: false,
  prefix: 'stoqly:auth',
})

// Rate limiter para endpoints de escrita (sales, products, stock): 30 req/min por usuário
export const writeRateLimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(30, '1 m'),
  analytics: false,
  prefix: 'stoqly:write',
})
