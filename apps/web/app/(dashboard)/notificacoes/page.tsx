'use client'

import { useState } from 'react'
import { 
  Bell, 
  ShoppingCart, 
  AlertTriangle, 
  XCircle, 
  RefreshCw, 
  CheckCheck, 
  Trash2,
  Filter,
  ArrowLeft,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Info
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useNotifications, Notification } from '@/hooks/use-notifications'
import { formatDistanceToNow } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { useRouter } from 'next/navigation'
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuCheckboxItem,
  DropdownMenuLabel
} from '@/components/ui/dropdown-menu'

export default function NotificationsPage() {
  const router = useRouter()
  const [page, setPage] = useState(1)
  const [filterType, setFilterType] = useState<string | undefined>(undefined)
  const [filterRead, setFilterRead] = useState<boolean | undefined>(undefined)
  
  const { data, isLoading, markAsRead, markAllAsRead, clearRead } = useNotifications({
    page,
    limit: 10,
    type: filterType,
    read: filterRead
  })

  const notifications = data?.notifications ?? []
  const total = data?.total ?? 0
  const totalPages = Math.ceil(total / 10)

  const getIcon = (type: string) => {
    switch (type) {
      case 'venda_realizada': return <ShoppingCart size={20} className="text-emerald-600" />
      case 'estoque_critico': return <AlertTriangle size={20} className="text-amber-600" />
      case 'produto_zerado': return <XCircle size={20} className="text-rose-600" />
      case 'ifood_sync': return <RefreshCw size={20} className="text-blue-600" />
      default: return <Info size={20} className="text-slate-600" />
    }
  }

  const getBg = (type: string) => {
    switch (type) {
      case 'venda_realizada': return 'bg-emerald-100'
      case 'estoque_critico': return 'bg-amber-100'
      case 'produto_zerado': return 'bg-rose-100'
      case 'ifood_sync': return 'bg-blue-100'
      default: return 'bg-slate-100'
    }
  }

  const handleNotificationClick = (n: Notification) => {
    if (!n.read) markAsRead.mutate(n.id)
    if (n.link) router.push(n.link)
  }

  return (
    <div className="p-4 lg:p-8 space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => router.back()}
            className="rounded-full"
          >
            <ArrowLeft size={20} />
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Notificações</h1>
            <p className="text-sm text-slate-500">Acompanhe tudo o que acontece no seu sistema.</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2 h-9">
                <Filter size={16} />
                Filtros
                {(filterType || filterRead !== undefined) && (
                  <Badge variant="secondary" className="ml-1 px-1 h-5 min-w-[20px] bg-blue-100 text-blue-700">
                    !
                  </Badge>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>Filtrar por Status</DropdownMenuLabel>
              <DropdownMenuCheckboxItem 
                checked={filterRead === undefined}
                onCheckedChange={() => setFilterRead(undefined)}
              >
                Todas
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem 
                checked={filterRead === false}
                onCheckedChange={() => setFilterRead(false)}
              >
                Não lidas
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem 
                checked={filterRead === true}
                onCheckedChange={() => setFilterRead(true)}
              >
                Lidas
              </DropdownMenuCheckboxItem>
              <DropdownMenuSeparator />
              <DropdownMenuLabel>Filtrar por Tipo</DropdownMenuLabel>
              <DropdownMenuCheckboxItem 
                checked={filterType === undefined}
                onCheckedChange={() => setFilterType(undefined)}
              >
                Todos os tipos
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem 
                checked={filterType === 'venda_realizada'}
                onCheckedChange={() => setFilterType('venda_realizada')}
              >
                Vendas
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem 
                checked={filterType === 'estoque_critico'}
                onCheckedChange={() => setFilterType('estoque_critico')}
              >
                Estoque Crítico
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem 
                checked={filterType === 'produto_zerado'}
                onCheckedChange={() => setFilterType('produto_zerado')}
              >
                Produto Zerado
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem 
                checked={filterType === 'ifood_sync'}
                onCheckedChange={() => setFilterType('ifood_sync')}
              >
                Sincronização
              </DropdownMenuCheckboxItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button 
            variant="outline" 
            size="sm" 
            className="gap-2 h-9 text-blue-600 hover:text-blue-700 hover:bg-blue-50 border-blue-200"
            onClick={() => markAllAsRead.mutate()}
          >
            <CheckCheck size={16} />
            Lidas
          </Button>

          <Button 
            variant="outline" 
            size="sm" 
            className="gap-2 h-9 text-rose-600 hover:text-rose-700 hover:bg-rose-50 border-rose-200"
            onClick={() => clearRead.mutate()}
          >
            <Trash2 size={16} />
            Limpar
          </Button>
        </div>
      </div>

      <Card className="border-slate-200 shadow-sm overflow-hidden">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-20 text-center space-y-4">
              <RefreshCw className="h-8 w-8 animate-spin mx-auto text-slate-300" />
              <p className="text-sm text-slate-500">Carregando notificações...</p>
            </div>
          ) : notifications.length > 0 ? (
            <>
              <div className="divide-y divide-slate-100">
                {notifications.map((n) => (
                  <div 
                    key={n.id} 
                    className={`p-4 lg:p-6 transition-all hover:bg-slate-50 flex items-start gap-4 cursor-pointer group ${!n.read ? 'bg-blue-50/20' : ''}`}
                    onClick={() => handleNotificationClick(n)}
                  >
                    <div className={`${getBg(n.type)} p-3 rounded-2xl shrink-0 group-hover:scale-110 transition-transform shadow-sm`}>
                      {getIcon(n.type)}
                    </div>
                    <div className="flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          <h3 className={`font-semibold ${!n.read ? 'text-slate-900' : 'text-slate-600'}`}>
                            {n.title}
                          </h3>
                          {!n.read && (
                            <Badge className="bg-blue-600 hover:bg-blue-600 text-[10px] h-4 px-1">Novo</Badge>
                          )}
                        </div>
                      <p className={`text-sm leading-relaxed ${!n.read ? 'text-slate-700' : 'text-slate-500'}`}>
                        {n.message}
                      </p>
                      <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center gap-4">
                          {n.link && (
                            <Button variant="link" className="p-0 h-auto text-xs text-blue-600 font-medium">
                              Ver detalhes
                            </Button>
                          )}
                          {!n.read && (
                            <Button 
                              variant="ghost" 
                              className="p-0 h-auto text-xs text-slate-400 hover:text-blue-600 font-medium"
                              onClick={(e) => {
                                e.stopPropagation()
                                markAsRead.mutate(n.id)
                              }}
                            >
                              Marcar como lida
                            </Button>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-400 whitespace-nowrap flex items-center gap-1">
                          <Calendar size={12} />
                          {formatDistanceToNow(new Date(n.created_at), { addSuffix: true, locale: ptBR })}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              
              {totalPages > 1 && (
                <div className="p-4 border-t border-slate-100 flex items-center justify-between bg-slate-50/30">
                  <p className="text-xs text-slate-500">
                    Mostrando <span className="font-medium text-slate-900">{notifications.length}</span> de <span className="font-medium text-slate-900">{total}</span> notificações
                  </p>
                  <div className="flex items-center gap-1">
                    <Button 
                      variant="outline" 
                      size="icon" 
                      className="h-8 w-8"
                      disabled={page === 1}
                      onClick={() => setPage(p => p - 1)}
                    >
                      <ChevronLeft size={16} />
                    </Button>
                    <div className="flex items-center gap-1 px-2">
                      <span className="text-xs font-bold text-slate-900">{page}</span>
                      <span className="text-xs text-slate-400">/</span>
                      <span className="text-xs text-slate-500">{totalPages}</span>
                    </div>
                    <Button 
                      variant="outline" 
                      size="icon" 
                      className="h-8 w-8"
                      disabled={page === totalPages}
                      onClick={() => setPage(p => p + 1)}
                    >
                      <ChevronRight size={16} />
                    </Button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="py-24 px-4 text-center">
              <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
                <Bell className="h-10 w-10 text-slate-200" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Nenhuma notificação encontrada</h3>
              <p className="text-sm text-slate-500 mt-2 max-w-xs mx-auto">
                {filterType || filterRead !== undefined 
                  ? "Tente ajustar seus filtros para encontrar o que procura."
                  : "Por enquanto está tudo tranquilo por aqui. Notificaremos você assim que algo acontecer."}
              </p>
              {(filterType || filterRead !== undefined) && (
                <Button 
                  variant="outline" 
                  className="mt-6 h-9"
                  onClick={() => {
                    setFilterType(undefined)
                    setFilterRead(undefined)
                  }}
                >
                  Limpar todos os filtros
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
