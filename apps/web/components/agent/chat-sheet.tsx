'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Send, Bot, User } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import type { PendingAction } from '@/lib/agent/tools'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  pendingAction?: PendingAction
}

const QUICK_PROMPTS = [
  'Quanto vendi hoje?',
  'Quais produtos estão em falta?',
  'O que mais vendi esse mês?',
]

interface ChatSheetProps {
  open: boolean
  onClose: () => void
}

export function ChatSheet({ open, onClose }: ChatSheetProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: 'Olá! Sou seu assistente do Stoqly. Posso registrar vendas, consultar estoque e gerar relatórios. Como posso ajudar?',
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [sessionId] = useState(() => crypto.randomUUID())
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.style.height = 'auto'
      inputRef.current.style.height = `${inputRef.current.scrollHeight}px`
    }
  }, [input])

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || loading) return

    const userMsg: Message = { id: crypto.randomUUID(), role: 'user', content: text.trim() }
    setMessages((prev) => [...prev, userMsg])
    setInput('')
    setLoading(true)

    const assistantId = crypto.randomUUID()
    setMessages((prev) => [...prev, { id: assistantId, role: 'assistant', content: '' }])

    try {
      const res = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text.trim(), sessionId }),
      })

      if (!res.ok) {
        const err = await res.json()
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, content: err.error ?? 'Erro ao processar sua mensagem.' }
              : m
          )
        )
        return
      }

      const reader = res.body?.getReader()
      const decoder = new TextDecoder()
      let fullText = ''

      if (reader) {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          const chunk = decoder.decode(value, { stream: true })
          fullText += chunk

          // Verificar se é uma PendingAction (JSON especial)
          const pendingMatch = fullText.match(/(\{[^}]*"type":"pending"[^}]*\})/s)
          if (pendingMatch) {
            try {
              const action: PendingAction = JSON.parse(pendingMatch[1])
              setPendingAction(action)
              const displayText = fullText.replace(pendingMatch[1], '').trim()
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, content: displayText || 'Confirme a ação abaixo:', pendingAction: action } : m
                )
              )
              continue
            } catch { /* não é JSON válido, tratar como texto */ }
          }

          setMessages((prev) =>
            prev.map((m) => (m.id === assistantId ? { ...m, content: fullText } : m))
          )
        }
      }
    } catch {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId ? { ...m, content: 'Não foi possível conectar ao assistente.' } : m
        )
      )
    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }, [loading, sessionId])

  async function confirmAction(action: PendingAction) {
    setPendingAction(null)
    setLoading(true)

    try {
      const endpoint =
        action.action === 'sale'
          ? '/api/sales'
          : action.action === 'loss'
          ? '/api/stock/movements'
          : '/api/stock/movements'

      await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...action, fromAgent: true }),
      })

      const confirmMsg: Message = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content:
          action.action === 'sale'
            ? `✅ Venda registrada! Total: ${formatCurrency(action.total ?? 0)}`
            : action.action === 'loss'
            ? `✅ Baixa registrada: ${action.items[0]?.quantity} ${action.items[0]?.unit} de ${action.items[0]?.productName}`
            : `✅ Entrada de estoque registrada!`,
      }
      setMessages((prev) => [...prev, confirmMsg])
    } catch {
      setMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: 'assistant', content: '❌ Erro ao executar a ação. Tente novamente.' },
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
        <SheetContent side="right" className="w-full sm:w-[420px] p-0 flex flex-col">
          <SheetHeader className="px-4 py-3 border-b border-slate-200 shrink-0">
            <SheetTitle className="flex items-center gap-2 text-base">
              <Bot size={18} className="text-blue-600" />
              Assistente Stoqly
              <Badge variant="secondary" className="text-xs font-normal">IA</Badge>
            </SheetTitle>
          </SheetHeader>

          {/* Mensagens */}
          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                    msg.role === 'user' ? 'bg-blue-600' : 'bg-slate-200'
                  }`}
                >
                  {msg.role === 'user' ? (
                    <User size={14} className="text-white" />
                  ) : (
                    <Bot size={14} className="text-slate-600" />
                  )}
                </div>
                <div
                  className={`max-w-[80%] rounded-lg px-3 py-2 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white rounded-tr-none'
                      : 'bg-slate-100 text-slate-900 rounded-tl-none'
                  }`}
                >
                  {msg.content || (
                    <span className="inline-flex gap-1">
                      <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:0ms]" />
                      <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:150ms]" />
                      <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:300ms]" />
                    </span>
                  )}

                  {/* PendingAction embutida na mensagem */}
                  {msg.pendingAction && (
                    <div className="mt-3 bg-white border border-slate-200 rounded-lg p-3">
                      <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-2">
                        Confirmar ação
                      </p>
                      {msg.pendingAction.items.map((item, i) => (
                        <div key={i} className="text-sm text-slate-700">
                          {item.quantity}× {item.productName}
                          {item.unitPrice && ` — ${formatCurrency(item.unitPrice * item.quantity)}`}
                        </div>
                      ))}
                      {msg.pendingAction.total && (
                        <p className="text-sm font-semibold text-slate-900 mt-1">
                          Total: {formatCurrency(msg.pendingAction.total)}
                        </p>
                      )}
                      <div className="flex gap-2 mt-3">
                        <Button
                          size="sm"
                          className="flex-1"
                          onClick={() => confirmAction(msg.pendingAction!)}
                        >
                          Confirmar
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1"
                          onClick={() => setPendingAction(null)}
                        >
                          Cancelar
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick prompts */}
          {messages.length === 1 && (
            <div className="px-4 pb-2 flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => sendMessage(prompt)}
                  className="text-xs px-3 py-1.5 rounded-full border border-blue-200 text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <div className="px-4 py-3 border-t border-slate-200 shrink-0">
            <div className="flex gap-2 items-end">
              <textarea
                ref={inputRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    sendMessage(input)
                  }
                }}
                placeholder="Digite um comando ou pergunta..."
                disabled={loading}
                className="flex-1 resize-none px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 max-h-32"
                style={{ height: 'auto' }}
              />
              <Button
                size="sm"
                onClick={() => sendMessage(input)}
                disabled={!input.trim() || loading}
                className="h-9 w-9 p-0 shrink-0"
                aria-label="Enviar mensagem"
              >
                <Send size={16} />
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* AlertDialog para confirmação pendente (fallback) */}
      <AlertDialog open={!!pendingAction} onOpenChange={(o) => !o && setPendingAction(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar ação</AlertDialogTitle>
            <AlertDialogDescription className="space-y-1">
              {pendingAction?.items.map((item, i) => (
                <span key={i} className="block text-sm">
                  {item.quantity}× {item.productName}
                  {item.unitPrice && ` — ${formatCurrency(item.unitPrice * item.quantity)}`}
                </span>
              ))}
              {pendingAction?.total && (
                <span className="block font-semibold mt-1">Total: {formatCurrency(pendingAction.total)}</span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => pendingAction && confirmAction(pendingAction)}>
              Confirmar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
