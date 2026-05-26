import { describe, it, expect } from 'vitest'
import { calculateProfitability } from '../profitability'

describe('calculateProfitability', () => {
  const mockProducts = [
    { id: 'p1', name: 'Ração 1kg', cost_price: 10, sell_price: 20 },
    { id: 'p2', name: 'Coleira', cost_price: 5, sell_price: 15 },
    { id: 'p3', name: 'Brinquedo', cost_price: 0, sell_price: 10 }, // Sem custo
  ]

  const mockItems = [
    { product_id: 'p1', quantity: 2, unit_price: 20 }, // Receita: 40, Custo: 20, Lucro: 20, Margem: 50%
    { product_id: 'p2', quantity: 1, unit_price: 15 }, // Receita: 15, Custo: 5, Lucro: 10, Margem: 66.6%
    { product_id: 'p3', quantity: 1, unit_price: 10 }, // Receita: 10, Custo: 0, Lucro: 10, Margem: 100%
  ]

  it('deve calcular totais corretamente', () => {
    const result = calculateProfitability(mockItems, mockProducts)
    
    expect(result.revenue).toBe(65)
    expect(result.cost).toBe(25)
    expect(result.profit).toBe(40)
    expect(result.margin).toBeCloseTo(61.5, 1)
  })

  it('deve calcular estatísticas por produto corretamente', () => {
    const result = calculateProfitability(mockItems, mockProducts)
    const p1 = result.products.find(p => p.id === 'p1')
    
    expect(p1?.revenue).toBe(40)
    expect(p1?.profit).toBe(20)
    expect(p1?.margin).toBe(50)
    expect(p1?.hasCost).toBe(true)
  })

  it('deve identificar produtos sem custo', () => {
    const result = calculateProfitability(mockItems, mockProducts)
    const p3 = result.products.find(p => p.id === 'p3')
    
    expect(p3?.hasCost).toBe(false)
    expect(p3?.cost).toBe(0)
    expect(p3?.profit).toBe(10)
  })

  it('deve lidar com margem negativa', () => {
    const lossyItems = [
      { product_id: 'p1', quantity: 1, unit_price: 5 } // Preço 5, Custo 10
    ]
    const result = calculateProfitability(lossyItems, mockProducts)
    expect(result.profit).toBe(-5)
    expect(result.margin).toBe(-100)
  })
})
