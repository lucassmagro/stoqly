'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { UserButton, OrganizationSwitcher } from '@clerk/nextjs'
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  TrendingUp,
  Users,
  Settings,
  MessageSquare,
  Shield,
  ShoppingBag,
  PieChart,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/estoque', label: 'Estoque', icon: Package },
  { href: '/vendas', label: 'Vendas', icon: ShoppingCart },
  { href: '/financeiro', label: 'Financeiro', icon: TrendingUp },
  { href: '/financeiro/lucratividade', label: 'Lucratividade', icon: PieChart },
  { href: '/usuarios', label: 'Usuários', icon: Users },
  { href: '/configuracoes', label: 'Configurações', icon: Settings },
  { href: '/integracoes', label: 'Integrações', icon: ShoppingBag },
  { href: '/auditoria', label: 'Auditoria', icon: Shield },
]

export function Sidebar({ onOpenChat, isMobile }: { onOpenChat?: () => void; isMobile?: boolean }) {
  const pathname = usePathname()

  return (
    <aside className={cn(
      "flex flex-col min-h-screen bg-slate-900 text-white shrink-0",
      isMobile ? "w-full" : "hidden lg:flex w-60"
    )}>
      {/* Logo */}
      <div className="px-4 py-5 border-b border-slate-700/50">
        <Link href="/dashboard" className="flex items-center gap-2">
          <div className="w-8 h-8 bg-gradient-to-br from-blue-400 to-blue-600 rounded-lg flex items-center justify-center font-bold text-white text-sm shadow-sm shadow-blue-500/20">
            S
          </div>
          <span className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-white via-blue-100 to-blue-200 tracking-wide">Stoqly</span>
        </Link>
      </div>

      {/* Org switcher */}
      <div className="px-3 py-3 border-b border-slate-700/50">
        <OrganizationSwitcher
          appearance={{
            elements: {
              rootBox: 'w-full',
              organizationSwitcherTrigger:
                'w-full px-2 py-1.5 rounded-md hover:bg-slate-800 transition-colors text-white text-sm',
              organizationPreviewTextContainer: 'text-white',
              organizationSwitcherTriggerTitle: 'text-white',
            },
          }}
        />
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 py-3 space-y-0.5">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const isActive = pathname === href || pathname.startsWith(href + '/')
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors cursor-pointer',
                isActive
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              )}
            >
              <Icon size={18} />
              {label}
            </Link>
          )
        })}
      </nav>

      <div className="px-3 pb-4 border-t border-slate-700/50 pt-4">

        {/* User */}
        <div className="flex items-center gap-3 px-1 pt-4">
          <UserButton
            appearance={{
              elements: {
                avatarBox: 'w-8 h-8',
              },
            }}
          />
          <span className="text-slate-400 text-sm">Minha conta</span>
        </div>
      </div>
    </aside>
  )
}
