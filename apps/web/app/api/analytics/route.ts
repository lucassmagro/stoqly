/**
 * @dev-fallback TEMPORÁRIO — Este arquivo usa LocalDB quando Supabase está inacessível.
 * Para voltar ao banco real, atualize NEXT_PUBLIC_SUPABASE_URL no .env.local.
 */
import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { LocalDB } from '@/lib/local-db'
import { getCached, setCache } from '@/lib/redis/cache'
import {
  transformKpis,
  transformRevenue,
  transformTopProducts,
  transformWeekday,
  periodToDays,
  type RawKpiData,
  type RawRevenuePoint,
  type RawTopProduct,
  type RawWeekdayData,
} from '@/lib/analytics/transform'

export async function GET(req: Request) {
  const { orgId } = await auth()
  if (!orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const type = searchParams.get('type') ?? 'kpis'

  console.log(`[Analytics API] Request: type=${type}, orgId=${orgId}`)

  try {
    const supabase = await createServerSupabaseClient()

    const isDev = process.env.ENABLE_DEV_ROUTES === 'true'
    console.log(`[Analytics API Debug] Type: ${type}, OrgId: ${orgId}, isDev: ${isDev}`)

    if (type === 'kpis') {
      if (!isDev) {
        const cached = await getCached(orgId, 'kpis')
        if (cached) return NextResponse.json(cached)
      }

      const { data, error } = await supabase.rpc('get_dashboard_kpis', { p_tenant_id: orgId })
      if (error) {
        console.error('[Supabase RPC Error]', error)
        throw error
      }

      const result = data?.[0] ? transformKpis(data[0] as unknown as RawKpiData) : {
        today_revenue: 0, today_revenue_change: 0,
        month_revenue: 0, month_revenue_change: 0,
        today_transactions: 0, avg_ticket: 0, avg_ticket_change: 0, stock_alerts_count: 0,
      }

      if (isDev && !data) {
        const local = LocalDB.getKpis(orgId)
        console.log(`[Analytics API Debug] LocalDB Fallback for ${orgId}:`, local)
        return NextResponse.json(local)
      }

      if (!isDev) await setCache(orgId, 'kpis', result)
      return NextResponse.json(result)
    }

    // ── Faturamento ────────────────────────────────────────────────────────────
    if (type === 'revenue') {
      if (!isDev) {
        const cached = await getCached(orgId, 'revenue')
        if (cached) return NextResponse.json(cached)
      }

      const days = parseInt(searchParams.get('days') ?? '30')
      const { data, error } = await supabase.rpc('get_revenue_chart', { p_tenant_id: orgId, p_days: days })
      if (error) throw error

      let result = transformRevenue((data ?? []) as RawRevenuePoint[])

      if (!isDev) await setCache(orgId, 'revenue', result)
      return NextResponse.json(result)
    }

    // ── Top produtos ───────────────────────────────────────────────────────────
    if (type === 'top_products') {
      const cached = await getCached(orgId, 'top_products')
      if (cached) return NextResponse.json(cached)

      const period = searchParams.get('period') ?? 'month'
      const limit = parseInt(searchParams.get('limit') ?? '10')
      const periodDays = periodToDays(period)

      const { data, error } = await supabase.rpc('get_top_products', {
        p_tenant_id: orgId,
        p_period_days: periodDays,
        p_limit: limit,
      })
      if (error) throw error

      const result = transformTopProducts((data ?? []) as RawTopProduct[])
      await setCache(orgId, 'top_products', result)
      return NextResponse.json(result)
    }

    // ── Vendas por dia da semana ───────────────────────────────────────────────
    if (type === 'weekday') {
      const cached = await getCached(orgId, 'weekday')
      if (cached) return NextResponse.json(cached)

      const { data, error } = await supabase.rpc('get_weekday_stats', { p_tenant_id: orgId })
      if (error) throw error

      const result = transformWeekday((data ?? []) as RawWeekdayData[])
      await setCache(orgId, 'weekday', result)
      return NextResponse.json(result)
    }

    // ── Vendas recentes ────────────────────────────────────────────────────────
    if (type === 'recent_sales') {
      const { data, error } = await supabase
        .from('sales')
        .select('id, total, payment_method, status, created_at, sale_items(id)')
        .eq('tenant_id', orgId)
        .order('created_at', { ascending: false })
        .limit(10)

      if (error) throw error

      let result = (data ?? []).map((s: any) => ({
        id: s.id,
        total: s.total,
        payment_method: s.payment_method,
        status: s.status,
        items_count: s.sale_items?.length ?? 0,
        created_at: s.created_at,
      }))

      if (isDev && result.length === 0) {
        result = LocalDB.getRecentSales(orgId)
      }

      return NextResponse.json(result)
    }

    return NextResponse.json({ error: 'Invalid type' }, { status: 400 })
  } catch (error) {
    console.error(`[Analytics API Error] ${type}:`, error)
    // @dev-fallback: Supabase inacessível → LocalDB
    let result: any = null

    if (type === 'kpis') {
      result = LocalDB.getKpis(orgId)
    } else if (type === 'revenue') {
      const days = parseInt(searchParams.get('days') ?? '30')
      result = LocalDB.getRevenue(orgId, days)
    } else if (type === 'top_products') {
      const limit = parseInt(searchParams.get('limit') ?? '5')
      result = LocalDB.getTopProducts(orgId, limit)
    } else if (type === 'weekday') {
      result = []
    } else if (type === 'recent_sales') {
      result = LocalDB.getRecentSales(orgId)
    }

    console.log(`[Analytics API] [${type}] Result:`, JSON.stringify(result)?.slice(0, 200))
    return NextResponse.json(result || { error: 'Invalid type' }, { status: result ? 200 : 400 })
  }
}
