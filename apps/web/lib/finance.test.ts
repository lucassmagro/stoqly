import { describe, it, expect } from 'vitest'
import { calculateDiscount, sumStockItems, isValidAmount } from './finance'

describe('Funções Financeiras', () => {
  describe('calculateDiscount', () => {
    it('deve calcular 10% de R$100 como R$90', () => {
      expect(calculateDiscount(100, 10)).toBe(90);
    });

    it('deve retornar 0 para subtotais negativos', () => {
      expect(calculateDiscount(-50, 10)).toBe(0);
    });

    it('deve retornar 0 para descontos maiores que 100%', () => {
      expect(calculateDiscount(100, 110)).toBe(0);
    });
  });

  describe('sumStockItems', () => {
    it('deve somar corretamente os itens de estoque', () => {
      const items = [{ quantity: 5 }, { quantity: 10 }, { quantity: 2 }];
      expect(sumStockItems(items)).toBe(17);
    });

    it('deve ignorar quantidades negativas ao somar o estoque', () => {
      const items = [{ quantity: 5 }, { quantity: -10 }, { quantity: 2 }];
      expect(sumStockItems(items)).toBe(7); // -10 vira 0
    });
  });

  describe('isValidAmount', () => {
    it('deve retornar false para valores negativos', () => {
      expect(isValidAmount(-1)).toBe(false);
    });

    it('deve retornar true para zero', () => {
      expect(isValidAmount(0)).toBe(true);
    });

    it('deve retornar true para valores positivos', () => {
      expect(isValidAmount(150)).toBe(true);
    });
  });
});
