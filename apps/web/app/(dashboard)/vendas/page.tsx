'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { PageHeader } from '@/components/shared/page-header'
import { SaleTable } from '@/components/sales/sale-table'
import { buttonVariants } from '@/components/ui/button'
import { Plus } from 'lucide-react'

export default function VendasPage() {
  const [sales, setSales] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchSales = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/sales?limit=50')
      const data = await res.json()
      setSales(data.sales ?? [])
    } catch {
      setSales([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchSales()
  }, [fetchSales])

  return (
    <div>
      <PageHeader
        title="Vendas"
        description="Histórico de todas as transações"
        action={
          <Link href="/vendas/nova" className={buttonVariants({ size: 'sm' })}>
            <Plus size={15} className="mr-1.5" />
            Nova venda
          </Link>
        }
      />
      <SaleTable sales={sales} loading={loading} />
    </div>
  )
}
