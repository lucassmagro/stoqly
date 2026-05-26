'use client'

import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { PageHeader } from '@/components/shared/page-header'
import { KpiCard } from '@/components/dashboard/kpi-card'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts'
import { formatCurrency } from '@/lib/utils'
import { TrendingUp, DollarSign, PieChart, ArrowUpRight, ArrowDownRight, AlertCircle } from 'lucide-react'
import type { ProfitabilityData, ProductProfitability } from '@/lib/analytics/profitability'

const PERIODS = [
  { label: '7 dias', value: '7' },
  { label: '30 dias', value: '30' },
  { label: '90 dias', value: '90' },
]

export default function LucratividadePage() {
  const [days, setDays] = useState('30')
  const { data, isLoading } = useQuery<ProfitabilityData>({
    queryKey: ['analytics', 'profitability', days],
    queryFn: async () => {
      const res = await fetch(`/api/analytics/profitability?days=${days}`)
      return res.json()
    },
  })

  const topProfit = useMemo(() => 
    [...(data?.products || [])].sort((a, b) => b.profit - a.profit).slice(0, 10)
  , [data])

  const topMargin = useMemo(() => 
    [...(data?.products || [])].sort((a, b) => b.margin - a.margin).slice(0, 10)
  , [data])

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)}
        </div>
        <Skeleton className="h-96 w-full" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Relatório de Lucratividade"
        description="Análise de margem e lucro por produto e período"
        action={
          <div className="flex gap-2">
            {PERIODS.map((p) => (
              <Button
                key={p.value}
                variant={days === p.value ? 'default' : 'outline'}
                size="sm"
                onClick={() => setDays(p.value)}
              >
                {p.label}
              </Button>
            ))}
          </div>
        }
      />

      {/* Resumo */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Receita total"
          value={formatCurrency(data?.revenue || 0)}
          icon={<DollarSign size={18} />}
          accent="blue"
        />
        <KpiCard
          title="Custo total"
          value={formatCurrency(data?.cost || 0)}
          icon={<AlertCircle size={18} />}
          accent="slate"
        />
        <KpiCard
          title="Lucro Bruto"
          value={formatCurrency(data?.profit || 0)}
          icon={<TrendingUp size={18} />}
          accent="emerald"
        />
        <KpiCard
          title="Margem Média"
          value={`${(data?.margin || 0).toFixed(1)}%`}
          icon={<PieChart size={18} />}
          accent="blue"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top 10 Lucro Absoluto */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-semibold">Top 10 Produtos por Lucro (R$)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topProfit} layout="vertical" margin={{ left: 40, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                  <XAxis type="number" hide />
                  <YAxis 
                    dataKey="name" 
                    type="category" 
                    width={100} 
                    tick={{ fontSize: 11 }} 
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip 
                    formatter={(val: number) => formatCurrency(val)}
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                  />
                  <Bar dataKey="profit" fill="#10b981" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Top 10 Margem % */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-semibold">Top 10 Produtos por Margem (%)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topMargin} layout="vertical" margin={{ left: 40, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                  <XAxis type="number" hide domain={[0, 100]} />
                  <YAxis 
                    dataKey="name" 
                    type="category" 
                    width={100} 
                    tick={{ fontSize: 11 }} 
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip 
                    formatter={(val: number) => `${val.toFixed(1)}%`}
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                  />
                  <Bar dataKey="margin" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabela de Detalhes */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Detalhamento por Produto</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50 hover:bg-slate-50">
                <TableHead>Produto</TableHead>
                <TableHead className="text-right">Qtd Vendida</TableHead>
                <TableHead className="text-right">Receita</TableHead>
                <TableHead className="text-right">Custo Total</TableHead>
                <TableHead className="text-right">Lucro</TableHead>
                <TableHead className="text-right">Margem %</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.products.map((p) => {
                const marginStatus = p.margin > 30 ? 'high' : p.margin < 10 ? 'low' : 'medium'
                const hasNoCost = !p.hasCost

                return (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">
                      {p.name}
                      {hasNoCost && (
                        <Badge variant="outline" className="ml-2 text-[10px] bg-amber-50 text-amber-600 border-amber-200">
                          Sem custo
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">{p.quantity}</TableCell>
                    <TableCell className="text-right font-medium">{formatCurrency(p.revenue)}</TableCell>
                    <TableCell className="text-right text-slate-500">{formatCurrency(p.cost)}</TableCell>
                    <TableCell className={`text-right font-semibold ${p.profit >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                      {formatCurrency(p.profit)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge 
                        variant="secondary" 
                        className={cn(
                          "w-16 justify-center",
                          marginStatus === 'high' && "bg-emerald-100 text-emerald-700",
                          marginStatus === 'low' && "bg-red-100 text-red-700",
                          marginStatus === 'medium' && "bg-slate-100 text-slate-700"
                        )}
                      >
                        {p.margin.toFixed(1)}%
                      </Badge>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

function cn(...classes: any[]) {
  return classes.filter(Boolean).join(' ')
}
