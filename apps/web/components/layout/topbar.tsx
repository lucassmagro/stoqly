'use client'

import { UserButton } from '@clerk/nextjs'
import { useTheme } from 'next-themes'
import { Bell, Menu, MessageSquare, Sun, Moon } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface TopbarProps {
  onOpenChat?: () => void
  onOpenMenu?: () => void
  stockAlertsCount?: number
}

export function Topbar({ onOpenChat, onOpenMenu, stockAlertsCount = 0 }: TopbarProps) {
  const { theme, setTheme } = useTheme()

  return (
    <header className="h-14 border-b border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900 flex items-center px-4 gap-3 shrink-0">
      {/* Menu mobile */}
      <button
        onClick={onOpenMenu}
        className="lg:hidden text-slate-500 hover:text-slate-900 cursor-pointer p-1"
        aria-label="Abrir menu"
      >
        <Menu size={20} />
      </button>

      <div className="flex-1" />

      {/* Chat IA mobile */}
      <Button
        variant="ghost"
        size="sm"
        onClick={onOpenChat}
        className="lg:hidden gap-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
      >
        <MessageSquare size={18} />
        <span className="hidden sm:inline">IA</span>
      </Button>

      {/* Alertas de estoque */}
      <button
        className="relative text-slate-500 hover:text-slate-900 cursor-pointer p-1"
        aria-label={`${stockAlertsCount} alertas de estoque`}
      >
        <Bell size={20} />
        {stockAlertsCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] bg-amber-500 text-white text-xs font-bold rounded-full flex items-center justify-center px-1">
            {stockAlertsCount > 99 ? '99+' : stockAlertsCount}
          </span>
        )}
      </button>

      {/* Toggle dark mode */}
      <button
        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        className="text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 cursor-pointer p-1"
        aria-label="Alternar tema"
      >
        {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
      </button>

      {/* User */}
      <UserButton
        appearance={{
          elements: { avatarBox: 'w-8 h-8' },
        }}
      />
    </header>
  )
}
