import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { getCached, setCache } from '@/lib/redis/cache'

export async function GET(req: Request) {
  const { orgId } = await auth()
  if (!orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const type = searchParams.get('type') ?? 'kpis'

  const supabase = await createServerSupabaseClient()

  try {
    if (type === 'kpis') {
      const cached = await getCached(orgId, 'kpis')
      if (cached) return NextResponse.json(cached)

      const { data, error } = await supabase.rpc('get_dashboard_kpis', { p_tenant_id: orgId })
      if (error) throw error
      const result = data ?? {}
      await setCache(orgId, 'kpis', result)
      return NextResponse.json(result)
    }

    if (type === 'revenue') {
      const cached = await getCached(orgId, 'revenue')
      if (cached) return NextResponse.json(cached)

      const days = parseInt(searchParams.get('days') ?? '30')
      const { data, error } = await supabase.rpc('get_revenue_chart', { p_tenant_id: orgId, p_days: days })
      if (error) throw error
      const result = data ?? []
      await setCache(orgId, 'revenue', result)
      return NextResponse.json(result)
    }

    if (type === 'top_products') {
      const cached = await getCached(orgId, 'top_products')
      if (cached) return NextResponse.json(cached)

      const period = searchParams.get('period') ?? 'month'
      const limit = parseInt(searchParams.get('limit') ?? '10')
      const { data, error } = await supabase.rpc('get_top_products', {
        p_tenant_id: orgId,
        p_period: period,
        p_limit: limit,
      })
      if (error) throw error
      const result = data ?? []
      await setCache(orgId, 'top_products', result)
      return NextResponse.json(result)
    }

    if (type === 'weekday') {
      const cached = await getCached(orgId, 'weekday')
      if (cached) return NextResponse.json(cached)

      const { data, error } = await supabase.rpc('get_weekday_stats', { p_tenant_id: orgId })
      if (error) throw error
      const result = data ?? []
      await setCache(orgId, 'weekday', result)
      return NextResponse.json(result)
    }

    if (type === 'recent_sales') {
      const cached = await getCached(orgId, 'recent_sales')
      if (cached) return NextResponse.json(cached)

      const { data, error } = await supabase
        .from('sales')
        .select(`
          id, total, payment_method, status, created_at,
          sale_items(count)
        `)
        .eq('tenant_id', orgId)
        .order('created_at', { ascending: false })
        .limit(10)
      if (error) throw error

      const sales = (data ?? []).map((s) => ({
        ...s,
        items_count: (s.sale_items as unknown as Array<{ count: number }>)[0]?.count ?? 0,
        sale_items: undefined,
      }))
      await setCache(orgId, 'recent_sales', sales)
      return NextResponse.json(sales)
    }

    return NextResponse.json({ error: 'Invalid type' }, { status: 400 })
  } catch (err) {
    console.error('Analytics error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
