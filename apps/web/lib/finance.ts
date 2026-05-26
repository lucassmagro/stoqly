export function calculateDiscount(subtotal: number, percentage: number): number {
  if (subtotal < 0 || percentage < 0 || percentage > 100) return 0;
  return Number((subtotal * (1 - percentage / 100)).toFixed(2));
}

export function sumStockItems(items: Array<{ quantity: number }>): number {
  return items.reduce((acc, item) => acc + Math.max(0, item.quantity), 0);
}

export function isValidAmount(amount: number): boolean {
  return amount >= 0;
}
