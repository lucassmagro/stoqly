import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { clerkClient } from '@clerk/nextjs/server'
import { PageHeader } from '@/components/shared/page-header'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { InviteMemberButton } from '@/components/users/invite-member-button'

export const metadata = { title: 'Usuários' }

const ROLE_LABELS: Record<string, string> = {
  'org:admin': 'Admin',
  'org:manager': 'Gerente',
  'org:vendor': 'Vendedor',
}

const ROLE_VARIANTS: Record<string, 'default' | 'secondary'> = {
  'org:admin': 'default',
  'org:manager': 'secondary',
  'org:vendor': 'secondary',
}

export default async function UsuariosPage() {
  const { orgId, orgRole } = await auth()
  if (!orgId) redirect('/dashboard')
  if (orgRole !== 'org:admin' && orgRole !== 'org:manager') redirect('/dashboard')

  const client = await clerkClient()
  const memberships = await client.organizations.getOrganizationMembershipList({ organizationId: orgId })

  return (
    <div>
      <PageHeader
        title="Usuários"
        description="Membros e permissões da equipe"
        action={orgRole === 'org:admin' ? <InviteMemberButton orgId={orgId} /> : undefined}
      />

      <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
        <div className="divide-y divide-slate-100">
          {memberships.data.map((m) => {
            const user = m.publicUserData
            const name = `${user?.firstName ?? ''} ${user?.lastName ?? ''}`.trim() || user?.identifier || 'Usuário'
            const initials = name.slice(0, 2).toUpperCase()
            return (
              <div key={m.id} className="flex items-center justify-between px-5 py-4">
                <div className="flex items-center gap-3">
                  <Avatar className="w-9 h-9">
                    <AvatarImage src={user?.imageUrl} alt={name} />
                    <AvatarFallback className="text-xs bg-blue-100 text-blue-700">{initials}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-sm font-medium text-slate-900">{name}</p>
                    <p className="text-xs text-slate-500">{user?.identifier}</p>
                  </div>
                </div>
                <Badge variant={ROLE_VARIANTS[m.role] ?? 'secondary'} className="text-xs">
                  {ROLE_LABELS[m.role] ?? m.role}
                </Badge>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
