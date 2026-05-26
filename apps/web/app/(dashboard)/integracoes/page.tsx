'use client'

import { useState, useEffect } from 'react'
import { 
  ShoppingBag, 
  RefreshCw, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle,
  History,
  Link as LinkIcon,
  ExternalLink
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription, 
  DialogFooter 
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'

interface IntegrationLog {
  id: string
  integration: string
  productId: string
  type: string
  message: string
  timestamp: string
}

export default function IntegrationsPage() {
  const [logs, setLogs] = useState<IntegrationLog[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isConfigOpen, setIsConfigOpen] = useState(false)
  const [isWhatsAppOpen, setIsWhatsAppOpen] = useState(false)
  const [isWhatsAppConnected, setIsWhatsAppConnected] = useState(false)
  const [whatsAppPhone, setWhatsAppPhone] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  // Em um app real, buscaríamos via API. Aqui simulamos com LocalDB
  useEffect(() => {
    const fetchLogs = async () => {
      const response = await fetch('/api/dev/integration-logs')
      if (response.ok) {
        const data = await response.json()
        setLogs(data)
      }
    }
    
    const fetchStatus = async () => {
      const response = await fetch('/api/integrations/whatsapp')
      if (response.ok) {
        const data = await response.json()
        setIsWhatsAppConnected(data.connected)
        setWhatsAppPhone(data.settings?.phone || '')
      }
    }

    fetchLogs()
    fetchStatus()
    const interval = setInterval(() => {
      fetchLogs()
    }, 5000)
    return () => clearInterval(interval)
  }, [])

  const handleSyncAll = async () => {
    setIsLoading(true)
    try {
      const res = await fetch('/api/integrations/ifood/sync', { method: 'POST' })
      if (!res.ok) throw new Error('Sync failed')
      toast.success('Sincronização iniciada com sucesso!')
    } catch (err) {
      console.error(err)
      toast.error('Erro ao iniciar sincronização.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSaveConfig = async () => {
    setIsSaving(true)
    // Simular delay de salvamento
    await new Promise(resolve => setTimeout(resolve, 1500))
    setIsSaving(false)
    setIsConfigOpen(false)
    toast.success('Configurações do iFood salvas com sucesso!')
  }

  const handleConnectWhatsApp = async () => {
    setIsSaving(true)
    try {
      const res = await fetch('/api/integrations/whatsapp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          action: 'connect',
          settings: { phone: whatsAppPhone }
        })
      })
      if (res.ok) {
        setIsWhatsAppConnected(true)
        setIsWhatsAppOpen(false)
        toast.success('WhatsApp Business conectado com sucesso!')
      }
    } catch (err) {
      toast.error('Erro ao conectar WhatsApp.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDisconnectWhatsApp = async () => {
    setIsLoading(true)
    try {
      const res = await fetch('/api/integrations/whatsapp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'disconnect' })
      })
      if (res.ok) {
        setIsWhatsAppConnected(false)
        toast.success('WhatsApp Business desconectado.')
      }
    } catch (err) {
      toast.error('Erro ao desconectar.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="p-8 space-y-8 animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Integrações</h1>
          <p className="text-slate-500 mt-2">Gerencie a conexão com canais de venda externos.</p>
        </div>
        <Button 
          onClick={handleSyncAll} 
          disabled={isLoading}
          className="bg-indigo-600 hover:bg-indigo-700 text-white"
        >
          <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          Sincronizar Tudo
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Status iFood */}
        <Card className="border-orange-100 bg-orange-50/30">
          <CardHeader className="pb-2">
            <div className="flex justify-between items-start">
              <div className="p-2 bg-orange-500 rounded-lg">
                <ShoppingBag className="h-6 w-6 text-white" />
              </div>
              <Badge variant="outline" className="bg-green-100 text-green-700 border-green-200">
                Conectado
              </Badge>
            </div>
            <CardTitle className="mt-4">iFood Delivery</CardTitle>
            <CardDescription>Sincronização de estoque e cardápio.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-xs text-slate-500 space-y-1">
              <div className="flex justify-between">
                <span>Última Sincronização:</span>
                <span className="font-medium">Há 5 minutos</span>
              </div>
              <div className="flex justify-between">
                <span>Produtos Vinculados:</span>
                <span className="font-medium">12 itens</span>
              </div>
            </div>
            <Button 
              variant="outline" 
              size="sm" 
              className="w-full mt-4 border-orange-200 text-orange-700 hover:bg-orange-100"
              onClick={() => setIsConfigOpen(true)}
            >
              Configurar
            </Button>
          </CardContent>
        </Card>

        {/* Status WhatsApp */}
        <Card className={cn(
          "border-green-100 transition-all",
          isWhatsAppConnected ? "bg-green-50/50" : "bg-slate-50 opacity-90"
        )}>
          <CardHeader className="pb-2">
            <div className="flex justify-between items-start">
              <div className="p-2 bg-green-600 rounded-lg">
                <LinkIcon className="h-6 w-6 text-white" />
              </div>
              <Badge 
                variant={isWhatsAppConnected ? "default" : "outline"}
                className={isWhatsAppConnected ? "bg-green-600" : "text-slate-500"}
              >
                {isWhatsAppConnected ? "Conectado" : "Desconectado"}
              </Badge>
            </div>
            <CardTitle className="mt-4">WhatsApp Business</CardTitle>
            <CardDescription>Automação de pedidos e catálogo.</CardDescription>
          </CardHeader>
          <CardContent>
            {isWhatsAppConnected ? (
              <div className="text-xs text-slate-500 space-y-1">
                <div className="flex justify-between">
                  <span>Status:</span>
                  <span className="font-medium text-green-600">Online</span>
                </div>
                <div className="flex justify-between">
                  <span>Sessão:</span>
                  <span className="font-medium">Ativa (Android)</span>
                </div>
                <div className="flex justify-between">
                  <span>Alertas para:</span>
                  <span className="font-medium text-blue-600">{whatsAppPhone || 'Não configurado'}</span>
                </div>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="w-full mt-4 border-green-200 text-green-700 hover:bg-green-100"
                  disabled={isLoading}
                  onClick={handleDisconnectWhatsApp}
                >
                  {isLoading ? 'Desconectando...' : 'Desconectar'}
                </Button>
              </div>
            ) : (
              <Button 
                variant="outline" 
                size="sm" 
                className="w-full mt-4 border-green-600 text-green-600 hover:bg-green-50"
                onClick={() => setIsWhatsAppOpen(true)}
              >
                Conectar via QR Code
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Status Mercado Livre (Mock) */}
        <Card className="border-yellow-100 bg-yellow-50/30 opacity-60">
          <CardHeader className="pb-2">
            <div className="flex justify-between items-start">
              <div className="p-2 bg-yellow-400 rounded-lg">
                <ExternalLink className="h-6 w-6 text-slate-900" />
              </div>
              <Badge variant="secondary">Pausado</Badge>
            </div>
            <CardTitle className="mt-4">Mercado Livre</CardTitle>
            <CardDescription>Gestão de anúncios e estoque full.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="ghost" size="sm" className="w-full mt-4" disabled>
              Reconectar
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Histórico de Sincronização */}
        <Card className="shadow-lg border-slate-200">
          <CardHeader>
            <div className="flex items-center gap-2">
              <History className="h-5 w-5 text-indigo-600" />
              <CardTitle>Histórico de Sincronização</CardTitle>
            </div>
            <CardDescription>Eventos recentes de atualização entre canais.</CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[400px] pr-4">
              <div className="space-y-4">
                {logs.length === 0 ? (
                  <div className="text-center py-12 text-slate-400 italic">
                    Nenhum evento registrado recentemente.
                  </div>
                ) : (
                  logs.map((log) => (
                    <div key={log.id} className="flex gap-4 p-3 rounded-lg border border-slate-100 bg-white hover:border-indigo-100 transition-colors">
                      <div className="mt-1">
                        {log.type === 'ERROR' ? (
                          <XCircle className="h-5 w-5 text-rose-500" />
                        ) : log.type === 'STATUS_UPDATE' ? (
                          <AlertTriangle className="h-5 w-5 text-amber-500" />
                        ) : (
                          <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                        )}
                      </div>
                      <div className="flex-1 space-y-1">
                        <div className="flex justify-between">
                          <p className="text-sm font-semibold text-slate-900">
                            {log.integration.toUpperCase()} - {log.type}
                          </p>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {new Date(log.timestamp).toLocaleTimeString()}
                          </span>
                        </div>
                        <p className="text-sm text-slate-600">{log.message}</p>
                        <p className="text-[10px] text-slate-400 italic">Produto: {log.productId}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Resumo da Integração */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Configuração de Regras</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                <div>
                  <p className="text-sm font-medium">Pausar no iFood se estoque = 0</p>
                  <p className="text-xs text-slate-500">Evita cancelamentos por falta de item.</p>
                </div>
                <div className="h-6 w-11 bg-indigo-600 rounded-full relative p-1 cursor-pointer">
                  <div className="h-4 w-4 bg-white rounded-full ml-auto shadow-sm" />
                </div>
              </div>
              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                <div>
                  <p className="text-sm font-medium">Alerta de divergência de preço</p>
                  <p className="text-xs text-slate-500">Notifica se o preço no iFood for menor.</p>
                </div>
                <div className="h-6 w-11 bg-slate-300 rounded-full relative p-1 cursor-not-allowed">
                  <div className="h-4 w-4 bg-white rounded-full shadow-sm" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-indigo-900 text-white border-none shadow-xl">
            <CardHeader>
              <CardTitle>Venda mais com IA</CardTitle>
              <CardDescription className="text-indigo-200">O Stoqly AI analisa seu cardápio e sugere combos baseados no histórico.</CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full bg-white text-indigo-900 hover:bg-indigo-50 font-bold">
                Ativar Sugestões Inteligentes
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={isConfigOpen} onOpenChange={setIsConfigOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Configuração iFood</DialogTitle>
            <DialogDescription>
              Ajuste os parâmetros da integração com sua loja iFood.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="loja-id">Loja ID</Label>
              <Input id="loja-id" defaultValue="STORE_8821" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="merchant-id">Merchant ID</Label>
              <Input id="merchant-id" defaultValue="m-992381" disabled className="bg-slate-50" />
              <p className="text-[10px] text-slate-400">ID fornecido pelo iFood (Somente leitura).</p>
            </div>
            <div className="flex items-center justify-between p-3 border rounded-lg bg-slate-50">
              <div className="space-y-0.5">
                <Label className="text-sm">Pausar se estoque zerar</Label>
                <p className="text-xs text-slate-500">Auto-pausa de itens sem estoque.</p>
              </div>
              <div className="h-5 w-9 bg-indigo-600 rounded-full p-1 cursor-pointer">
                <div className="h-3 w-3 bg-white rounded-full ml-auto" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsConfigOpen(false)}>
              Cancelar
            </Button>
            <Button 
              className="bg-indigo-600 hover:bg-indigo-700 text-white"
              onClick={handleSaveConfig}
              disabled={isSaving}
            >
              {isSaving ? 'Salvando...' : 'Salvar Configurações'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isWhatsAppOpen} onOpenChange={setIsWhatsAppOpen}>
        <DialogContent className="sm:max-w-md text-center">
          <DialogHeader>
            <DialogTitle className="text-center">Conectar WhatsApp</DialogTitle>
            <DialogDescription className="text-center">
              Escaneie o QR Code abaixo com seu celular para ativar a integração.
            </DialogDescription>
          </DialogHeader>
            <div className="space-y-2 text-left">
              <Label htmlFor="whatsapp-phone">Telefone para Alertas</Label>
              <Input 
                id="whatsapp-phone" 
                placeholder="(11) 99999-9999" 
                value={whatsAppPhone}
                onChange={(e) => setWhatsAppPhone(e.target.value)}
              />
              <p className="text-[10px] text-slate-400">Número que receberá as notificações automáticas.</p>
            </div>
            <div className="relative w-48 h-48 bg-white border-4 border-slate-100 rounded-xl p-2 shadow-sm flex items-center justify-center mx-auto">
              <div className="grid grid-cols-4 gap-1 opacity-20">
                {Array.from({ length: 16 }).map((_, i) => (
                  <div key={i} className="w-8 h-8 bg-slate-900 rounded-sm" />
                ))}
              </div>
              <div className="absolute inset-0 flex items-center justify-center">
                <RefreshCw size={40} className="text-blue-600 animate-spin-slow" />
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-700">Como conectar:</p>
              <ol className="text-[10px] text-slate-500 text-left list-decimal list-inside space-y-1">
                <li>Abra o WhatsApp no seu celular</li>
                <li>Toque em Dispositivos Conectados</li>
                <li>Toque em Conectar um Dispositivo</li>
                <li>Aponte a câmera para esta tela</li>
              </ol>
            </div>
          <DialogFooter className="sm:justify-center">
            <Button 
              className="bg-green-600 hover:bg-green-700 text-white w-full sm:w-auto"
              onClick={handleConnectWhatsApp}
              disabled={isSaving}
            >
              {isSaving ? 'Validando sessão...' : 'Simular Leitura QR Code'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
