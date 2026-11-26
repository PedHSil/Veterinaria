import type { InventoryItem } from '../types/inventory';

// Antes essas duas regras moravam em src/mocks/inventory.ts - as telas de
// estoque importavam o arquivo de dados falsos inteiro (que entrava no
// bundle de producao) so por causa delas.

export function isLowStock(item: InventoryItem): boolean {
  return item.quantity <= item.minQuantity;
}

export function isExpiringSoon(item: InventoryItem, withinDays = 30): boolean {
  if (!item.expirationDate) return false;

  const diffMs = new Date(item.expirationDate).getTime() - Date.now();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);

  return diffDays <= withinDays;
}
