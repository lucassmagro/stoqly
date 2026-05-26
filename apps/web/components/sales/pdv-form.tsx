'use client'

import { useState, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import { formatCurrency } from '@/lib/utils'
import { Plus, Trash2, Search } from 'lucide-react'

interface Product {
  id: string
  name: string
  unit: string
  sell_price: number
  stock_current: number
}

interface SaleItem {
  product: Product
  quantity: number
  unit_price: number
}

interface PdvFormProps {
  products: Product[]
}

const PAYMENT_OPTIONS = [
  { value: 'pix', label: 'PIX' },
  { value: 'cash', label: 'Dinheiro' },
  { value: 'debit', label: 'Débito' },
  { value: 'credit', label: 'Crédito' },
]

export function PdvForm({ products: initialProducts }: PdvFormProps) {
  const router = useRouter()
  const [products, setProducts] = useState<Product[]>(initialProducts)
  const [items, setItems] = useState<SaleItem[]>([])
  const [paymentMethod, setPaymentMethod] = useState('pix')
  const [discount, setDiscount] = useState(0)
  const [productSearch, setProductSearch] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [loading, setLoading] = useState(false)

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/products?limit=100&alerts=false')
      const data = await res.json()
      // Filter out products without stock for POS
      setProducts((data.products ?? []).filter((p: any) => p.stock_current > 0))
    } catch (err) {
      console.error('POS fetch products error:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchProducts()
  }, [fetchProducts])

  const filteredProducts = products.filter(
    (p) => p.name.toLowerCase().includes(productSearch.toLowerCase()) && p.stock_current > 0
  )

  const addItem = (product: Product) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.product.id === product.id)
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id
            ? { ...i, quantity: Math.min(i.quantity + 1, product.stock_current) }
            : i
        )
      }
      return [...prev, { product, quantity: 1, unit_price: product.sell_price }]
    })
    setProductSearch('')
  }

  const updateQuantity = (productId: string, qty: number) => {
    if (qty <= 0) {
      setItems((prev) => prev.filter((i) => i.product.id !== productId))
      return
    }
    setItems((prev) =>
      prev.map((i) =>
        i.product.id === productId
          ? { ...i, quantity: Math.min(qty, i.product.stock_current) }
          : i
      )
    )
  }

  const updatePrice = (productId: string, price: number) => {
    setItems((prev) =>
      prev.map((i) => (i.product.id === productId ? { ...i, unit_price: price } : i))
    )
  }

  const subtotal = items.reduce((s, i) => s + i.unit_price * i.quantity, 0)
  const total = Math.max(subtotal - discount, 0)

  const handleSubmit = async () => {
    if (items.length === 0) {
      toast.error('Adicione pelo menos um produto')
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch('/api/sales', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: items.map((i) => ({
            product_id: i.product.id,
            quantity: i.quantity,
            unit_price: i.unit_price,
          })),
          payment_method: paymentMethod,
          discount,
          channel: 'counter',
        }),
      })
      if (!res.ok) {
        const err = await res.json()
        toast.error(err.error ?? 'Erro ao registrar venda')
        return
      }
      toast.success(`Venda registrada! Total: ${formatCurrency(total)}`)
      router.push('/vendas')
      router.refresh()
    } catch {
      toast.error('Erro de conexão')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Seletor de produtos */}
      <div className="lg:col-span-2 space-y-4">
        <div>
          <Label>Adicionar produto</Label>
          <div className="relative mt-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
              placeholder="Buscar por nome..."
              className="pl-9"
            />
          </div>
          {productSearch && filteredProducts.length > 0 && (
            <div className="mt-1 border border-slate-200 rounded-lg bg-white shadow-sm divide-y divide-slate-100 max-h-48 overflow-y-auto">
              {filteredProducts.slice(0, 8).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => addItem(p)}
                    className="w-full flex items-center justify-between px-3 py-2.5 hover:bg-slate-50 text-left cursor-pointer group"
                  >
                    <div className="pointer-events-none">
                      <span className="text-sm font-medium text-slate-900">{p.name}</span>
                      <span className="text-xs text-slate-500 ml-2">({p.stock_current} {p.unit})</span>
                    </div>
                    <span className="text-sm font-medium text-slate-700 pointer-events-none">{formatCurrency(p.sell_price)}</span>
                  </button>
              ))}
            </div>
          )}
        </div>

        {/* Itens da venda */}
        {items.length > 0 ? (
          <div className="rounded-lg border border-slate-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="text-left px-4 py-2.5 font-medium text-slate-600">Produto</th>
                  <th className="text-center px-3 py-2.5 font-medium text-slate-600 w-24">Qtd</th>
                  <th className="text-right px-4 py-2.5 font-medium text-slate-600 w-28">Preço</th>
                  <th className="text-right px-4 py-2.5 font-medium text-slate-600 w-24">Total</th>
                  <th className="w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item) => (
                  <tr key={item.product.id}>
                    <td className="px-4 py-3">
                      <span className="font-medium text-slate-900">{item.product.name}</span>
                      <Badge variant="secondary" className="text-xs ml-2">{item.product.unit}</Badge>
                    </td>
                    <td className="px-3 py-3">
                      <Input
                        type="number"
                        min={1}
                        max={item.product.stock_current}
                        value={item.quantity}
                        onChange={(e) => updateQuantity(item.product.id, parseInt(e.target.value) || 0)}
                        className="h-8 text-center w-20 mx-auto"
                      />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Input
                        type="number"
                        min={0}
                        step={0.01}
                        value={item.unit_price}
                        onChange={(e) => updatePrice(item.product.id, parseFloat(e.target.value) || 0)}
                        className="h-8 text-right w-24 ml-auto"
                      />
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-slate-900">
                      {formatCurrency(item.unit_price * item.quantity)}
                    </td>
                    <td className="px-2 py-3">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.product.id, 0)}
                        className="text-slate-400 hover:text-red-500 cursor-pointer p-1"
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="rounded-lg border-2 border-dashed border-slate-200 py-12 flex flex-col items-center text-slate-400">
            <Plus size={24} className="mb-2 opacity-50" />
            <p className="text-sm">Busque e adicione produtos acima</p>
          </div>
        )}
      </div>

      {/* Resumo e pagamento */}
      <div className="bg-white rounded-lg border border-slate-200 p-5 h-fit space-y-4">
        <h3 className="font-semibold text-slate-900">Resumo da venda</h3>

        <div className="space-y-1.5 text-sm">
          <div className="flex justify-between text-slate-600">
            <span>Subtotal</span>
            <span>{formatCurrency(subtotal)}</span>
          </div>
          <div className="flex items-center justify-between text-slate-600">
            <span>Desconto (R$)</span>
            <Input
              type="number"
              min={0}
              max={subtotal}
              step={0.01}
              value={discount}
              onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
              className="h-7 w-28 text-right"
            />
          </div>
          <div className="flex justify-between font-bold text-base text-slate-900 pt-1 border-t border-slate-100">
            <span>Total</span>
            <span className="text-blue-600">{formatCurrency(total)}</span>
          </div>
        </div>

        <div>
          <Label className="text-xs text-slate-500 mb-1.5 block">Forma de pagamento</Label>
          <div className="grid grid-cols-2 gap-2">
            {PAYMENT_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setPaymentMethod(opt.value)}
                className={`py-2 px-3 rounded-lg text-sm font-medium border transition-colors cursor-pointer ${
                  paymentMethod === opt.value
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <Button
          className="w-full"
          onClick={handleSubmit}
          disabled={submitting || items.length === 0}
          size="lg"
        >
          {submitting ? 'Registrando...' : `Confirmar venda · ${formatCurrency(total)}`}
        </Button>
      </div>
    </div>
  )
}
