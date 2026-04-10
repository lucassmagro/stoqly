'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import { UserPlus } from 'lucide-react'

export function InviteMemberButton({ orgId }: { orgId: string }) {
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('org:vendor')
  const [loading, setLoading] = useState(false)

  const handleInvite = async () => {
    if (!email.trim()) {
      toast.error('Informe o e-mail')
      return
    }
    setLoading(true)
    try {
      const res = await fetch('/api/users/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, role, orgId }),
      })
      if (!res.ok) {
        const err = await res.json()
        toast.error(err.error ?? 'Erro ao enviar convite')
        return
      }
      toast.success(`Convite enviado para ${email}`)
      setOpen(false)
      setEmail('')
    } catch {
      toast.error('Erro de conexão')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        <UserPlus size={15} className="mr-1.5" />
        Convidar membro
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Convidar membro</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div>
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="colega@empresa.com"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="role">Papel</Label>
              <Select value={role} onValueChange={(v) => { if (v !== null) setRole(v) }}>
                <SelectTrigger id="role" className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="org:admin">Admin</SelectItem>
                  <SelectItem value="org:manager">Gerente</SelectItem>
                  <SelectItem value="org:vendor">Vendedor</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button className="w-full" onClick={handleInvite} disabled={loading}>
              {loading ? 'Enviando...' : 'Enviar convite'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
