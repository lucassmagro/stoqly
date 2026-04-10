'use client'

import { useState } from 'react'
import { Sidebar } from '@/components/layout/sidebar'
import { Topbar } from '@/components/layout/topbar'
import { BottomNav } from '@/components/layout/bottom-nav'
import { ChatSheet } from '@/components/agent/chat-sheet'
import { QueryProvider } from '@/lib/query-provider'
import { useStockAlerts } from '@/hooks/use-analytics'

function DashboardLayoutInner({ children }: { children: React.ReactNode }) {
  const [chatOpen, setChatOpen] = useState(false)
  const { data: stockAlerts } = useStockAlerts()
  const stockAlertsCount = stockAlerts?.length ?? 0

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      {/* Sidebar desktop */}
      <Sidebar onOpenChat={() => setChatOpen(true)} />

      {/* Conteudo principal */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Topbar onOpenChat={() => setChatOpen(true)} stockAlertsCount={stockAlertsCount} />

        <main className="flex-1 overflow-y-auto p-4 lg:p-6 pb-20 lg:pb-6">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>

      {/* Bottom nav mobile */}
      <BottomNav />

      {/* Chat IA — Sheet lateral */}
      <ChatSheet open={chatOpen} onClose={() => setChatOpen(false)} />
    </div>
  )
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <QueryProvider>
      <DashboardLayoutInner>{children}</DashboardLayoutInner>
    </QueryProvider>
  )
}
