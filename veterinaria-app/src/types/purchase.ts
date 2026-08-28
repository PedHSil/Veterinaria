export type PurchaseStatus = 'PENDENTE' | 'RECEBIDA' | 'CANCELADA';

export interface PurchaseItem {
  inventoryItemId: string;
  quantity: number;
  unitPrice: string;
}

export interface Purchase {
  id: string;
  supplier: string;
  date: string;
  items: PurchaseItem[];
  notes: string;
  status: PurchaseStatus;
}

export type NewPurchaseInput = Omit<Purchase, 'id' | 'status'> & {
  status?: PurchaseStatus;
};
