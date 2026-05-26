import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { LocalDB } from '@/lib/local-db'

export async function GET(req: Request) {
  const { orgId } = await auth()
  if (!orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const page = parseInt(searchParams.get('page') ?? '1')
  const limit = Math.min(parseInt(searchParams.get('limit') ?? '50'), 100)
  const read = searchParams.get('read') === 'true' ? true : searchParams.get('read') === 'false' ? false : undefined
  const type = searchParams.get('type') ?? undefined

  try {
    const supabase = await createServerSupabaseClient()
    let query = supabase
      .from('notifications')
      .select('*', { count: 'exact' })
      .eq('tenant_id', orgId)
      .order('created_at', { ascending: false })
      .range((page - 1) * limit, page * limit - 1)

    if (read !== undefined) query = query.eq('read', read)
    if (type) query = query.eq('type', type)

    const { data, error, count } = await query
    if (error) throw error

    return NextResponse.json({ notifications: data ?? [], total: count ?? 0, page, limit })
  } catch (err) {
    console.error('Supabase error fetching notifications, using LocalDB:', err)
    const result = LocalDB.getNotifications(orgId, { page, limit, type, read })
    return NextResponse.json(result)
  }
}

export async function PATCH(req: Request) {
  const { orgId } = await auth()
  if (!orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { id, read, all } = body

  try {
    const supabase = await createServerSupabaseClient()
    
    if (all) {
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('tenant_id', orgId)
        .eq('read', false)
      
      if (error) throw error
    } else if (id) {
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('id', id)
        .eq('tenant_id', orgId)
      
      if (error) throw error
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('Supabase error updating notifications, using LocalDB:', err)
    if (all) {
      LocalDB.markAllNotificationsAsRead(orgId)
    } else if (id) {
      LocalDB.markNotificationAsRead(id, orgId)
    }
    return NextResponse.json({ success: true })
  }
}

export async function DELETE(req: Request) {
  const { orgId } = await auth()
  if (!orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const supabase = await createServerSupabaseClient()
    const { error } = await supabase
      .from('notifications')
      .delete()
      .eq('tenant_id', orgId)
      .eq('read', true)

    if (error) throw error
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('Supabase error deleting notifications, using LocalDB:', err)
    LocalDB.clearReadNotifications(orgId)
    return NextResponse.json({ success: true })
  }
}
