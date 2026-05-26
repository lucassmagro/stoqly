'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useOrganization, useOrganizationList } from '@clerk/nextjs'
import { BUSINESS_TEMPLATES, type BusinessType } from '@/lib/onboarding/templates'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

const STEPS = ['Sua empresa', 'Tipo de negócio', 'Categorias', 'Unidades', 'Pronto!']

export default function OnboardingPage() {
  const router = useRouter()
  const { organization } = useOrganization()
  const { createOrganization, setActive } = useOrganizationList()
  const [step, setStep] = useState(0)
  const [companyName, setCompanyName] = useState('')
  const [businessType, setBusinessType] = useState<BusinessType | null>(null)
  const [categories, setCategories] = useState<string[]>([])
  const [units, setUnits] = useState<string[]>([])
  const [newCategory, setNewCategory] = useState('')
  const [newUnit, setNewUnit] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleCreateCompany() {
    if (!companyName.trim()) return
    setLoading(true)
    try {
      if (createOrganization && setActive) {
        const org = await createOrganization({ name: companyName.trim() })
        await setActive({ organization: org.id })
      }
      setStep(1)
    } catch (err) {
      console.error('Erro ao criar organização:', err)
    } finally {
      setLoading(false)
    }
  }

  function selectBusinessType(type: BusinessType) {
    const template = BUSINESS_TEMPLATES[type]
    setBusinessType(type)
    setCategories([...template.categories])
    setUnits([...template.units])
    setStep(2)
  }

  function toggleCategory(cat: string) {
    setCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    )
  }

  function toggleUnit(unit: string) {
    setUnits((prev) =>
      prev.includes(unit) ? prev.filter((u) => u !== unit) : [...prev, unit]
    )
  }

  async function finishOnboarding() {
    if (!businessType) return
    setLoading(true)
    try {
      const res = await fetch('/api/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ companyName, businessType, categories, units }),
      })
      if (res.ok) {
        router.push('/dashboard')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-white rounded-xl border border-slate-200 shadow-sm p-8">
        {/* Stepper */}
        <div className="flex items-center gap-2 mb-8">
          {STEPS.map((s, i) => (
            <div key={s} className="flex items-center gap-2">
              <div
                className={cn(
                  'w-7 h-7 rounded-full flex items-center justify-center text-sm font-medium',
                  i < step
                    ? 'bg-blue-600 text-white'
                    : i === step
                    ? 'bg-blue-600 text-white ring-4 ring-blue-100'
                    : 'bg-slate-200 text-slate-500'
                )}
              >
                {i < step ? '✓' : i + 1}
              </div>
              <span className={cn('text-sm hidden sm:block', i === step ? 'font-medium text-slate-900' : 'text-slate-400')}>
                {s}
              </span>
              {i < STEPS.length - 1 && <div className="flex-1 h-px bg-slate-200 mx-1 w-8" />}
            </div>
          ))}
        </div>

        {/* Step 0 — Sua empresa */}
        {step === 0 && (
          <div>
            <h2 className="text-2xl font-semibold text-slate-900 mb-1">
              Bem-vindo! Qual o nome da sua empresa?
            </h2>
            <p className="text-slate-500 mb-6">
              Este nome aparecerá em seus recibos e dashboard.
            </p>
            <div className="flex flex-col gap-4">
              <input
                type="text"
                placeholder="Ex: Mercadinho São José"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && companyName.trim() && !loading) {
                    handleCreateCompany()
                  }
                }}
                className="w-full px-4 py-3 border border-slate-300 rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-blue-500"
                autoFocus
              />
              <Button 
                onClick={handleCreateCompany} 
                disabled={!companyName.trim() || loading} 
                size="lg"
              >
                {loading ? 'Criando...' : 'Continuar →'}
              </Button>
            </div>
          </div>
        )}

        {/* Step 1 — Tipo de negócio */}
        {step === 1 && (
          <div>
            <h2 className="text-2xl font-semibold text-slate-900 mb-1">
              Qual é o seu tipo de negócio?
            </h2>
            <p className="text-slate-500 mb-6">
              Vamos pré-configurar o sistema para você. Pode editar depois.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {(Object.entries(BUSINESS_TEMPLATES) as [BusinessType, (typeof BUSINESS_TEMPLATES)[BusinessType]][]).map(
                ([type, template]) => (
                  <button
                    key={type}
                    onClick={() => selectBusinessType(type)}
                    className="flex flex-col items-center gap-2 p-4 rounded-lg border-2 border-slate-200 hover:border-blue-500 hover:bg-blue-50 transition-colors cursor-pointer text-center"
                  >
                    <span className="text-3xl">{template.icon}</span>
                    <span className="text-sm font-medium text-slate-700">{template.label}</span>
                  </button>
                )
              )}
            </div>
          </div>
        )}

        {/* Step 2 — Categorias */}
        {step === 2 && (
          <div>
            <h2 className="text-2xl font-semibold text-slate-900 mb-1">
              Categorias de produtos
            </h2>
            <p className="text-slate-500 mb-6">
              Pré-configuradas para seu negócio. Clique para remover ou adicione novas.
            </p>
            <div className="flex flex-wrap gap-2 mb-4">
              {categories.map((cat) => (
                <Badge
                  key={cat}
                  variant="secondary"
                  className="cursor-pointer hover:bg-red-100 hover:text-red-700 transition-colors px-3 py-1 text-sm"
                  onClick={() => toggleCategory(cat)}
                >
                  {cat} ×
                </Badge>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Nova categoria..."
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && newCategory.trim()) {
                    setCategories((p) => [...p, newCategory.trim()])
                    setNewCategory('')
                  }
                }}
                className="flex-1 px-3 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  if (newCategory.trim()) {
                    setCategories((p) => [...p, newCategory.trim()])
                    setNewCategory('')
                  }
                }}
              >
                Adicionar
              </Button>
            </div>
            <div className="flex justify-between mt-6">
              <Button variant="ghost" onClick={() => setStep(1)}>Voltar</Button>
              <Button onClick={() => setStep(3)} disabled={categories.length === 0}>
                Continuar
              </Button>
            </div>
          </div>
        )}

        {/* Step 3 — Unidades */}
        {step === 3 && (
          <div>
            <h2 className="text-2xl font-semibold text-slate-900 mb-1">
              Unidades de medida
            </h2>
            <p className="text-slate-500 mb-6">
              Quais unidades você usa para seus produtos?
            </p>
            <div className="flex flex-wrap gap-2 mb-4">
              {units.map((unit) => (
                <Badge
                  key={unit}
                  variant="secondary"
                  className="cursor-pointer hover:bg-red-100 hover:text-red-700 transition-colors px-3 py-1 text-sm"
                  onClick={() => toggleUnit(unit)}
                >
                  {unit} ×
                </Badge>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Nova unidade (ex: kg, lt, cx)..."
                value={newUnit}
                onChange={(e) => setNewUnit(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && newUnit.trim()) {
                    setUnits((p) => [...p, newUnit.trim()])
                    setNewUnit('')
                  }
                }}
                className="flex-1 px-3 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  if (newUnit.trim()) {
                    setUnits((p) => [...p, newUnit.trim()])
                    setNewUnit('')
                  }
                }}
              >
                Adicionar
              </Button>
            </div>
            <div className="flex justify-between mt-6">
              <Button variant="ghost" onClick={() => setStep(2)}>Voltar</Button>
              <Button onClick={() => setStep(4)} disabled={units.length === 0}>
                Continuar
              </Button>
            </div>
          </div>
        )}

        {/* Step 4 — Concluído */}
        {step === 4 && businessType && (
          <div className="text-center">
            <div className="text-6xl mb-4">{BUSINESS_TEMPLATES[businessType].icon}</div>
            <h2 className="text-2xl font-semibold text-slate-900 mb-2">
              Tudo pronto, {organization?.name}!
            </h2>
            <p className="text-slate-500 mb-2">
              Configuramos seu sistema com {categories.length} categorias e {units.length} unidades.
            </p>
            <p className="text-slate-400 text-sm mb-8">
              Você pode alterar essas configurações a qualquer momento em Configurações.
            </p>
            <Button onClick={finishOnboarding} disabled={loading} size="lg" className="w-full sm:w-auto">
              {loading ? 'Configurando...' : 'Entrar no Stoqly →'}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
