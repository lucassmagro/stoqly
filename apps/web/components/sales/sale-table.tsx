'use client'

import Link from 'next/link'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/shared/empty-state'
import { formatCurrency } from '@/lib/utils'
import { ShoppingCart, ChevronRight } from 'lucide-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

interface Sale {
  id: string
  total: number
  payment_method: string
  status: string
  channel: string
  created_at: string
  sale_items: Array<{ count?: number } | unknown>
}

interface SaleTableProps {
  sales: Sale[]
  loading?: boolean
}

const PAYMENT_LABELS: Record<string, string> = {
  cash: 'Dinheiro',
  pix: 'PIX',
  debit: 'Débito',
  credit: 'Crédito',
}

const STATUS_VARIANTS: Record<string, 'default' | 'secondary' | 'destructive'> = {
  confirmed: 'default',
  edited: 'secondary',
  cancelled: 'destructive',
}

const STATUS_LABELS: Record<string, string> = {
  confirmed: 'Confirmada',
  edited: 'Editada',
  cancelled: 'Cancelada',
}

export function SaleTable({ sales, loading }: SaleTableProps) {
  if (loading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 10 }).map((_, i) => (
          <Skeleton key={i} className="h-14 w-full" />
        ))}
      </div>
    )
  }

  if (sales.length === 0) {
    return (
      <EmptyState
        title="Nenhuma venda registrada"
        description="As vendas registradas via PDV ou pelo assistente IA aparecem aqui"
        icon={<ShoppingCart size={22} />}
      />
    )
  }

  return (
    <div className="rounded-lg border border-slate-200 overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-slate-50">
            <TableHead>Data</TableHead>
            <TableHead className="text-right">Total</TableHead>
            <TableHead>Pagamento</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="w-8" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {sales.map((sale) => (
            <TableRow key={sale.id} className="hover:bg-slate-50 cursor-pointer">
              <TableCell>
                <Link href={`/vendas/${sale.id}`} className="block">
                  <span className="text-sm font-medium text-slate-900">
                    {format(new Date(sale.created_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                  </span>
                </Link>
              </TableCell>
              <TableCell className="text-right font-semibold text-slate-900">
                {formatCurrency(sale.total)}
              </TableCell>
              <TableCell>
                <Badge variant="secondary" className="text-xs font-normal">
                  {PAYMENT_LABELS[sale.payment_method] ?? sale.payment_method}
                </Badge>
              </TableCell>
              <TableCell>
                <Badge variant={STATUS_VARIANTS[sale.status] ?? 'secondary'} className="text-xs">
                  {STATUS_LABELS[sale.status] ?? sale.status}
                </Badge>
              </TableCell>
              <TableCell>
                <Link href={`/vendas/${sale.id}`}>
                  <ChevronRight size={16} className="text-slate-400" />
                </Link>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
