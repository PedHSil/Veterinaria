import type { NewPurchaseInput, Purchase } from '../types/purchase';

export const purchasesMock: Purchase[] = [
  {
    id: '1',
    supplier: 'Distribuidora VetFarma',
    date: '2026-08-05',
    items: [
      { inventoryItemId: '2', quantity: 20, unitPrice: '18' },
      { inventoryItemId: '4', quantity: 5, unitPrice: '65' },
    ],
    notes: '',
    status: 'RECEBIDA',
  },
  {
    id: '2',
    supplier: 'Agropecuária Central',
    date: '2026-08-22',
    items: [{ inventoryItemId: '1', quantity: 10, unitPrice: '35' }],
    notes: 'Aguardando confirmação de entrega.',
    status: 'PENDENTE',
  },
];

function nextId(): string {
  const max = purchasesMock.reduce((acc, item) => Math.max(acc, Number(item.id) || 0), 0);

  return String(max + 1);
}

export function getPurchaseById(id: string | undefined): Purchase | undefined {
  if (!id) return undefined;

  return purchasesMock.find((item) => item.id === id);
}

export function addPurchase(input: NewPurchaseInput): Purchase {
  const purchase: Purchase = {
    id: nextId(),
    status: 'PENDENTE',
    ...input,
  };

  purchasesMock.push(purchase);

  return purchase;
}

export function updatePurchase(
  id: string,
  input: Partial<Omit<Purchase, 'id'>>,
): Purchase | undefined {
  const purchase = getPurchaseById(id);

  if (!purchase) return undefined;

  Object.assign(purchase, input);

  return purchase;
}

export function updatePurchaseStatus(id: string, status: Purchase['status']): Purchase | undefined {
  const purchase = getPurchaseById(id);

  if (!purchase) return undefined;

  purchase.status = status;

  return purchase;
}

export function getPurchaseTotal(purchase: Purchase): number {
  return purchase.items.reduce(
    (sum, item) => sum + item.quantity * (Number(item.unitPrice) || 0),
    0,
  );
}

/** Remove o registro do mock em memória. Retorna true se algo foi removido. */
export function deletePurchase(id: string): boolean {
  const index = purchasesMock.findIndex((item) => item.id === id);

  if (index === -1) return false;

  purchasesMock.splice(index, 1);

  return true;
}
