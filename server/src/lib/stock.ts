import type { Prisma } from "@prisma/client";

/**
 * Devolve ao estoque as quantidades de insumos cadastrados (agrupadas por
 * item - uma atualizacao por item). Usado quando um atendimento deixa de
 * existir (exclusao de visita ou de cliente): antes o cascade apagava os
 * insumos usados sem devolver nada, e o estoque ficava menor do que o real.
 */
export async function restoreStock(
  tx: Prisma.TransactionClient,
  supplies: { inventoryItemId: string | null; quantity: number }[],
) {
  const byItem = new Map<string, number>();
  for (const supply of supplies) {
    if (!supply.inventoryItemId) continue;
    byItem.set(supply.inventoryItemId, (byItem.get(supply.inventoryItemId) ?? 0) + supply.quantity);
  }
  for (const [inventoryItemId, quantity] of byItem) {
    await tx.inventoryItem.update({
      where: { id: inventoryItemId },
      data: { quantity: { increment: quantity } },
    });
  }
}
