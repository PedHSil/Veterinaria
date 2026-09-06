export type InventoryCategory = 'MEDICAMENTO' | 'VACINA' | 'MATERIAL' | 'OUTRO';

export interface InventoryItem {
  id: string;
  name: string;
  category: InventoryCategory;
  unit: string;
  quantity: number;
  minQuantity: number;
  expirationDate: string;
  supplier: string;
  notes: string;
  purchasePrice: string;
  salePrice: string;
}

export type NewInventoryItemInput = Omit<InventoryItem, 'id'>;
