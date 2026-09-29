import type { InventoryItem, NewInventoryItemInput } from '../types/inventory';

export const inventoryMock: InventoryItem[] = [
  {
    id: '1',
    name: 'Ivermectina 1% (frasco 500ml)',
    category: 'MEDICAMENTO',
    unit: 'frasco',
    quantity: 8,
    minQuantity: 5,
    expirationDate: '2027-03-01',
    batchNumber: '',
    supplier: 'Agropecuária Central',
    notes: '',
    purchasePrice: '45.00',
    salePrice: '75.00',
  },
  {
    id: '2',
    name: 'Vacina Aftosa',
    category: 'VACINA',
    unit: 'dose',
    quantity: 12,
    minQuantity: 20,
    expirationDate: '2026-11-15',
    batchNumber: '',
    supplier: 'Distribuidora VetFarma',
    notes: 'Manter refrigerado.',
    purchasePrice: '18.00',
    salePrice: '32.00',
  },
  {
    id: '3',
    name: 'Seringa descartável 10ml',
    category: 'MATERIAL',
    unit: 'un',
    quantity: 150,
    minQuantity: 50,
    expirationDate: '',
    batchNumber: '',
    supplier: 'MedSupply',
    notes: '',
    purchasePrice: '0.80',
    salePrice: '1.50',
  },
  {
    id: '4',
    name: 'Amoxicilina 500mg (caixa c/20)',
    category: 'MEDICAMENTO',
    unit: 'caixa',
    quantity: 3,
    minQuantity: 6,
    expirationDate: '2026-09-10',
    batchNumber: '',
    supplier: 'Distribuidora VetFarma',
    notes: '',
    purchasePrice: '32.00',
    salePrice: '58.00',
  },
];

function nextId(): string {
  const max = inventoryMock.reduce((acc, item) => Math.max(acc, Number(item.id) || 0), 0);

  return String(max + 1);
}

export function getInventoryItemById(id: string | undefined): InventoryItem | undefined {
  if (!id) return undefined;

  return inventoryMock.find((item) => item.id === id);
}

export function addInventoryItem(input: NewInventoryItemInput): InventoryItem {
  const item: InventoryItem = {
    id: nextId(),
    ...input,
  };

  inventoryMock.push(item);

  return item;
}

export function updateInventoryItem(
  id: string,
  input: Partial<NewInventoryItemInput>,
): InventoryItem | undefined {
  const item = getInventoryItemById(id);

  if (!item) return undefined;

  Object.assign(item, input);

  return item;
}

export function adjustInventoryQuantity(id: string, delta: number): InventoryItem | undefined {
  const item = getInventoryItemById(id);

  if (!item) return undefined;

  item.quantity = Math.max(0, item.quantity + delta);

  return item;
}

export function isLowStock(item: InventoryItem): boolean {
  return item.quantity <= item.minQuantity;
}

export function isExpiringSoon(item: InventoryItem, withinDays = 30): boolean {
  if (!item.expirationDate) return false;

  const diffMs = new Date(item.expirationDate).getTime() - Date.now();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);

  return diffDays <= withinDays;
}

/** Remove o registro do mock em memória. Retorna true se algo foi removido. */
export function deleteInventoryItem(id: string): boolean {
  const index = inventoryMock.findIndex((item) => item.id === id);

  if (index === -1) return false;

  inventoryMock.splice(index, 1);

  return true;
}
