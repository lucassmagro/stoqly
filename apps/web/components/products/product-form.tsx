'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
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
import { useRouter } from 'next/navigation'
import { useState } from 'react'

const schema = z.object({
  name: z.string().min(1, 'Nome obrigatório').max(120),
  category: z.string().min(1, 'Categoria obrigatória'),
  unit: z.string().min(1, 'Unidade obrigatória'),
  sell_price: z.number().positive('Preço de venda deve ser positivo'),
  cost_price: z.number().nonnegative().optional(),
  stock_current: z.number().int().nonnegative(),
  stock_min: z.number().int().nonnegative(),
  barcode: z.string().optional(),
})

type FormData = z.infer<typeof schema>

interface ProductFormProps {
  defaultValues?: Partial<FormData>
  productId?: string
  categories: string[]
  units: string[]
}

export function ProductForm({ defaultValues, productId, categories, units }: ProductFormProps) {
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)
  const isEditing = !!productId

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      stock_current: 0,
      stock_min: 0,
      ...defaultValues,
    },
  })

  const onSubmit = async (data: FormData) => {
    setSubmitting(true)
    try {
      const url = isEditing ? `/api/products/${productId}` : '/api/products'
      const method = isEditing ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) {
        const err = await res.json()
        toast.error(err.error ?? 'Erro ao salvar produto')
        return
      }
      toast.success(isEditing ? 'Produto atualizado!' : 'Produto cadastrado!')
      router.push('/estoque')
      router.refresh()
    } catch {
      toast.error('Erro de conexão')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 max-w-xl">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <Label htmlFor="name">Nome do produto *</Label>
          <Input id="name" {...register('name')} placeholder="Ex: Coca-Cola 2L" className="mt-1" />
          {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name.message}</p>}
        </div>

        <div>
          <Label htmlFor="category">Categoria *</Label>
          <Select onValueChange={(v) => { if (v !== null) setValue('category', v) }} defaultValue={defaultValues?.category}>
            <SelectTrigger id="category" className="mt-1">
              <SelectValue placeholder="Selecione..." />
            </SelectTrigger>
            <SelectContent>
              {categories.map((c) => (
                <SelectItem key={c} value={c}>{c}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.category && <p className="text-xs text-red-500 mt-1">{errors.category.message}</p>}
        </div>

        <div>
          <Label htmlFor="unit">Unidade *</Label>
          <Select onValueChange={(v) => { if (v !== null) setValue('unit', v) }} defaultValue={defaultValues?.unit}>
            <SelectTrigger id="unit" className="mt-1">
              <SelectValue placeholder="Selecione..." />
            </SelectTrigger>
            <SelectContent>
              {units.map((u) => (
                <SelectItem key={u} value={u}>{u}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.unit && <p className="text-xs text-red-500 mt-1">{errors.unit.message}</p>}
        </div>

        <div>
          <Label htmlFor="sell_price">Preço de venda (R$) *</Label>
          <Input id="sell_price" type="number" step="0.01" {...register('sell_price', { valueAsNumber: true })} placeholder="0,00" className="mt-1" />
          {errors.sell_price && <p className="text-xs text-red-500 mt-1">{errors.sell_price.message}</p>}
        </div>

        <div>
          <Label htmlFor="cost_price">Custo de Compra (R$)</Label>
          <Input id="cost_price" type="number" step="0.01" {...register('cost_price', { valueAsNumber: true })} placeholder="0,00" className="mt-1" />
          {errors.cost_price && <p className="text-xs text-red-500 mt-1">{errors.cost_price.message}</p>}
        </div>

        <div className="sm:col-span-2">
          {(() => {
            const sell = watch('sell_price')
            const cost = watch('cost_price')
            if (sell > 0 && cost !== undefined) {
              const profit = sell - cost
              const margin = (profit / sell) * 100
              const isNegative = margin < 0
              return (
                <div className={`text-xs font-medium px-2 py-1 rounded-md inline-block ${isNegative ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600'}`}>
                  Lucro: R$ {profit.toFixed(2)} | Margem: {margin.toFixed(1)}%
                </div>
              )
            }
            return null
          })()}
        </div>

        <div>
          <Label htmlFor="stock_current">Estoque atual</Label>
          <Input id="stock_current" type="number" {...register('stock_current', { valueAsNumber: true })} className="mt-1" />
        </div>

        <div>
          <Label htmlFor="stock_min">Estoque mínimo</Label>
          <Input id="stock_min" type="number" {...register('stock_min', { valueAsNumber: true })} className="mt-1" />
          <p className="text-xs text-slate-500 mt-1">Alerta quando atingir esse valor</p>
        </div>

        <div className="sm:col-span-2">
          <Label htmlFor="barcode">Código de barras (opcional)</Label>
          <Input id="barcode" {...register('barcode')} placeholder="EAN-13 ou outro" className="mt-1" />
        </div>
      </div>

      <div className="flex gap-3 pt-2">
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Salvando...' : isEditing ? 'Salvar alterações' : 'Cadastrar produto'}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancelar
        </Button>
      </div>
    </form>
  )
}
