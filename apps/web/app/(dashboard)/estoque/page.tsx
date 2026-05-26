'use client'

import { Suspense, useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import { PageHeader } from '@/components/shared/page-header'
import { ProductTable } from '@/components/products/product-table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { X } from 'lucide-react'
import Link from 'next/link'

function EstoqueContent() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const searchParams = useSearchParams()
  const filterAlerts = searchParams.get('filter') === 'alerts'

  const fetchProducts = useCallback(async (q = '') => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ limit: '100' })
      if (q) params.set('search', q)
      if (filterAlerts) params.set('alerts', 'true')
      const res = await fetch(`/api/products?${params}`)
      const data = await res.json()
      setProducts(data.products ?? [])
    } catch (err) {
      console.error('Fetch products error:', err)
    } finally {
      setLoading(false)
    }
  }, [filterAlerts])

  useEffect(() => {
    const timer = setTimeout(() => fetchProducts(search), 300)
    return () => clearTimeout(timer)
  }, [search, fetchProducts])

  return (
    <div>
      <PageHeader
        title="Estoque"
        description="Gerencie seus produtos e controle de estoque"
        action={filterAlerts ? (
          <Link href="/estoque">
            <Button variant="outline" size="sm">
              <X className="h-4 w-4 mr-1" /> Limpar filtro
            </Button>
          </Link>
        ) : undefined}
      />
      {filterAlerts && (
        <div className="mb-4">
          <Badge variant="destructive">Mostrando apenas produtos com estoque baixo</Badge>
        </div>
      )}
      <ProductTable
        products={products}
        loading={loading}
        onSearch={setSearch}
      />
    </div>
  )
}

export default function EstoquePage() {
  return (
    <Suspense>
      <EstoqueContent />
    </Suspense>
  )
}
