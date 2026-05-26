'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'
import { formatCurrency } from '@/lib/utils'

interface WeekdayStat {
  weekday: string
  total: number
  transactions: number
}

interface WeekdayChartProps {
  data?: WeekdayStat[]
  loading?: boolean
}

function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number; name: string }>; label?: string }) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-lg px-3 py-2 z-50 relative pointer-events-none">
      <p className="text-xs text-slate-500 mb-1">{label}</p>
      <p className="text-sm font-semibold text-slate-900">{formatCurrency(payload[0].value)}</p>
      {payload[1] && (
        <p className="text-xs text-slate-500">{payload[1].value} vendas</p>
      )}
    </div>
  )
}

export function WeekdayChart({ data, loading }: WeekdayChartProps) {
  if (loading) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <Skeleton className="h-5 w-44" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-40 w-full" />
        </CardContent>
      </Card>
    )
  }

  const isEmpty = !data || data.length === 0

  return (
    <Card className="h-[400px] flex flex-col">
      <CardHeader className="pb-2 shrink-0">
        <CardTitle className="text-sm font-semibold text-slate-700">Vendas por dia da semana</CardTitle>
      </CardHeader>
      <CardContent className="flex-1 overflow-hidden">
        {isEmpty ? (
          <div className="h-full flex items-center justify-center text-sm text-slate-400">
            Sem dados suficientes ainda
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <BarChart 
              data={data} 
              margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
              accessibilityLayer
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis
                dataKey="weekday"
                tick={{ fontSize: 11, fill: '#94a3b8' }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#94a3b8' }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => v >= 1000 ? `R$${(v / 1000).toFixed(1)}k` : `R$${v}`}
                width={44}
              />
              <Tooltip 
                content={<CustomTooltip />} 
                isAnimationActive={false}
              />
              <Bar 
                dataKey="total" 
                fill="#2563EB" 
                radius={[4, 4, 0, 0]} 
                style={{ cursor: 'pointer' }}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  )
}
