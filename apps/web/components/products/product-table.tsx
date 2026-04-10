'use client'

import { useState } from 'react'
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
import { buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/shared/empty-state'
import { formatCurrency } from '@/lib/utils'
import { Search, Plus, AlertTriangle, ChevronRight } from 'lucide-react'

interface Product {
  id: string
  name: string
  category: string
  unit: string
  sell_price: number
  stock_current: number
  stock_min: number
}

interface ProductTableProps {
  products: Product[]
  loading?: boolean
  onSearch?: (query: string) => void
}

export function ProductTable({ products, loading, onSearch }: ProductTableProps) {
  const [search, setSearch] = useState('')

  const handleSearch = (v: string) => {
    setSearch(v)
    onSearch?.(v)
  }

  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-10 w-full" />
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Buscar produto..."
            className="pl-9"
          />
        </div>
        <Link href="/estoque/novo" className={buttonVariants({ size: 'sm' })}>
          <Plus size={15} className="mr-1.5" />
          Novo produto
        </Link>
      </div>

      {products.length === 0 ? (
        <EmptyState
          title="Nenhum produto encontrado"
          description={search ? 'Tente outro termo de busca' : 'Cadastre seu primeiro produto para começar'}
          action={
            !search ? (
              <Link href="/estoque/novo" className={buttonVariants({ size: 'sm' })}>
                <Plus size={14} className="mr-1.5" />Cadastrar produto
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="rounded-lg border border-slate-200 overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50">
                <TableHead className="w-[35%]">Produto</TableHead>
                <TableHead>Categoria</TableHead>
                <TableHead className="text-right">Preço</TableHead>
                <TableHead className="text-right">Estoque</TableHead>
                <TableHead className="w-8" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.map((product) => {
                const isAlert = product.stock_current <= product.stock_min
                const isOut = product.stock_current === 0
                return (
                  <TableRow key={product.id} className="hover:bg-slate-50 cursor-pointer">
                    <TableCell>
                      <Link href={`/estoque/${product.id}`} className="block">
                        <span className="font-medium text-slate-900">{product.name}</span>
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="text-xs font-normal">
                        {product.category}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right text-sm font-medium">
                      {formatCurrency(product.sell_price)}
                    </TableCell>
                    <TableCell className="text-right">
                      <span className={`text-sm font-medium flex items-center justify-end gap-1 ${isAlert ? 'text-amber-600' : 'text-slate-700'}`}>
                        {isAlert && <AlertTriangle size={13} />}
                        {product.stock_current} {product.unit}
                        {isOut && <Badge variant="destructive" className="text-xs ml-1">Esgotado</Badge>}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Link href={`/estoque/${product.id}`}>
                        <ChevronRight size={16} className="text-slate-400" />
                      </Link>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
