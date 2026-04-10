export type OrgRole = 'org:admin' | 'org:manager' | 'org:vendor'

export type Action =
  | 'products:read'
  | 'products:write'
  | 'products:delete'
  | 'sales:read_own'
  | 'sales:read_all'
  | 'sales:write'
  | 'sales:edit'
  | 'sales:cancel'
  | 'stock:read'
  | 'stock:write'
  | 'analytics:read'
  | 'users:read'
  | 'users:invite'
  | 'settings:read'
  | 'settings:write'
  | 'billing:read'
  | 'billing:write'
  | 'agent:use'
  | 'audit:read'

const ROLE_PERMISSIONS: Record<OrgRole, Action[]> = {
  'org:admin': [
    'products:read', 'products:write', 'products:delete',
    'sales:read_own', 'sales:read_all', 'sales:write', 'sales:edit', 'sales:cancel',
    'stock:read', 'stock:write',
    'analytics:read',
    'users:read', 'users:invite',
    'settings:read', 'settings:write',
    'billing:read', 'billing:write',
    'agent:use',
    'audit:read',
  ],
  'org:manager': [
    'products:read', 'products:write',
    'sales:read_own', 'sales:read_all', 'sales:write', 'sales:edit', 'sales:cancel',
    'stock:read', 'stock:write',
    'analytics:read',
    'users:read',
    'settings:read',
    'billing:read',
    'agent:use',
    'audit:read',
  ],
  'org:vendor': [
    'products:read',
    'sales:read_own', 'sales:write',
    'stock:read',
    'agent:use',
  ],
}

export function hasPermission(role: string, action: Action): boolean {
  const normalizedRole = role as OrgRole
  const permissions = ROLE_PERMISSIONS[normalizedRole]
  if (!permissions) return false
  return permissions.includes(action)
}

export function requirePermission(role: string, action: Action): void {
  if (!hasPermission(role, action)) {
    throw new Error(`Permissão negada: ${action} requer role superior a ${role}`)
  }
}
