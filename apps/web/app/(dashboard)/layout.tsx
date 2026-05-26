'use client'

import { useState } from 'react'
import { Sidebar } from '@/components/layout/sidebar'
import { Topbar } from '@/components/layout/topbar'
import { BottomNav } from '@/components/layout/bottom-nav'
import dynamic from 'next/dynamic'
import { QueryProvider } from '@/lib/query-provider'

const ChatSheet = dynamic(() => import('@/components/agent/chat-sheet').then((mod) => mod.ChatSheet), {
  ssr: false, // Opcional, para não pré-renderizar o IA no servidor e economizar recursos
})
import { useStockAlerts } from '@/hooks/use-analytics'
import { useNotifications } from '@/hooks/use-notifications'
import { MessageSquare, Menu } from 'lucide-react'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'

function DashboardLayoutInner({ children }: { children: React.ReactNode }) {
  const [chatOpen, setChatOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const { data: stockAlerts } = useStockAlerts()
  const { data: notificationsData } = useNotifications({ limit: 5 })
  const unreadNotifications = useNotifications({ read: false })
  
  const notifications = notificationsData?.notifications ?? []
  const unreadCount = unreadNotifications.data?.total ?? 0

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      {/* Sidebar desktop */}
      <Sidebar onOpenChat={() => setChatOpen(true)} />

      {/* Conteudo principal */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Topbar 
          onOpenChat={() => setChatOpen(true)} 
          onOpenMenu={() => setMenuOpen(true)}
          notifications={notifications}
          unreadCount={unreadCount} 
        />

        <main className="flex-1 overflow-y-auto p-4 lg:p-6 pb-20 lg:pb-6">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>

      {/* Sidebar mobile */}
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="p-0 w-64 bg-slate-900 border-slate-800">
          <SheetHeader className="sr-only">
            <SheetTitle>Menu</SheetTitle>
          </SheetHeader>
          <div className="h-full flex flex-col">
            <Sidebar onOpenChat={() => { setChatOpen(true); setMenuOpen(false); }} isMobile />
          </div>
        </SheetContent>
      </Sheet>

      {/* Bottom nav mobile */}
      <BottomNav />

      {/* Botão Flutuante IA */}
      <button
        onClick={() => setChatOpen(true)}
        className="fixed bottom-20 right-4 lg:bottom-8 lg:right-8 w-14 h-14 bg-blue-600 hover:bg-blue-700 text-white rounded-full flex items-center justify-center shadow-[0_4px_14px_0_rgba(37,99,235,0.39)] hover:shadow-[0_6px_20px_rgba(37,99,235,0.23)] transition-all cursor-pointer z-40 group"
        aria-label="Falar com IA"
      >
        <MessageSquare size={24} className="group-hover:scale-110 transition-transform" />
      </button>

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
