import { auth, clerkClient } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { z } from 'zod'

const Schema = z.object({
  email: z.string().email(),
  role: z.enum(['org:admin', 'org:manager', 'org:vendor']),
  orgId: z.string(),
})

export async function POST(req: Request) {
  const { orgId, orgRole } = await auth()
  if (!orgId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (orgRole !== 'org:admin' && orgRole !== 'org:manager') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const body = await req.json()
  const parsed = Schema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 })

  // Only allow inviting to own org
  if (parsed.data.orgId !== orgId) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  try {
    const client = await clerkClient()
    await client.organizations.createOrganizationInvitation({
      organizationId: orgId,
      emailAddress: parsed.data.email,
      role: parsed.data.role,
      redirectUrl: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard`,
      inviterUserId: (await auth()).userId!,
    })
    return NextResponse.json({ success: true })
  } catch (err: unknown) {
    const error = err as { errors?: Array<{ message: string }> }
    return NextResponse.json(
      { error: error.errors?.[0]?.message ?? 'Erro ao criar convite' },
      { status: 500 }
    )
  }
}
