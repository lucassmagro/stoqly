'use client'

import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { cn } from '@/lib/utils'

interface KpiCardProps {
  title: string
  value: string
  change?: number // percentage change vs previous period
  changeLabel?: string
  icon?: React.ReactNode
  loading?: boolean
  accent?: 'blue' | 'emerald' | 'amber' | 'red'
}

export function KpiCard({ title, value, change, changeLabel, icon, loading, accent = 'blue' }: KpiCardProps) {
  const accentColors = {
    blue: 'bg-blue-50 text-blue-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    red: 'bg-red-50 text-red-600',
  }

  const isPositive = change !== undefined && change > 0
  const isNegative = change !== undefined && change < 0

  if (loading) {
    return (
      <Card>
        <CardContent className="p-5">
          <div className="flex items-start justify-between mb-3">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-9 w-9 rounded-lg" />
          </div>
          <Skeleton className="h-8 w-32 mb-2" />
          <Skeleton className="h-4 w-20" />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="hover:shadow-md transition-shadow duration-200">
      <CardContent className="p-5">
        <div className="flex items-start justify-between mb-3">
          <p className="text-sm font-medium text-slate-500">{title}</p>
          {icon && (
            <div className={cn('w-9 h-9 rounded-lg flex items-center justify-center', accentColors[accent])}>
              {icon}
            </div>
          )}
        </div>
        <p className="text-2xl font-bold text-slate-900 mb-1">{value}</p>
        {change !== undefined && (
          <div className="flex items-center gap-1">
            {isPositive && <TrendingUp size={14} className="text-emerald-500" />}
            {isNegative && <TrendingDown size={14} className="text-red-500" />}
            {!isPositive && !isNegative && <Minus size={14} className="text-slate-400" />}
            <span
              className={cn(
                'text-xs font-medium',
                isPositive && 'text-emerald-600',
                isNegative && 'text-red-600',
                !isPositive && !isNegative && 'text-slate-400'
              )}
            >
              {isPositive ? '+' : ''}{change?.toFixed(1)}%
            </span>
            {changeLabel && <span className="text-xs text-slate-400">{changeLabel}</span>}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
