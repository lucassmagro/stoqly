import { Redis } from '@upstash/redis'

const redis = Redis.fromEnv()

const TTL = {
  kpis: 60,           // 1 min
  revenue: 300,        // 5 min
  top_products: 300,   // 5 min
  weekday: 3600,       // 1 hora
  recent_sales: 60,    // 1 min
} as const

type CacheType = keyof typeof TTL

export async function getCached<T>(tenantId: string, type: CacheType): Promise<T | null> {
  const key = `stoqly:analytics:${tenantId}:${type}`
  const cached = await redis.get<T>(key)
  return cached
}

export async function setCache<T>(tenantId: string, type: CacheType, data: T): Promise<void> {
  const key = `stoqly:analytics:${tenantId}:${type}`
  await redis.set(key, data, { ex: TTL[type] })
}

export async function invalidateAnalyticsCache(tenantId: string): Promise<void> {
  const types: CacheType[] = ['kpis', 'revenue', 'top_products', 'recent_sales']
  const keys = types.map(t => `stoqly:analytics:${tenantId}:${t}`)
  if (keys.length > 0) {
    await redis.del(...keys)
  }
}
