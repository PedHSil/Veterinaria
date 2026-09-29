export type InventoryCategory = 'MEDICAMENTO' | 'VACINA' | 'MATERIAL' | 'OUTRO';

export interface InventoryItem {
  id: string;
  name: string;
  category: InventoryCategory;
  unit: string;
  quantity: number;
  minQuantity: number;
  expirationDate: string;
  batchNumber: string;
  supplier: string;
  notes: string;
  purchasePrice: string;
  salePrice: string;
}

export type NewInventoryItemInput = Omit<InventoryItem, 'id'>;

/**
 * Histórico de compras de um item de estoque (Estoque + Compras fundidos -
 * "Registrar compra" em InventoryItemDetails.tsx). Continua guardado nos
 * mesmos registros Purchase/PurchaseItem do back-end, só que sempre com um
 * único item por compra.
 */
export interface InventoryItemPurchase {
  id: string;
  supplier: string;
  date: string;
  notes: string;
  items: { inventoryItemId: string; quantity: number; unitPrice: string }[];
}

export interface NewInventoryItemPurchaseInput {
  supplier: string;
  date: string;
  quantity: number;
  unitPrice: string;
  notes?: string;
}

// ---------------------------------------------------------------------------
// Catálogo de serviços com valor fixo (ver ServiceCatalog no back-end) -
// usado como atalho na hora de adicionar um serviço num atendimento
// (VisitDetails.tsx).
// ---------------------------------------------------------------------------

export interface ServiceCatalogItem {
  id: string;
  name: string;
  price: string;
  active: boolean;
}

export type NewServiceCatalogItemInput = Omit<ServiceCatalogItem, 'id'>;
